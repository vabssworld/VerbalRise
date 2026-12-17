import { NextResponse } from "next/server";
import { z } from "zod";
import { INITIAL_MEETUP_SEEDS } from "@/db/bootstrap";
import { isDatabaseConfigured } from "@/db";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import { getSessionFromRequest } from "@/lib/auth/session";
import {
  listMeetupProposalsWithVotes,
  suggestNewMeetupProposal,
  toggleMeetupProposalVote,
} from "@/lib/workspace/service";

const postSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("toggle-vote"),
    proposalId: z.string().min(1),
  }),
  z.object({
    action: z.literal("propose"),
    city: z.string().min(2).max(60),
    locality: z.string().min(2).max(80),
    category: z.string().min(2).max(80),
    title: z.string().min(5).max(120),
    description: z.string().min(15).max(600),
    preferredDateRange: z.string().min(3).max(80),
    threshold: z.number().int().min(10).max(100),
  }),
]);

export async function GET(req: Request) {
  try {
    if (!isDatabaseConfigured()) {
      return NextResponse.json({
        proposals: INITIAL_MEETUP_SEEDS.map((p) => ({
          ...p,
          voteCount: 0,
          hasVoted: false,
          thresholdReached: false,
        })),
      });
    }
    const session = await getSessionFromRequest(req);
    const proposals = await listMeetupProposalsWithVotes(session?.userId ?? null);
    return NextResponse.json({ proposals });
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
        { error: parsed.error.issues[0]?.message || "Invalid meetup request." },
        { status: 400 }
      );
    }

    if (parsed.data.action === "toggle-vote") {
      const res = await toggleMeetupProposalVote(
        auth.session.userId,
        parsed.data.proposalId
      );
      return NextResponse.json(res);
    }

    const created = await suggestNewMeetupProposal(auth.session, parsed.data);
    return NextResponse.json({ proposal: created }, { status: 201 });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
