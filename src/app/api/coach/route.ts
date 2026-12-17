import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { requireApiSession } from "@/lib/auth/guards";
import { generateDemoCoachingFeedback } from "@/lib/coach/engine";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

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

const aiCoachEnrichmentSchema = z.object({
  strengths: z.array(z.string()).min(2).max(4),
  weaknesses: z.array(z.string()).min(1).max(3),
  improvementPointers: z.array(z.string()).min(2).max(4),
  strongerExample: z.string().min(20).max(900),
  nextAction: z.string().min(10).max(300),
});

export async function POST(req: Request) {
  const auth = await requireApiSession(req);
  if (!auth.ok) return auth.response;

  try {
    const ip = extractClientIp(req);
    const rl = await checkRateLimit({
      key: `coach:${auth.session.userId}:${ip}`,
      limit: 30,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: `Rate limit reached. Retry in ${rl.retryAfterSeconds}s.` },
        { status: 429 }
      );
    }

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

    // Backend plan restriction on advanced scenarios for free tier
    if (
      scenario.difficulty === "Advanced" &&
      !auth.session.limits.proScenarios &&
      !auth.session.limits.advancedVoiceAnalysis
    ) {
      return NextResponse.json(
        {
          error:
            "Advanced difficulty simulations require Student Premium or Professional Premium.",
          code: "PLAN_UPGRADE_REQUIRED",
        },
        { status: 402 }
      );
    }

    let feedback = generateDemoCoachingFeedback(scenario, parsed.data.turns);
    let serverProviderStatus = "demo-rule-engine";

    const useGateway = Boolean(
      process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim()
    );
    const directGeminiKey = process.env.GEMINI_API_KEY?.trim();

    if ((useGateway || directGeminiKey) && auth.session.planTier !== "free") {
      try {
        const model = useGateway
          ? "google/gemini-2.5-flash"
          : createGoogleGenerativeAI({ apiKey: directGeminiKey })("gemini-2.5-flash");

        const userReplies = parsed.data.turns
          .filter((t) => t.speaker === "user")
          .map((t, i) => `Turn ${i + 1}: ${t.text}`)
          .join("\n");

        const aiResult = await generateText({
          model,
          output: Output.object({ schema: aiCoachEnrichmentSchema }),
          prompt: `You are a practical communication coach. Review this user's written/transcribed turns for scenario "${scenario.title}" (${scenario.context}).
Learning Objective: ${scenario.learningObjective}
User Turns:
${userReplies}

Give specific, grounded strengths, weaknesses, actionable improvement pointers, one stronger rewrite tailored to the user's ideas, and one concrete next practice action. Do not claim to observe facial expression, posture, or psychological traits from text alone.`,
        });

        if (aiResult.output) {
          serverProviderStatus = useGateway ? "ai-gateway-active" : "gemini-direct-active";
          feedback = {
            ...feedback,
            mode: "ai-provider",
            providerLabel: useGateway
              ? "VerbalRise AI Coach (Vercel AI Gateway — Gemini)"
              : "VerbalRise AI Coach (Gemini)",
            strengths: aiResult.output.strengths,
            weaknesses: aiResult.output.weaknesses,
            improvementPointers: aiResult.output.improvementPointers,
            strongerExample: aiResult.output.strongerExample,
            nextAction: aiResult.output.nextAction,
          };
        }
      } catch {
        // Keep transparent deterministic fallback if live AI call is unavailable
      }
    }

    return NextResponse.json({
      feedback,
      serverProviderStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not evaluate practice turns." },
      { status: 500 }
    );
  }
}
