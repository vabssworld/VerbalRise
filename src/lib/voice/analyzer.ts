import crypto from "node:crypto";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { del, get, put } from "@vercel/blob";
import { generateText, Output } from "ai";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  userPreferences,
  voiceAnalyses,
  VoiceAcousticTelemetry,
  VoiceParameterScores,
} from "@/db/schema";
import { ServiceValidationError } from "@/lib/auth/guards";
import { AuthenticatedSession } from "@/lib/auth/session";
import { analyzeTextSignals } from "@/lib/coach/engine";
import { PracticeScenario } from "@/types/verbalrise";

const aiDeliveryOutputSchema = z.object({
  relevanceScore: z.number().min(20).max(98),
  pronunciationIntelligibilityScore: z.number().min(25).max(98),
  strengths: z.array(z.string()).min(2).max(4),
  improvements: z.array(z.string()).min(2).max(4),
  recommendations: z.array(z.string()).min(2).max(4),
  suggestedExercises: z.array(z.string()).min(2).max(4),
});

export function isPrivateBlobConfigured(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());
}

export function isAiProviderConfigured(): boolean {
  return Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() ||
      process.env.VERCEL_OIDC_TOKEN?.trim() ||
      process.env.GEMINI_API_KEY?.trim()
  );
}

function clampScore(n: number): number {
  return Math.max(15, Math.min(96, Math.round(n)));
}

export function computeObservableVoiceDelivery(
  scenario: PracticeScenario,
  transcript: string,
  telemetryInput: VoiceAcousticTelemetry
): {
  overallScore: number;
  parameterScores: VoiceParameterScores;
  telemetry: VoiceAcousticTelemetry;
  strengths: string[];
  improvements: string[];
  recommendations: string[];
  suggestedExercises: string[];
} {
  const signal = analyzeTextSignals(transcript, scenario);
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const durationSeconds = Math.max(
    1,
    telemetryInput.durationSeconds || Math.round((words.length / 130) * 60)
  );
  const wpm = Math.round((words.length / durationSeconds) * 60);

  const detectedFillerTokens =
    transcript.toLowerCase().match(
      /\b(um+|uh+|like|basically|actually|you know|sort of|kind of|literally|i mean)\b/g
    ) ?? [];

  const telemetry: VoiceAcousticTelemetry = {
    ...telemetryInput,
    durationSeconds,
    wordCount: words.length,
    wordsPerMinute: telemetryInput.wordsPerMinute || wpm,
    fillerCount: Math.max(
      telemetryInput.fillerCount,
      signal.fillerCount,
      detectedFillerTokens.length
    ),
    fillerWordsFound:
      telemetryInput.fillerWordsFound.length > 0
        ? telemetryInput.fillerWordsFound
        : Array.from(new Set(detectedFillerTokens)),
  };

  // Pace score: ideal conversational pace ~115-155 WPM
  let speakingPace = 82;
  if (wpm < 85) speakingPace = clampScore(50 + wpm * 0.3);
  else if (wpm > 180) speakingPace = clampScore(82 - (wpm - 180) * 0.7);
  else if (wpm > 160) speakingPace = clampScore(88 - (wpm - 160) * 0.6);
  else speakingPace = 88;

  // Pause control: purposeful short pauses vs awkward > 1.8s dead air
  let pauseControl = 78;
  if (telemetry.longestPauseMs > 2500) pauseControl = 54;
  else if (telemetry.longestPauseMs > 1800) pauseControl = 66;
  else if (telemetry.pauseCount === 0 && durationSeconds > 15) pauseControl = 62;
  else if (telemetry.pauseCount >= 1 && telemetry.avgPauseMs <= 950) pauseControl = 86;

  // Filler control
  const fillerRatio = words.length > 0 ? (telemetry.fillerCount / words.length) * 100 : 0;
  const fillerControl = clampScore(92 - fillerRatio * 9);

  // Volume consistency & pitch variation (measured from Web Audio RMS & pitch when present)
  let volumeConsistency = 74;
  if (telemetry.rmsStdDevDb !== null) {
    if (telemetry.rmsStdDevDb <= 4.5) volumeConsistency = 88;
    else if (telemetry.rmsStdDevDb <= 8) volumeConsistency = 76;
    else volumeConsistency = clampScore(74 - (telemetry.rmsStdDevDb - 8) * 3);
  }

  let pitchVariation = 72;
  if (telemetry.pitchRangeHz !== null) {
    if (telemetry.pitchRangeHz >= 35 && telemetry.pitchRangeHz <= 140) pitchVariation = 86;
    else if (telemetry.pitchRangeHz < 20) pitchVariation = 58;
    else pitchVariation = 74;
  }

  const fluency = clampScore(
    speakingPace * 0.35 + pauseControl * 0.3 + fillerControl * 0.35
  );
  const clarity = clampScore(
    54 +
      (signal.hasExample ? 14 : 0) +
      (signal.vagueCount === 0 ? 14 : 4) +
      (words.length >= 25 ? 8 : 0)
  );
  const pronunciationIntelligibility = clampScore(
    telemetry.voicedFrameRatio !== null
      ? 62 + telemetry.voicedFrameRatio * 28 - Math.min(18, telemetry.fillerCount * 3)
      : clarity
  );
  const answerStructure = clampScore(
    50 + (signal.hasStructureMarker ? 28 : 8) + (signal.wordCount >= 30 ? 12 : 4)
  );
  const relevance = clampScore(
    (signal.addressesPrompt ? 76 : 52) +
      (signal.asksClarifyingQuestion ? 8 : 0) +
      (signal.wordCount >= 20 ? 8 : 0)
  );
  const hesitationControl = clampScore((pauseControl + fillerControl) / 2);

  const parameterScores: VoiceParameterScores = {
    speakingPace,
    pauseControl,
    fillerControl,
    clarity,
    pronunciationIntelligibility,
    volumeConsistency,
    pitchVariation,
    fluency,
    answerStructure,
    relevance,
    hesitationControl,
  };

  const overallScore = Math.round(
    (speakingPace +
      pauseControl +
      fillerControl +
      clarity +
      pronunciationIntelligibility +
      volumeConsistency +
      pitchVariation +
      fluency +
      answerStructure +
      relevance +
      hesitationControl) /
      11
  );

  const strengths: string[] = [];
  const improvements: string[] = [];
  const recommendations: string[] = [];
  const suggestedExercises: string[] = [];

  if (wpm >= 115 && wpm <= 155) {
    strengths.push(`Steady conversational pace (${wpm} WPM) kept your phrasing easy to follow.`);
  } else if (wpm > 160) {
    improvements.push(`You spoke quickly (${wpm} WPM), which can compress key points.`);
    recommendations.push("Drop 15–20% slower on your main takeaway and pause 0.5s after your opening claim.");
    suggestedExercises.push("2-Minute Metronome Pause Drill: pause cleanly after every sentence.");
  } else {
    improvements.push(`Speaking pace was quite slow (${wpm} WPM), risking loss of momentum.`);
    recommendations.push("Rehearse a shorter headline sentence so your opening starts with energy.");
    suggestedExercises.push("60-Second Crisp Headline Summary Drill.");
  }

  if (telemetry.fillerCount > 2) {
    improvements.push(
      `Observed ${telemetry.fillerCount} filler phrases (${telemetry.fillerWordsFound.slice(0, 3).join(", ")}), interrupting fluency.`
    );
    recommendations.push("Replace 'um/like/basically' with a silent half-second breath while thinking.");
    suggestedExercises.push("Silent Pause Replacement Drill on 3 spontaneous prompts.");
  } else {
    strengths.push("Minimal filler words kept your delivery direct and uncluttered.");
  }

  if (telemetry.rmsStdDevDb !== null && telemetry.rmsStdDevDb > 7.5) {
    improvements.push(
      `Voice volume varied significantly (${telemetry.rmsStdDevDb.toFixed(1)} dB spread), softening sentence endings.`
    );
    recommendations.push("Sustain breath support through the final 3 words of each sentence rather than trailing off.");
    suggestedExercises.push("End-of-Sentence Projection Exercise.");
  } else if (telemetry.rmsStdDevDb !== null) {
    strengths.push("Consistent vocal projection maintained across the clip.");
  }

  if (telemetry.longestPauseMs > 1800) {
    improvements.push(
      `Noticeable hesitation gap (${(telemetry.longestPauseMs / 1000).toFixed(1)}s) made the middle section sound incomplete.`
    );
    recommendations.push("Use a deliberate transitional bridge ('The main reason is...', 'For example...') before expanding.");
  }

  if (signal.hasStructureMarker) {
    strengths.push("Answer followed a clear progression rather than drifting between ideas.");
  } else {
    improvements.push("Missing a clear beginning-reason-conclusion flow.");
    recommendations.push("Organise your response using Point -> Evidence/Example -> Close.");
    suggestedExercises.push("PREP (Point-Reason-Example-Point) 90-Second Answer Framework.");
  }

  if (strengths.length === 0) {
    strengths.push("Completed the full spoken attempt on topic without abandoning the scenario.");
  }
  if (suggestedExercises.length === 0) {
    suggestedExercises.push("Repeat this scenario once more aiming to beat your score by 5+ points.");
  }

  return {
    overallScore,
    parameterScores,
    telemetry,
    strengths,
    improvements,
    recommendations,
    suggestedExercises,
  };
}

export async function runVoiceDeliveryAnalysis(params: {
  session: AuthenticatedSession;
  scenario: PracticeScenario;
  practiceSessionId?: string | null;
  transcript: string;
  telemetry: VoiceAcousticTelemetry;
  confirmVoiceConsent: boolean;
  audioFile?: { buffer: Buffer; mimeType: string; ext: string } | null;
}) {
  const db = await bootstrapDatabase();
  const now = new Date();

  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userId, params.session.userId))
    .limit(1);

  if (!prefs?.voiceConsentGranted && !params.confirmVoiceConsent) {
    throw new ServiceValidationError(
      "Explicit consent is required before processing voice recordings.",
      403,
      "VOICE_CONSENT_REQUIRED"
    );
  }

  if (params.confirmVoiceConsent && !prefs?.voiceConsentGranted) {
    await db
      .insert(userPreferences)
      .values({
        userId: params.session.userId,
        voiceConsentGranted: true,
        voiceConsentAt: now,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: userPreferences.userId,
        set: { voiceConsentGranted: true, voiceConsentAt: now, updatedAt: now },
      });
  }

  // Enforce backend monthly plan limits
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [usageCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(voiceAnalyses)
    .where(
      and(
        eq(voiceAnalyses.userId, params.session.userId),
        gte(voiceAnalyses.createdAt, startOfMonth)
      )
    );

  const usedThisMonth = usageCountRow?.count ?? 0;
  if (usedThisMonth >= params.session.limits.monthlyVoiceAnalyses) {
    throw new ServiceValidationError(
      `Monthly voice analysis limit (${params.session.limits.monthlyVoiceAnalyses}) reached for your ${params.session.planName} plan. Upgrade to Student or Professional Premium for higher limits.`,
      402,
      "VOICE_PLAN_LIMIT_REACHED"
    );
  }

  const analysisId = `voice-${crypto.randomUUID()}`;
  let audioBlobPathname: string | null = null;
  let audioMimeType: string | null = null;

  if (params.audioFile && params.audioFile.buffer.byteLength > 0 && isPrivateBlobConfigured()) {
    const pathname = `voice/${params.session.userId}/${analysisId}.${params.audioFile.ext}`;
    const uploaded = await put(pathname, params.audioFile.buffer, {
      access: "private",
      contentType: params.audioFile.mimeType,
      addRandomSuffix: true,
    });
    audioBlobPathname = uploaded.pathname;
    audioMimeType = params.audioFile.mimeType;
  }

  // Previous attempt for same scenario (for genuine user comparison)
  const [prevAttempt] = await db
    .select()
    .from(voiceAnalyses)
    .where(
      and(
        eq(voiceAnalyses.userId, params.session.userId),
        eq(voiceAnalyses.scenarioId, params.scenario.id)
      )
    )
    .orderBy(desc(voiceAnalyses.createdAt))
    .limit(1);

  const attemptNumber = (prevAttempt?.attemptNumber ?? 0) + 1;

  const baseline = computeObservableVoiceDelivery(
    params.scenario,
    params.transcript,
    params.telemetry
  );

  let providerMode = "deterministic-acoustic";
  let finalResult = baseline;

  // Optional AI Gateway or Gemini Direct qualitative enhancement
  const useGateway = Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim()
  );
  const directGeminiKey = process.env.GEMINI_API_KEY?.trim();

  if (useGateway || directGeminiKey) {
    try {
      const model = useGateway
        ? "google/gemini-2.5-flash"
        : createGoogleGenerativeAI({ apiKey: directGeminiKey })("gemini-2.5-flash");

      const prompt = `Analyse observable speaking delivery (NOT psychological diagnosis or personality judgment) for this communication exercise.
Scenario: ${params.scenario.title}
Context: ${params.scenario.context}
Learning Objective: ${params.scenario.learningObjective}
Measured Speech Telemetry: ${baseline.telemetry.wordsPerMinute} WPM, ${baseline.telemetry.durationSeconds}s, ${baseline.telemetry.fillerCount} filler words (${baseline.telemetry.fillerWordsFound.join(", ") || "none"}), ${baseline.telemetry.pauseCount} pauses (longest ${baseline.telemetry.longestPauseMs}ms), volume variation SD ${baseline.telemetry.rmsStdDevDb ?? "unmeasured"} dB, pitch range ${baseline.telemetry.pitchRangeHz ?? "unmeasured"} Hz.
Spoken Transcript: """${params.transcript}"""

Return actionable, concrete feedback grounded strictly in the transcript and measured telemetry. Never diagnose confidence clinically.`;

      const aiRes = await generateText({
        model,
        output: Output.object({ schema: aiDeliveryOutputSchema }),
        prompt,
      });

      const obj = aiRes.output;
      if (obj) {
        providerMode = useGateway ? "ai-gateway" : "gemini-direct";
        const mergedScores: VoiceParameterScores = {
          ...baseline.parameterScores,
          relevance: clampScore(obj.relevanceScore),
          pronunciationIntelligibility: clampScore(obj.pronunciationIntelligibilityScore),
        };
        finalResult = {
          ...baseline,
          parameterScores: mergedScores,
          strengths: obj.strengths,
          improvements: obj.improvements,
          recommendations: obj.recommendations,
          suggestedExercises: obj.suggestedExercises,
        };
      }
    } catch {
      // Fall back transparently to deterministic acoustic + rule telemetry
    }
  }

  const analysisTier = params.session.limits.advancedVoiceAnalysis ? "advanced" : "basic";

  await db.insert(voiceAnalyses).values({
    id: analysisId,
    userId: params.session.userId,
    practiceSessionId: params.practiceSessionId ?? null,
    scenarioId: params.scenario.id,
    attemptNumber,
    transcript: params.transcript,
    audioBlobPathname,
    audioMimeType,
    durationSeconds: finalResult.telemetry.durationSeconds,
    overallScore: finalResult.overallScore,
    parameterScores: finalResult.parameterScores,
    acousticTelemetry: finalResult.telemetry,
    strengths: finalResult.strengths,
    improvements: finalResult.improvements,
    recommendations: finalResult.recommendations,
    suggestedExercises: finalResult.suggestedExercises,
    analysisTier,
    providerMode,
    consentConfirmedAt: now,
  });

  const comparison = prevAttempt
    ? {
        previousAttemptId: prevAttempt.id,
        previousAttemptNumber: prevAttempt.attemptNumber,
        previousScore: prevAttempt.overallScore,
        scoreDelta: finalResult.overallScore - prevAttempt.overallScore,
        previousWpm: prevAttempt.acousticTelemetry.wordsPerMinute,
        wpmDelta:
          finalResult.telemetry.wordsPerMinute - prevAttempt.acousticTelemetry.wordsPerMinute,
        previousFillers: prevAttempt.acousticTelemetry.fillerCount,
        fillerDelta:
          finalResult.telemetry.fillerCount - prevAttempt.acousticTelemetry.fillerCount,
      }
    : null;

  return {
    id: analysisId,
    attemptNumber,
    analysisTier,
    providerMode,
    hasStoredAudio: Boolean(audioBlobPathname),
    overallScore: finalResult.overallScore,
    parameterScores:
      analysisTier === "advanced"
        ? finalResult.parameterScores
        : {
            speakingPace: finalResult.parameterScores.speakingPace,
            fillerControl: finalResult.parameterScores.fillerControl,
            clarity: finalResult.parameterScores.clarity,
            answerStructure: finalResult.parameterScores.answerStructure,
          },
    telemetry: finalResult.telemetry,
    strengths:
      analysisTier === "advanced"
        ? finalResult.strengths
        : finalResult.strengths.slice(0, 2),
    improvements:
      analysisTier === "advanced"
        ? finalResult.improvements
        : finalResult.improvements.slice(0, 2),
    recommendations:
      analysisTier === "advanced"
        ? finalResult.recommendations
        : finalResult.recommendations.slice(0, 1),
    suggestedExercises:
      analysisTier === "advanced"
        ? finalResult.suggestedExercises
        : finalResult.suggestedExercises.slice(0, 1),
    comparison,
    disclaimer:
      "Scores reflect observable voice-delivery indicators (pace, pauses, volume consistency, pitch contour, fillers, structure) — not a clinical psychological or personality assessment.",
  };
}

export async function getUserVoiceAudioStream(userId: string, analysisId: string) {
  const db = await bootstrapDatabase();
  const [row] = await db
    .select()
    .from(voiceAnalyses)
    .where(and(eq(voiceAnalyses.id, analysisId), eq(voiceAnalyses.userId, userId)))
    .limit(1);

  if (!row || !row.audioBlobPathname || row.audioDeletedAt) {
    throw new ServiceValidationError("Audio recording not found or deleted.", 404);
  }

  const blobRes = await get(row.audioBlobPathname, { access: "private" });
  if (!blobRes || blobRes.statusCode !== 200) {
    throw new ServiceValidationError("Private recording unavailable.", 404);
  }

  return {
    stream: blobRes.stream,
    mimeType: row.audioMimeType ?? "audio/webm",
  };
}

export async function deleteUserVoiceRecording(userId: string, analysisId: string) {
  const db = await bootstrapDatabase();
  const [row] = await db
    .select()
    .from(voiceAnalyses)
    .where(and(eq(voiceAnalyses.id, analysisId), eq(voiceAnalyses.userId, userId)))
    .limit(1);

  if (!row) {
    throw new ServiceValidationError("Recording not found.", 404);
  }

  if (row.audioBlobPathname && isPrivateBlobConfigured()) {
    try {
      await del(row.audioBlobPathname);
    } catch {
      // Mark deleted in metadata cleanly even if blob was purged
    }
  }

  await db
    .update(voiceAnalyses)
    .set({
      audioBlobPathname: null,
      audioDeletedAt: new Date(),
    })
    .where(and(eq(voiceAnalyses.id, analysisId), eq(voiceAnalyses.userId, userId)));

  return { deleted: true };
}
