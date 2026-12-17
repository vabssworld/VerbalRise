import { NextResponse } from "next/server";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import {
  deleteUserVoiceRecording,
  getUserVoiceAudioStream,
} from "@/lib/voice/analyzer";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const result = await getUserVoiceAudioStream(auth.session.userId, id);
    return new NextResponse(result.stream, {
      status: 200,
      headers: {
        "Content-Type": result.mimeType,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const { id } = await context.params;
    const res = await deleteUserVoiceRecording(auth.session.userId, id);
    return NextResponse.json(res);
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
