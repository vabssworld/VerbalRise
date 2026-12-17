import { NextResponse } from "next/server";
import { z } from "zod";
import { isDatabaseConfigured } from "@/db";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import { getSessionFromRequest } from "@/lib/auth/session";
import {
  createCommunitySubmission,
  listCommunityFeed,
  toggleCommunityGroupMembership,
  toggleCommunityPostReaction,
} from "@/lib/workspace/service";

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle-group"),
    groupId: z.string().min(1),
  }),
  z.object({
    action: z.literal("create-post"),
    promptId: z.string().min(1),
    groupId: z.string().min(1),
    content: z.string().min(20).max(1500),
  }),
  z.object({
    action: z.literal("react"),
    postId: z.string().min(1),
    reaction: z.enum(["helpful", "inspiring", "clear"]),
  }),
]);

export async function GET(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({ joinedGroupIds: [], posts: [] });
    }
    const session = await getSessionFromRequest(req);
    const feed = await listCommunityFeed(session?.userId ?? null);
    return NextResponse.json(feed);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function POST(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const parsed = postSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid community request." },
        { status: 400 }
      );
    }

    if (parsed.data.action === "toggle-group") {
      return NextResponse.json(
        await toggleCommunityGroupMembership(auth.session.userId, parsed.data.groupId)
      );
    }

    if (parsed.data.action === "create-post") {
      const created = await createCommunitySubmission(auth.session, parsed.data);
      return NextResponse.json({ post: created }, { status: 201 });
    }

    return NextResponse.json(
      await toggleCommunityPostReaction(
        auth.session.userId,
        parsed.data.postId,
        parsed.data.reaction
      )
    );
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
