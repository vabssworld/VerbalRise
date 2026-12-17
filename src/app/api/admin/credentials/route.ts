import { NextResponse } from "next/server";
import { z } from "zod";
import { updateOwnerAccountCredentials } from "@/lib/admin/service";
import { mapErrorToResponse, requireOwnerApiSession } from "@/lib/auth/guards";

const schema = z.object({
  currentPassword: z.string().min(1).max(128),
  twoFactorCode: z.string().min(6).max(20),
  newEmail: z.string().email().max(180).optional(),
  newPhone: z.string().min(7).max(24).optional(),
  newPassword: z.string().min(12).max(128).optional(),
  confirmPassword: z.string().min(12).max(128).optional(),
});

export async function PATCH(req: Request) {
  const auth = await requireOwnerApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const parsed = schema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid owner credentials payload." },
        { status: 400 }
      );
    }

    const res = await updateOwnerAccountCredentials({
      session: auth.session,
      ...parsed.data,
    });
    return NextResponse.json(res);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
