import { NextResponse } from "next/server";
import { z } from "zod";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { generateDemoCoachingFeedback } from "@/lib/coach/engine";

const requestSchema = z.object({
  scenarioId: z.string().min(1),
  turns: z
    .array(
      z.object({
        id: z.string(),
        speaker: z.enum(["partner", "user"]),
        text: z.string().min(1),
        timestamp: z.string(),
        inputMethod: z.enum(["text", "voice-transcript"]),
      })
    )
    .min(1),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid practice payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const scenario = PRACTICE_SCENARIOS.find(
      (s) => s.id === parsed.data.scenarioId
    );
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found." }, { status: 404 });
    }

    // Server-side optional AI provider check (never exposed to browser).
    // Currently defaults cleanly to deterministic rule-based coaching unless
    // VERBALRISE_AI_PROVIDER and a valid server key are explicitly configured.
    const aiProvider = process.env.VERBALRISE_AI_PROVIDER ?? "demo";
    const hasServerKey = Boolean(
      process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY
    );

    // Always produce a deterministic, honest rule-based baseline.
    // Future external LLM coaching can swap in here behind the server boundary.
    const feedback = generateDemoCoachingFeedback(scenario, parsed.data.turns);

    return NextResponse.json({
      feedback,
      serverProviderStatus:
        aiProvider !== "demo" && hasServerKey
          ? "configured-ready"
          : "demo-rule-engine",
    });
  } catch {
    return NextResponse.json(
      { error: "Could not evaluate practice turns." },
      { status: 500 }
    );
  }
}
