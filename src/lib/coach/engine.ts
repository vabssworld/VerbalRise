import {
  CoachingDimensionScore,
  CoachingFeedback,
  PracticeScenario,
  PracticeTurn,
  TextSignals,
} from "@/types/verbalrise";

const FILLER_PATTERNS = [
  /\bumm+\b/gi,
  /\buhh+\b/gi,
  /\byou know\b/gi,
  /\bbasically\b/gi,
  /\bactually\b/gi,
  /(?:,\s*like\s*,|\blike\s+(?:umm+|uhh+|you know)\b|\b(?:was|were|am|is)\s+like\b)/gi,
  /\bi mean\b/gi,
  /\bkind of\b/gi,
  /\bsort of\b/gi,
];

const VAGUE_PHRASES = [
  "something",
  "things",
  "stuff",
  "somehow",
  "maybe",
  "probably",
  "etc",
  "whatever",
  "a bit",
];

const STRUCTURE_MARKERS = [
  "first",
  "second",
  "third",
  "finally",
  "however",
  "because",
  "therefore",
  "specifically",
  "for example",
  "for instance",
  "on one hand",
  "in summary",
  "step",
  "phase",
  "next",
];

const EXAMPLE_MARKERS = [
  "for example",
  "for instance",
  "last semester",
  "last week",
  "in my project",
  "when we",
  "specifically",
  "%",
  "hours",
  "days",
  "weeks",
  "students",
  "volunteers",
];

export function analyzeTextSignals(
  combinedText: string,
  scenario: PracticeScenario
): TextSignals {
  const trimmed = combinedText.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const sentences = trimmed
    ? trimmed.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean)
    : [];
  const lower = trimmed.toLowerCase();

  let fillerCount = 0;
  for (const pattern of FILLER_PATTERNS) {
    const matches = lower.match(pattern);
    if (matches) fillerCount += matches.length;
  }

  let vagueCount = 0;
  for (const term of VAGUE_PHRASES) {
    const regex = new RegExp(`\\b${term.replace(/\s+/g, "\\s+")}\\b`, "gi");
    const matches = lower.match(regex);
    if (matches) vagueCount += matches.length;
  }

  const hasStructureMarker = STRUCTURE_MARKERS.some((marker) =>
    lower.includes(marker)
  );

  const hasNumericSpecific = /\b\d+(\.\d+)?%?\b/.test(lower);
  const hasExample =
    hasNumericSpecific || EXAMPLE_MARKERS.some((marker) => lower.includes(marker));

  const matchedKeywords = scenario.targetKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase())
  );
  const addressesPrompt = matchedKeywords.length >= 2 || words.length >= 28;
  const asksClarifyingQuestion = trimmed.includes("?");

  return {
    wordCount: words.length,
    sentenceCount: sentences.length,
    fillerCount,
    vagueCount,
    hasExample,
    hasStructureMarker,
    addressesPrompt,
    asksClarifyingQuestion,
  };
}

function clampScore(value: number): number {
  return Math.max(25, Math.min(96, Math.round(value)));
}

export function generateDemoCoachingFeedback(
  scenario: PracticeScenario,
  turns: PracticeTurn[]
): CoachingFeedback {
  const userTurns = turns.filter((t) => t.speaker === "user");
  const combinedUserText = userTurns.map((t) => t.text).join(" ");
  const signals = analyzeTextSignals(combinedUserText, scenario);

  const avgWordsPerTurn =
    userTurns.length > 0 ? signals.wordCount / userTurns.length : 0;

  // Clarity score: rewards readable length (25-85 words/turn) and low filler/vagueness
  let clarityScore = 58;
  if (avgWordsPerTurn >= 22 && avgWordsPerTurn <= 95) clarityScore += 18;
  else if (avgWordsPerTurn >= 12) clarityScore += 8;
  else clarityScore -= 14;

  clarityScore -= Math.min(18, signals.fillerCount * 4);
  clarityScore -= Math.min(12, Math.max(0, signals.vagueCount - 1) * 3);
  if (signals.sentenceCount >= userTurns.length * 2) clarityScore += 6;

  // Structure score: rewards transitions, multi-sentence sequencing, and reasonable pacing
  let structureScore = 50;
  if (signals.hasStructureMarker) structureScore += 22;
  if (signals.sentenceCount >= Math.max(2, userTurns.length * 2)) structureScore += 12;
  if (avgWordsPerTurn > 135) structureScore -= 10; // rambling penalty
  if (avgWordsPerTurn < 14) structureScore -= 14;

  // Relevance score: addresses scenario keywords and engages with partner's focus
  const lower = combinedUserText.toLowerCase();
  const keywordHits = scenario.targetKeywords.filter((kw) =>
    lower.includes(kw.toLowerCase())
  ).length;
  let relevanceScore = 48 + Math.min(34, keywordHits * 8);
  if (signals.asksClarifyingQuestion) relevanceScore += 8;
  if (signals.wordCount < 15) relevanceScore -= 14;

  // Specificity score: rewards examples, numbers, concrete milestones or constraints
  let specificityScore = 44;
  if (signals.hasExample) specificityScore += 26;
  if (/\b\d+\b/.test(combinedUserText)) specificityScore += 12;
  if (signals.vagueCount <= 1 && signals.wordCount >= 24) specificityScore += 8;
  else specificityScore -= Math.min(14, signals.vagueCount * 3);

  const dimensions: CoachingDimensionScore[] = [
    {
      key: "clarity",
      label: "Clarity",
      score: clampScore(clarityScore),
      note:
        signals.fillerCount > 2
          ? `Detected ${signals.fillerCount} filler/hedging expressions (e.g., "actually", "kind of", "basically"). Tightening these makes your point land cleaner.`
          : avgWordsPerTurn < 18
          ? "Answers were quite short; adding one explanatory sentence increases clarity."
          : "Readable phrasing with low conversational clutter.",
    },
    {
      key: "structure",
      label: "Structure",
      score: clampScore(structureScore),
      note: signals.hasStructureMarker
        ? "Good use of sequencing or causal signposts to guide the listener."
        : "Try signposting with 'First...', 'Because...', or 'Specifically...' so your thought reads cleanly.",
    },
    {
      key: "relevance",
      label: "Relevance",
      score: clampScore(relevanceScore),
      note:
        keywordHits >= 2
          ? `Directly addressed core themes for ${scenario.otherPersonName}'s concern.`
          : "Anchor more explicitly on the partner's stated constraint or question before pivoting.",
    },
    {
      key: "specificity",
      label: "Specificity",
      score: clampScore(specificityScore),
      note: signals.hasExample
        ? "Included concrete detail, numbers, or grounded examples rather than staying abstract."
        : "Add one specific example, timeframe, or measurable checkpoint instead of general assurances.",
    },
  ];

  const strengths: string[] = [];
  if (avgWordsPerTurn >= 20 && avgWordsPerTurn <= 95) {
    strengths.push(
      `Balanced response length (~${Math.round(avgWordsPerTurn)} words per turn) without under-explaining or rambling.`
    );
  }
  if (signals.hasStructureMarker) {
    strengths.push("Used clear logical transitions that helped structure your point.");
  }
  if (signals.hasExample) {
    strengths.push("Backed your point with concrete details, numbers, or a grounded example.");
  }
  if (signals.asksClarifyingQuestion) {
    strengths.push("Included a proactive question to confirm expectations or engage the other person.");
  }
  if (keywordHits >= 2) {
    strengths.push(`Stayed closely aligned with the scenario context (${scenario.category}).`);
  }
  if (strengths.length === 0) {
    strengths.push("Completed the multi-turn exchange and stayed engaged across prompts.");
  }

  const weaknesses: string[] = [];
  if (avgWordsPerTurn < 16) {
    weaknesses.push(
      "Responses were very brief, leaving the listener without enough context or evidence."
    );
  }
  if (!signals.hasStructureMarker) {
    weaknesses.push(
      "Lacked explicit structural signposts (e.g., Point → Reason → Next step)."
    );
  }
  if (!signals.hasExample) {
    weaknesses.push(
      "Stayed mostly conceptual — no specific example, number, or timeline was included."
    );
  }
  if (signals.fillerCount >= 2 || signals.vagueCount >= 3) {
    weaknesses.push(
      "Included hedging or vague words ('maybe', 'things', 'kind of') that soften conviction."
    );
  }
  if (keywordHits < 2) {
    weaknesses.push(
      `Missed addressing several core constraints raised by ${scenario.otherPersonName}.`
    );
  }
  if (weaknesses.length === 0) {
    weaknesses.push(
      "Continue pushing for even crisper opening sentences when responding under time pressure."
    );
  }

  const improvementPointers = [
    ...scenario.coachingTips.slice(0, 2),
    signals.hasExample
      ? "Keep leading with your core takeaway in sentence one before supporting evidence."
      : "Insert one specific number, example, or time commitment in your next practice run.",
  ];

  const lowestDim = [...dimensions].sort((a, b) => a.score - b.score)[0];

  return {
    mode: "demo-rule-engine",
    providerLabel: "Demo Rule-Based Coach (Local Text Signal Analysis)",
    generatedAt: new Date().toISOString(),
    strengths,
    weaknesses,
    dimensions,
    improvementPointers,
    strongerExample: scenario.strongExampleSummary,
    nextAction: `Replay "${scenario.title}" once more focusing specifically on ${lowestDim.label.toLowerCase()}, then log one related real-world mission.`,
    signals,
  };
}
