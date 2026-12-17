"use client";

import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Info,
  MessageSquare,
  Target,
} from "lucide-react";
import { EmptyStateArt } from "@/components/illustrations/editorial-art";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { calculateProgressInsights } from "@/lib/progress/insights";
import { formatMinutes, formatShortDate } from "@/lib/utils";

export default function ProgressPage() {
  const { activeWorkspace, voiceAnalyses } = useApp();
  if (!activeWorkspace) return null;

  const insights = calculateProgressInsights(activeWorkspace);
  const completedSessions = activeWorkspace.practiceSessions.filter(
    (s) => s.status === "completed"
  );
  const maxBarActions = Math.max(
    1,
    ...insights.weeklyActivityBars.map((b) => b.actions)
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="teal">Personal Progress & Insights</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Evidence-backed communication tracking
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Every figure on this page is calculated directly from your saved practice transcripts, coaching assessments, and verified mission reflections.
          </p>
        </div>

        <Link href="/app/practice">
          <Button variant="primary">Practise Another Scenario</Button>
        </Link>
      </div>

      {/* Honest Methodology Transparency Banner */}
      <div className="rounded-2xl border border-[#C6E2E6] bg-[#EAF4F5] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#145460]">
        <Info className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Self-Reported vs. Measured Signals: </span>
          Your onboarding self-rating ({insights.selfReportedBaseline ? `${insights.selfReportedBaseline}/10` : "not set"}) reflects personal comfort only and is kept separate from textual coaching metrics (clarity, structure, specificity). VerbalRise never claims psychological testing or vocal confidence measurement from text.
        </div>
      </div>

      {/* Core Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[#69778B]">Practice Completed</p>
            <p className="font-mono-num text-2xl font-bold text-[#122138] flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#1C6E7D]" />
              {insights.completedPracticeCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[#69778B]">Missions Completed</p>
            <p className="font-mono-num text-2xl font-bold text-[#122138] flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#E46036]" />
              {insights.completedMissionCount}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[#69778B]">Time Invested</p>
            <p className="font-mono-num text-2xl font-bold text-[#122138] flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#267355]" />
              {formatMinutes(insights.totalPracticeMinutes)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[#69778B]">Weekly Consistency</p>
            <p className="font-mono-num text-2xl font-bold text-[#122138] flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#E46036]" />
              {insights.weeklyConsistencyPct}%
            </p>
          </CardContent>
        </Card>

        <Card className="col-span-2 lg:col-span-1">
          <CardContent className="p-4 space-y-1">
            <p className="text-xs text-[#69778B]">Goal Completion</p>
            <p className="font-mono-num text-2xl font-bold text-[#122138] flex items-center gap-2">
              <Target className="h-4 w-4 text-[#1C6E7D]" />
              {insights.goalCompletionPct}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 7-Day Activity Bar Chart + Self-Reported vs Measured Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">
              7-Day Practice & Mission Activity
            </CardTitle>
            <CardDescription>
              Daily count of completed simulations + verified real-world missions ({insights.activeDaysThisWeek}/7 active days this week).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
              {insights.weeklyActivityBars.map((bar) => {
                const heightPct =
                  bar.actions > 0
                    ? Math.max(22, Math.round((bar.actions / maxBarActions) * 100))
                    : 8;
                return (
                  <div
                    key={bar.dateKey}
                    className="flex flex-col items-center justify-end h-full gap-2"
                  >
                    <span className="font-mono-num text-[11px] text-[#4B5A70]">
                      {bar.actions}
                    </span>
                    <div className="w-full max-w-[38px] flex-1 flex items-end">
                      <div
                        className={
                          bar.actions > 0
                            ? "w-full rounded-t-lg bg-[#1C6E7D] transition-all"
                            : "w-full rounded-t-lg bg-[#EBE5DA]"
                        }
                        style={{ height: `${heightPct}%` }}
                        title={`${bar.dayLabel}: ${bar.actions} action(s)`}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-[#69778B]">
                      {bar.dayLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">
              Two Lenses on Progress
            </CardTitle>
            <CardDescription>
              Keep personal comfort ratings distinct from practice response scores.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#122138]">Self-Reported Baseline Comfort</span>
                <Badge variant="neutral">Subjective Input</Badge>
              </div>
              <p className="font-mono-num text-2xl font-bold text-[#122138]">
                {insights.selfReportedBaseline !== null
                  ? `${insights.selfReportedBaseline} / 10`
                  : "Not recorded yet"}
              </p>
              <p className="text-xs text-[#4B5A70]">
                Captured during onboarding as your personal starting perception.
              </p>
            </div>

            <div className="rounded-xl border border-[#C6E2E6] bg-[#EAF4F5]/60 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#145460]">Measured Text-Signal Average</span>
                <Badge variant="teal">Practice Records</Badge>
              </div>
              <p className="font-mono-num text-2xl font-bold text-[#145460]">
                {insights.measuredAverageScore !== null
                  ? `${insights.measuredAverageScore} / 100`
                  : "No scored sessions yet"}
              </p>
              <p className="text-xs text-[#145460]">
                Derived exclusively from coaching evaluations of your submitted practice transcripts.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Skill-wise Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Skill-Wise Breakdown</CardTitle>
          <CardDescription>
            Skills remain unmeasured until you complete at least one related practice session.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.skillBreakdown.map((item) => (
            <div
              key={item.skill}
              className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-[#122138]">{item.skill}</p>
                {item.measuredScore !== null ? (
                  <span className="font-mono-num text-sm font-bold text-[#1C6E7D]">
                    {item.measuredScore}%
                  </span>
                ) : (
                  <Badge variant="neutral">Not assessed yet</Badge>
                )}
              </div>
              <Progress
                value={item.measuredScore ?? 0}
                tone={item.measuredScore && item.measuredScore >= 75 ? "success" : "teal"}
              />
              <p className="text-xs text-[#4B5A70]">
                {item.practiceCount > 0 || item.missionCount > 0
                  ? `${item.practiceCount} practice session(s) • ${item.missionCount} mission(s) logged`
                  : item.evaluatedReviewCount > 0
                  ? `Evaluated across ${item.evaluatedReviewCount} coaching review(s)`
                  : "0 practice session(s) • 0 mission(s) logged"}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Practice History & Personal Reflections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Practice History ({completedSessions.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {completedSessions.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <EmptyStateArt className="h-20 w-20 mx-auto" />
                <p className="text-sm text-[#4B5A70]">
                  Complete a simulation in the Practice Arena and click &ldquo;Generate Coaching Feedback&rdquo; to build your history.
                </p>
              </div>
            ) : (
              completedSessions.map((session) => {
                const avg = session.feedback?.dimensions.length
                  ? Math.round(
                      session.feedback.dimensions.reduce((a, b) => a + b.score, 0) /
                        session.feedback.dimensions.length
                    )
                  : null;
                return (
                  <div
                    key={session.id}
                    className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#122138]">
                        {session.scenarioTitle}
                      </p>
                      {avg !== null ? (
                        <Badge variant="teal" className="font-mono-num">
                          {avg}%
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-[#4B5A70]">
                      {session.category} • {session.turns.filter((t) => t.speaker === "user").length} user replies •{" "}
                      {formatShortDate(session.completedAt ?? session.startedAt)}
                    </p>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Personal Mission Reflections ({insights.recentReflections.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {insights.recentReflections.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <p className="text-sm text-[#4B5A70]">
                  No real-world reflections recorded yet. Complete a mission and reflect on how it felt.
                </p>
                <Link href="/app/missions">
                  <Button variant="outline" size="sm">
                    Open Missions
                  </Button>
                </Link>
              </div>
            ) : (
              insights.recentReflections.map((ref) => (
                <div
                  key={ref.id}
                  className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#122138]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#267355]" />
                      {ref.missionTitle}
                    </span>
                    <span className="text-[11px] text-[#69778B]">
                      {formatShortDate(ref.completedAt)}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B5A70] leading-relaxed">
                    {ref.reflection}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Saved Voice Delivery Progression */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            AI Voice Delivery History ({voiceAnalyses.length})
          </CardTitle>
          <CardDescription>
            Observable pace, filler count, volume consistency, and repeat-attempt comparison scores.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {voiceAnalyses.length === 0 ? (
            <p className="text-xs text-[#4B5A70]">
              Record a spoken practice attempt inside the Practice Arena to start tracking your vocal delivery progression.
            </p>
          ) : (
            voiceAnalyses.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#122138]">
                    {item.scenarioId} · Attempt #{item.attemptNumber}
                  </p>
                  <p className="text-xs text-[#4B5A70]">
                    {item.acousticTelemetry.wordsPerMinute} WPM ·{" "}
                    {item.acousticTelemetry.fillerCount} fillers ·{" "}
                    {item.durationSeconds}s · {formatShortDate(item.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {item.hasStoredAudio && (
                    <audio controls src={`/api/voice/${item.id}/audio`} className="h-8" />
                  )}
                  <Badge variant="teal" className="font-mono-num">
                    {item.overallScore}/100
                  </Badge>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
