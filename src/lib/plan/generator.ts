import { GOAL_OPTIONS } from "@/data/onboarding";
import { GROWTH_MISSIONS } from "@/data/missions";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { WORKSHOPS_CATALOG } from "@/data/workshops";
import {
  GrowthPlan,
  OnboardingAnswers,
  PlanDayItem,
  PracticeCategory,
  SkillDimension,
} from "@/types/verbalrise";

const STRUGGLE_TO_CATEGORY: Record<string, PracticeCategory[]> = {
  "starting-conversations": ["Everyday Conversations", "Networking"],
  "speaking-groups": ["Public Speaking", "Classroom and Group Discussions"],
  "unexpected-questions": ["Spontaneous Questions", "Interviews"],
  "organising-thoughts": ["Public Speaking", "Interviews"],
  "expressing-disagreement": ["Assertiveness", "Negotiation and Conflict Resolution"],
  "unfamiliar-people": ["Networking", "Everyday Conversations"],
  "handling-pressure": ["Interviews", "Spontaneous Questions"],
  "explaining-complex": ["Classroom and Group Discussions", "Public Speaking"],
};

const CATEGORY_TO_SKILL: Record<PracticeCategory, SkillDimension> = {
  Interviews: "Response Structure",
  "Public Speaking": "Presentation Practice",
  "Everyday Conversations": "Listening and Questioning",
  "Classroom and Group Discussions": "Clarity",
  Assertiveness: "Assertiveness",
  Leadership: "Assertiveness",
  Networking: "Listening and Questioning",
  "Negotiation and Conflict Resolution": "Assertiveness",
  "Spontaneous Questions": "Spontaneous Communication",
};

function scoreDifficultyBias(baseline: number): Record<"Beginner" | "Intermediate" | "Advanced", number> {
  if (baseline <= 4) {
    return { Beginner: 3, Intermediate: 1, Advanced: 0 };
  }
  if (baseline <= 7) {
    return { Beginner: 2, Intermediate: 3, Advanced: 1 };
  }
  return { Beginner: 1, Intermediate: 3, Advanced: 3 };
}

export function generatePersonalizedPlan(answers: OnboardingAnswers): GrowthPlan {
  const categoryWeights = new Map<PracticeCategory, number>();

  for (const goalId of answers.goals) {
    const goalMeta = GOAL_OPTIONS.find((item) => item.id === goalId);
    if (!goalMeta) continue;
    goalMeta.categories.forEach((category, idx) => {
      const weight = idx === 0 ? 4 : 2;
      categoryWeights.set(category, (categoryWeights.get(category) ?? 0) + weight);
    });
  }

  for (const struggleId of answers.struggles) {
    const cats = STRUGGLE_TO_CATEGORY[struggleId] ?? [];
    cats.forEach((category, idx) => {
      const weight = idx === 0 ? 3 : 1;
      categoryWeights.set(category, (categoryWeights.get(category) ?? 0) + weight);
    });
  }

  if (categoryWeights.size === 0) {
    categoryWeights.set("Everyday Conversations", 3);
    categoryWeights.set("Classroom and Group Discussions", 3);
  }

  const targetCategories = Array.from(categoryWeights.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => category)
    .slice(0, 4);

  const diffBias = scoreDifficultyBias(answers.confidenceBaseline);

  const rankedScenarios = [...PRACTICE_SCENARIOS].sort((a, b) => {
    const scoreA =
      (categoryWeights.get(a.category) ?? 0) * 3 + diffBias[a.difficulty];
    const scoreB =
      (categoryWeights.get(b.category) ?? 0) * 3 + diffBias[b.difficulty];
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.id.localeCompare(b.id);
  });

  const rankedMissions = [...GROWTH_MISSIONS].sort((a, b) => {
    const overlapA = a.alignedGoals.filter((g) => answers.goals.includes(g)).length;
    const overlapB = b.alignedGoals.filter((g) => answers.goals.includes(g)).length;
    const scoreA = overlapA * 4 + diffBias[a.difficulty];
    const scoreB = overlapB * 4 + diffBias[b.difficulty];
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.id.localeCompare(b.id);
  });

  const styleNoteMap: Record<OnboardingAnswers["learningStyle"], string> = {
    "structured-drills": "Use a 3-point structure before replying and review signal scores.",
    "real-world-challenges": "Focus on completing today's real-life step immediately after warm-up.",
    "peer-discussion": "Share a brief takeaway in your peer cohort after completing the drill.",
    mixed: "Pair one simulated round with one grounded real-world follow-through.",
  };

  const days: PlanDayItem[] = [];
  for (let day = 1; day <= answers.commitmentDuration; day++) {
    // Progressively unlock harder scenarios as days advance
    const progressRatio = day / answers.commitmentDuration;
    const poolSize = Math.min(rankedScenarios.length, Math.max(4, Math.ceil(rankedScenarios.length * 0.75)));
    const scenarioIndex =
      progressRatio < 0.35
        ? (day - 1) % Math.min(3, poolSize)
        : (day - 1) % poolSize;

    const scenario = rankedScenarios[scenarioIndex] ?? rankedScenarios[0];
    const mission = rankedMissions[(day - 1) % rankedMissions.length] ?? rankedMissions[0];
    const focusSkill = CATEGORY_TO_SKILL[scenario.category];

    const phaseLabel =
      day === 1
        ? "Baseline & First Rep"
        : progressRatio <= 0.4
        ? "Clarity Foundation"
        : progressRatio <= 0.75
        ? "Composure Under Probes"
        : "Real-World Integration";

    days.push({
      dayNumber: day,
      title: `Day ${day}: ${phaseLabel} — ${scenario.category}`,
      focusSkill,
      recommendedScenarioId: scenario.id,
      recommendedMissionId: mission.id,
      estimatedMinutes: answers.dailyMinutes,
      guidanceNote: `${styleNoteMap[answers.learningStyle]} Target mission: "${mission.title}".`,
    });
  }

  const starterMissionIds = rankedMissions.slice(0, 4).map((m) => m.id);

  const recommendedWorkshopIds = [...WORKSHOPS_CATALOG]
    .sort((a, b) => {
      const aMatch = targetCategories.some((cat) => CATEGORY_TO_SKILL[cat] === a.skillFocus) ? 1 : 0;
      const bMatch = targetCategories.some((cat) => CATEGORY_TO_SKILL[cat] === b.skillFocus) ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 3)
    .map((w) => w.id);

  const primaryGoalLabels = answers.goals
    .slice(0, 2)
    .map((id) => GOAL_OPTIONS.find((g) => g.id === id)?.label ?? id);

  const headline = `${answers.commitmentDuration}-Day ${primaryGoalLabels.join(" & ") || "Communication"} Plan`;
  const focusSummary = `Tailored for ${answers.dailyMinutes} min/day (${answers.learningStyle.replaceAll("-", " ")}) starting at self-reported comfort ${answers.confidenceBaseline}/10, prioritising ${targetCategories.slice(0, 2).join(" and ")}.`;

  return {
    id: `plan-${Date.now().toString(36)}`,
    generatedAt: new Date().toISOString(),
    durationDays: answers.commitmentDuration,
    headline,
    focusSummary,
    primaryGoals: answers.goals,
    primaryStruggles: answers.struggles,
    targetCategories,
    dailyMinutes: answers.dailyMinutes,
    days,
    starterMissionIds,
    recommendedWorkshopIds,
    recommendedCity: answers.city || "Bengaluru",
  };
}
