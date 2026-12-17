import { NextResponse } from "next/server";
import { z } from "zod";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { VoiceAcousticTelemetry } from "@/db/schema";
import { mapErrorToResponse, requireApiSession } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { runVoiceDeliveryAnalysis } from "@/lib/voice/analyzer";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB safe for Vercel Function limit

const telemetrySchema = z.object({
  durationSeconds: z.number().min(1).max(600),
  wordCount: z.number().min(0).max(5000).optional().default(0),
  wordsPerMinute: z.number().min(0).max(500).optional().default(0),
  fillerCount: z.number().min(0).max(200).optional().default(0),
  fillerWordsFound: z.array(z.string()).optional().default([]),
  pauseCount: z.number().min(0).max(500).optional().default(0),
  avgPauseMs: z.number().min(0).max(30000).optional().default(0),
  longestPauseMs: z.number().min(0).max(60000).optional().default(0),
  rmsMeanDb: z.number().nullable().optional().default(null),
  rmsStdDevDb: z.number().nullable().optional().default(null),
  pitchMeanHz: z.number().nullable().optional().default(null),
  pitchRangeHz: z.number().nullable().optional().default(null),
  voicedFrameRatio: z.number().min(0).max(1).nullable().optional().default(null),
  measurementSource: z
    .enum(["web-audio+transcript", "transcript-only"])
    .optional()
    .default("transcript-only"),
});

export async function POST(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const rl = await checkRateLimit({
      key: `voice:${auth.session.userId}`,
      limit: 20,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Voice analysis rate limit reached. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

    const contentType = req.headers.get("content-type") ?? "";
    let scenarioId = "";
    let practiceSessionId: string | null = null;
    let transcript = "";
    let confirmVoiceConsent = false;
    let rawTelemetry: unknown = null;
    let audioFile: { buffer: Buffer; mimeType: string; ext: string } | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      scenarioId = String(formData.get("scenarioId") ?? "");
      practiceSessionId = formData.get("practiceSessionId")
        ? String(formData.get("practiceSessionId"))
        : null;
      transcript = String(formData.get("transcript") ?? "");
      confirmVoiceConsent = formData.get("confirmVoiceConsent") === "true";
      const telemetryStr = String(formData.get("telemetry") ?? "{}");
      rawTelemetry = JSON.parse(telemetryStr);

      const file = formData.get("audio");
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_AUDIO_BYTES) {
          return NextResponse.json(
            { error: "Audio clip exceeds 4 MB limit. Keep spoken recordings under 2 minutes." },
            { status: 413 }
          );
        }
        const mimeType = file.type || "audio/webm";
        const ext = mimeType.includes("mp4")
          ? "mp4"
          : mimeType.includes("ogg")
          ? "ogg"
          : mimeType.includes("wav")
          ? "wav"
          : "webm";
        audioFile = {
          buffer: Buffer.from(await file.arrayBuffer()),
          mimeType,
          ext,
        };
      }
    } else {
      const body = await req.json();
      scenarioId = String(body.scenarioId ?? "");
      practiceSessionId = body.practiceSessionId ?? null;
      transcript = String(body.transcript ?? "");
      confirmVoiceConsent = Boolean(body.confirmVoiceConsent);
      rawTelemetry = body.telemetry ?? { durationSeconds: 10 };
    }

    if (transcript.trim().length < 8) {
      return NextResponse.json(
        { error: "Spoken response or transcript is too short (minimum 8 characters)." },
        { status: 400 }
      );
    }

    const scenario = PRACTICE_SCENARIOS.find((s) => s.id === scenarioId);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }

    const telemetryParsed = telemetrySchema.safeParse(rawTelemetry);
    if (!telemetryParsed.success) {
      return NextResponse.json(
        { error: "Invalid voice acoustic telemetry payload." },
        { status: 400 }
      );
    }

    const analysis = await runVoiceDeliveryAnalysis({
      session: auth.session,
      scenario,
      practiceSessionId,
      transcript: transcript.trim(),
      telemetry: telemetryParsed.data as VoiceAcousticTelemetry,
      confirmVoiceConsent,
      audioFile,
    });

    return NextResponse.json({ analysis });
  } catch (err) {
    return mapErrorToResponse(err);
  }
}
