import { GOAL_OPTIONS } from "@/data/onboarding";
import { GROWTH_MISSIONS } from "@/data/missions";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { getDayKey } from "@/lib/utils";
import {
  SkillDimension,
  WorkspaceUserData,
} from "@/types/verbalrise";

export interface SkillProgressMetric {
  skill: SkillDimension;
  measuredScore: number | null;
  practiceCount: number;
  missionCount: number;
  evaluatedReviewCount: number;
}

export interface ProgressInsightsSummary {
  completedPracticeCount: number;
  completedMissionCount: number;
  totalXp: number;
  totalPracticeMinutes: number;
  streakDays: number;
  activeDaysThisWeek: number;
  weeklyConsistencyPct: number;
  weeklyActivityBars: Array<{ dayLabel: string; dateKey: string; actions: number }>;
  skillBreakdown: SkillProgressMetric[];
  goalCompletionPct: number;
  selfReportedBaseline: number | null;
  measuredAverageScore: number | null;
  recentReflections: Array<{
    id: string;
    missionTitle: string;
    skillFocus: SkillDimension;
    reflection: string;
    completedAt: string;
  }>;
}

const ALL_SKILLS: SkillDimension[] = [
  "Clarity",
  "Response Structure",
  "Listening and Questioning",
  "Assertiveness",
  "Spontaneous Communication",
  "Presentation Practice",
];

function computeStreakDays(dateKeys: Set<string>, referenceDate: Date = new Date()): number {
  if (dateKeys.size === 0) return 0;

  let streak = 0;
  const cursor = new Date(referenceDate);
  const todayKey = getDayKey(cursor);

  // If no activity today yet, allow streak starting yesterday
  if (!dateKeys.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (dateKeys.has(getDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function calculateProgressInsights(
  workspace: WorkspaceUserData,
  referenceDate: Date = new Date()
): ProgressInsightsSummary {
  const completedSessions = workspace.practiceSessions.filter(
    (s) => s.status === "completed"
  );
  const completedMissions = workspace.completedMissions;

  const practiceMinutes = completedSessions.reduce(
    (sum, s) => sum + Math.max(1, s.durationMinutes),
    0
  );
  const missionMinutes = completedMissions.reduce((sum, m) => {
    const meta = GROWTH_MISSIONS.find((gm) => gm.id === m.missionId);
    return sum + (meta?.estimatedMinutes ?? 10);
  }, 0);

  const totalPracticeMinutes = practiceMinutes + missionMinutes;
  const totalXp =
    completedMissions.reduce((sum, m) => sum + m.xpEarned, 0) +
    completedSessions.length * 35;

  const activeDayKeys = new Set<string>();
  for (const session of completedSessions) {
    activeDayKeys.add(getDayKey(new Date(session.completedAt ?? session.startedAt)));
  }
  for (const mission of completedMissions) {
    activeDayKeys.add(getDayKey(new Date(mission.completedAt)));
  }

  const streakDays = computeStreakDays(activeDayKeys, referenceDate);

  const weeklyActivityBars: Array<{ dayLabel: string; dateKey: string; actions: number }> = [];
  let activeDaysThisWeek = 0;
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(referenceDate);
    d.setDate(d.getDate() - offset);
    const key = getDayKey(d);
    const dayLabel = new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(d);

    const actions =
      completedSessions.filter(
        (s) => getDayKey(new Date(s.completedAt ?? s.startedAt)) === key
      ).length +
      completedMissions.filter((m) => getDayKey(new Date(m.completedAt)) === key).length;

    if (actions > 0) activeDaysThisWeek += 1;
    weeklyActivityBars.push({ dayLabel, dateKey: key, actions });
  }

  const weeklyConsistencyPct = Math.round((activeDaysThisWeek / 7) * 100);

  // Skill breakdown purely from recorded practice feedback & mission completions
  const skillBreakdown: SkillProgressMetric[] = ALL_SKILLS.map((skill) => {
    const matchingSessions = completedSessions.filter((s) => s.skillFocus === skill);
    const matchingMissions = completedMissions.filter((m) => m.skillFocus === skill);

    const feedbackScores: number[] = [];
    for (const s of matchingSessions) {
      if (s.feedback?.dimensions?.length) {
        const avg =
          s.feedback.dimensions.reduce((acc, d) => acc + d.score, 0) /
          s.feedback.dimensions.length;
        feedbackScores.push(avg);
      }
    }

    // Also inspect clarity/structure/specificity cross-dimensions when available
    if (feedbackScores.length === 0 && (skill === "Clarity" || skill === "Response Structure")) {
      const targetKey = skill === "Clarity" ? "clarity" : "structure";
      for (const s of completedSessions) {
        const dim = s.feedback?.dimensions.find((d) => d.key === targetKey);
        if (dim) feedbackScores.push(dim.score);
      }
    }

    const evaluatedReviewCount = feedbackScores.length;

    const measuredScore =
      feedbackScores.length > 0
        ? Math.round(
            feedbackScores.reduce((a, b) => a + b, 0) / feedbackScores.length
          )
        : null;

    return {
      skill,
      measuredScore,
      practiceCount: matchingSessions.length,
      missionCount: matchingMissions.length,
      evaluatedReviewCount,
    };
  });

  const allSessionAverages = completedSessions
    .filter((s) => s.feedback?.dimensions?.length)
    .map((s) => {
      const dims = s.feedback!.dimensions;
      return dims.reduce((a, b) => a + b.score, 0) / dims.length;
    });

  const measuredAverageScore =
    allSessionAverages.length > 0
      ? Math.round(
          allSessionAverages.reduce((a, b) => a + b, 0) / allSessionAverages.length
        )
      : null;

  const targetDays = workspace.growthPlan?.durationDays ?? 7;
  const totalActions = completedSessions.length + completedMissions.length;
  const goalCompletionPct = Math.min(
    100,
    Math.round((totalActions / Math.max(1, targetDays * 2)) * 100)
  );

  const recentReflections = [...completedMissions]
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt))
    .slice(0, 8)
    .map((m) => ({
      id: m.id,
      missionTitle: m.missionTitle,
      skillFocus: m.skillFocus,
      reflection: m.reflection,
      completedAt: m.completedAt,
    }));

  return {
    completedPracticeCount: completedSessions.length,
    completedMissionCount: completedMissions.length,
    totalXp,
    totalPracticeMinutes,
    streakDays,
    activeDaysThisWeek,
    weeklyConsistencyPct,
    weeklyActivityBars,
    skillBreakdown,
    goalCompletionPct,
    selfReportedBaseline: workspace.onboarding?.confidenceBaseline ?? null,
    measuredAverageScore,
    recentReflections,
  };
}

export function getTodaysRecommendation(workspace: WorkspaceUserData) {
  const completedScenarioIds = new Set(
    workspace.practiceSessions
      .filter((s) => s.status === "completed")
      .map((s) => s.scenarioId)
  );
  const completedMissionIds = new Set(
    workspace.completedMissions.map((m) => m.missionId)
  );

  const plan = workspace.growthPlan;
  if (plan) {
    const nextDay =
      plan.days.find(
        (d) =>
          !completedScenarioIds.has(d.recommendedScenarioId) ||
          !completedMissionIds.has(d.recommendedMissionId)
      ) ?? plan.days[0];

    const scenario =
      PRACTICE_SCENARIOS.find((s) => s.id === nextDay.recommendedScenarioId) ??
      PRACTICE_SCENARIOS[0];
    const mission =
      GROWTH_MISSIONS.find((m) => m.id === nextDay.recommendedMissionId) ??
      GROWTH_MISSIONS[0];

    const goalLabels = plan.primaryGoals
      .slice(0, 2)
      .map((id) => GOAL_OPTIONS.find((g) => g.id === id)?.label ?? id);

    return {
      dayNumber: nextDay.dayNumber,
      scenario,
      mission,
      reason: `Aligned with Day ${nextDay.dayNumber} of your ${plan.durationDays}-day plan (${goalLabels.join(" & ") || "communication"}).`,
    };
  }

  return {
    dayNumber: 1,
    scenario: PRACTICE_SCENARIOS[0],
    mission: GROWTH_MISSIONS[0],
    reason: "Starter recommendation — complete onboarding to tailor this to your goals.",
  };
}
