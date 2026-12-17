import { analyzeTextSignals } from "@/lib/coach/engine";
import { PracticeScenario, PracticeTurn } from "@/types/verbalrise";

export interface FollowUpResult {
  partnerReply: string;
  nextStageIndex: number;
  readyForFeedback: boolean;
  detectedObservation: string;
}

const STOP_WORDS = new Set([
  "about",
  "actually",
  "after",
  "basically",
  "because",
  "could",
  "first",
  "going",
  "great",
  "hello",
  "maybe",
  "please",
  "really",
  "should",
  "sorry",
  "stuff",
  "thank",
  "thanks",
  "their",
  "there",
  "these",
  "things",
  "think",
  "those",
  "today",
  "where",
  "which",
  "while",
  "would",
]);

function extractSalientTopic(text: string): string | null {
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !STOP_WORDS.has(w));
  return cleaned[0] ?? null;
}

export function generateAdaptivePartnerReply(
  scenario: PracticeScenario,
  history: PracticeTurn[],
  latestUserText: string,
  currentStageIndex: number
): FollowUpResult {
  const signals = analyzeTextSignals(latestUserText, scenario);
  const lower = latestUserText.toLowerCase();
  const salientTopic = extractSalientTopic(latestUserText);
  const topicEcho = salientTopic ? `your point on "${salientTopic}"` : "what you just shared";

  const hasLatestAlready =
    history[history.length - 1]?.speaker === "user" &&
    history[history.length - 1]?.text.trim() === latestUserText.trim();
  const userTurnsSoFar =
    history.filter((t) => t.speaker === "user").length + (hasLatestAlready ? 0 : 1);
  const maxStageIndex = scenario.stages.length - 1;

  // Case 1: User gave an overly minimal or dismissive answer (< 10 words)
  if (signals.wordCount < 10) {
    return {
      partnerReply: `You kept that very short ("${latestUserText.trim()}"). Before we move forward, could you unpack the specific reasoning or concrete step behind that?`,
      nextStageIndex: currentStageIndex,
      readyForFeedback: userTurnsSoFar >= 2,
      detectedObservation: "Very brief response detected — partner asked for elaboration.",
    };
  }

  // Case 2: User sounds uncertain/stalling ("don't know", "not sure", "maybe") without specifics
  const expressesUncertainty =
    /\b(don'?t know|not sure|no idea|confused|hard to say)\b/i.test(lower);
  if (expressesUncertainty && !signals.hasExample && currentStageIndex < maxStageIndex) {
    const nextStage = scenario.stages[currentStageIndex + 1];
    return {
      partnerReply: `I appreciate the honesty when you say you're still figuring part of it out. Still, let's test one concrete angle: ${nextStage.partnerMessage}`,
      nextStageIndex: currentStageIndex + 1,
      readyForFeedback: userTurnsSoFar >= 2,
      detectedObservation: "Partner acknowledged uncertainty and narrowed to the next concrete probe.",
    };
  }

  // Case 3: Off-topic / completely ungrounded reply with zero scenario relevance
  const keywordHits = scenario.targetKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase())
  ).length;
  if (
    keywordHits === 0 &&
    !signals.hasExample &&
    !signals.asksClarifyingQuestion &&
    currentStageIndex === 0
  ) {
    return {
      partnerReply: `Hold on — I didn't see how ${topicEcho} directly addresses my concern about ${scenario.targetKeywords.slice(0, 2).join(" and ")}. Could you respond specifically to the question on the table?`,
      nextStageIndex: currentStageIndex,
      readyForFeedback: userTurnsSoFar >= 2,
      detectedObservation:
        "Off-topic or unanchored response detected — partner redirected back to the core prompt.",
    };
  }

  // Case 4: User gave no example/timeline/numbers and leaned on vague hedging
  if (!signals.hasExample && signals.vagueCount >= 2 && currentStageIndex === 0) {
    return {
      partnerReply: `I hear ${topicEcho}, though it still sounds a bit broad right now. Give me one concrete example, timeline, or number so I know how this actually plays out.`,
      nextStageIndex: currentStageIndex,
      readyForFeedback: false,
      detectedObservation: "Vague/unanchored wording detected — partner pressed for concrete details.",
    };
  }

  // Case 4: User asked a direct clarifying question or gave strong specifics
  if (currentStageIndex < maxStageIndex) {
    const nextStage = scenario.stages[currentStageIndex + 1];
    const prefix = signals.asksClarifyingQuestion
      ? `Good question — and building on ${topicEcho}, here's what I need clarity on next: `
      : signals.hasExample
      ? `That's much more concrete (especially ${topicEcho}). Let me push one step further: `
      : `Okay, I follow ${topicEcho}. `;

    return {
      partnerReply: `${prefix}${nextStage.partnerMessage}`,
      nextStageIndex: currentStageIndex + 1,
      readyForFeedback: currentStageIndex + 1 >= maxStageIndex || userTurnsSoFar >= 2,
      detectedObservation: signals.hasExample
        ? "Partner recognized specific details and advanced to the next pressure stage."
        : "Partner responded to your framing and moved to the next conversation round.",
    };
  }

  // Case 5: Final stage reached — realistic closing wrap-up
  const wrapPrefix = signals.hasExample
    ? `Thanks — anchoring ${topicEcho} with specific commitments makes that far easier to trust.`
    : `Got it, thanks for talking through ${topicEcho}. Adding one sharper milestone next time will make that even stronger.`;

  return {
    partnerReply: `${wrapPrefix} That wraps up our ${scenario.stages.length}-round simulation. Click "Generate Coaching Feedback" whenever you're ready to review your breakdown.`,
    nextStageIndex: maxStageIndex,
    readyForFeedback: true,
    detectedObservation: "Final conversation round completed — coaching summary ready.",
  };
}
