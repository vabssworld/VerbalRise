"use client";

import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Compass,
  Flame,
  Info,
  MapPin,
  MessageSquare,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { SAMPLE_PEER_GROUPS } from "@/data/community";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import {
  calculateProgressInsights,
  getTodaysRecommendation,
} from "@/lib/progress/insights";
import { getAllMeetupsForWorkspace } from "@/lib/services/data-service";
import { formatMinutes, formatShortDate } from "@/lib/utils";

export default function DashboardPage() {
  const { activeWorkspace } = useApp();
  if (!activeWorkspace) return null;

  const insights = calculateProgressInsights(activeWorkspace);
  const todayRec = getTodaysRecommendation(activeWorkspace);
  const plan = activeWorkspace.growthPlan;
  const completedSessions = activeWorkspace.practiceSessions.filter(
    (s) => s.status === "completed"
  );

  const completedScenarioIds = new Set(
    completedSessions.map((s) => s.scenarioId)
  );
  const recommendedScenarios = (
    plan
      ? [...PRACTICE_SCENARIOS].sort((a, b) => {
          const aMatch = plan.targetCategories.includes(a.category) ? 2 : 0;
          const bMatch = plan.targetCategories.includes(b.category) ? 2 : 0;
          const aNew = completedScenarioIds.has(a.id) ? 0 : 1;
          const bNew = completedScenarioIds.has(b.id) ? 0 : 1;
          return bMatch + bNew - (aMatch + aNew);
        })
      : PRACTICE_SCENARIOS
  ).slice(0, 3);

  const upcomingWorkshops = activeWorkspace.workshopBookings.filter(
    (b) => b.status === "confirmed-demo"
  );
  const cityMeetups = getAllMeetupsForWorkspace(activeWorkspace)
    .filter((m) => m.city.toLowerCase() === activeWorkspace.profile.city.toLowerCase())
    .slice(0, 2);
  const fallbackMeetups =
    cityMeetups.length > 0
      ? cityMeetups
      : getAllMeetupsForWorkspace(activeWorkspace).slice(0, 2);

  const recentCommunityPosts = activeWorkspace.communityPosts.slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Sample Mode Honest Banner */}
      {activeWorkspace.profile.isSampleDemo ? (
        <div className="rounded-2xl border border-[#F3DCBA] bg-[#FDF5E9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs sm:text-sm text-[#9A5810]">
          <div className="flex items-start gap-2.5">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Viewing Sample Learner Profile: </span>
              The starter session, mission, and workshop booking shown here are sample data for evaluation.
            </div>
          </div>
          <Link href="/onboarding" className="shrink-0">
            <Button variant="outline" size="sm">
              Create My Own Plan
            </Button>
          </Link>
        </div>
      ) : null}

      {/* 1. Personalised Welcome & Primary CTA */}
      <section className="rounded-3xl border border-[#E6E0D4] bg-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="teal">{activeWorkspace.profile.city}</Badge>
            {plan ? (
              <Badge variant="coral">{plan.durationDays}-Day Journey</Badge>
            ) : (
              <Badge variant="neutral">Setup Needed</Badge>
            )}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Welcome back, {activeWorkspace.profile.name.replace(" (Sample Profile)", "")}
          </h1>
          <p className="text-sm text-[#4B5A70]">
            {plan
              ? plan.focusSummary
              : "Complete your 2-minute onboarding to unlock a personalised communication roadmap."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link href={`/app/practice?scenario=${todayRec.scenario.id}`}>
            <Button variant="primary" size="lg">
              Continue Today&apos;s Practice
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          {!plan ? (
            <Link href="/onboarding">
              <Button variant="outline" size="lg">
                Personalise Plan
              </Button>
            </Link>
          ) : null}
        </div>
      </section>

      {/* Top Metrics Row: 4, 5, 7 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-[#69778B]">Weekly Consistency</p>
            <p className="font-mono-num text-2xl font-bold text-[#122138]">
              {insights.activeDaysThisWeek} / 7 days
            </p>
            <Progress value={insights.weeklyConsistencyPct} className="mt-2" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-[#69778B]">Learning Streak</p>
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#E46036]" />
              <p className="font-mono-num text-2xl font-bold text-[#122138]">
                {insights.streakDays} {insights.streakDays === 1 ? "day" : "days"}
              </p>
            </div>
            <p className="text-[11px] text-[#4B5A70]">
              Based on logged sessions & missions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-[#69778B]">Completed Missions</p>
            <div className="flex items-center gap-2">
              <Compass className="h-5 w-5 text-[#1C6E7D]" />
              <p className="font-mono-num text-2xl font-bold text-[#122138]">
                {insights.completedMissionCount}
              </p>
            </div>
            <p className="text-[11px] text-[#4B5A70]">
              {insights.totalXp} XP earned from verified actions
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 space-y-1">
            <p className="text-xs font-medium text-[#69778B]">Practice Completed</p>
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-[#267355]" />
              <p className="font-mono-num text-2xl font-bold text-[#122138]">
                {insights.completedPracticeCount}
              </p>
            </div>
            <p className="text-[11px] text-[#4B5A70]">
              {formatMinutes(insights.totalPracticeMinutes)} total invested
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 2. Today's Recommended Activity + 3. Current Development Journey */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 flex flex-col justify-between">
          <CardHeader>
            <div className="flex items-center justify-between">
              <Badge variant="coral">Today&apos;s Recommended Activity</Badge>
              <span className="font-mono-num text-xs text-[#69778B]">
                Day {todayRec.dayNumber}
              </span>
            </div>
            <CardTitle className="mt-2">{todayRec.scenario.title}</CardTitle>
            <CardDescription>{todayRec.reason}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 space-y-1.5 text-xs">
              <p className="font-semibold text-[#122138]">
                Paired real-world mission: {todayRec.mission.title}
              </p>
              <p className="text-[#4B5A70]">{todayRec.mission.objective}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href={`/app/practice?scenario=${todayRec.scenario.id}`} className="flex-1">
                <Button variant="primary" size="sm" className="w-full">
                  Start Practice ({todayRec.scenario.estimatedMinutes}m)
                </Button>
              </Link>
              <Link href="/app/missions">
                <Button variant="outline" size="sm">
                  View Mission
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>
                  {plan ? plan.headline : "Current Development Journey"}
                </CardTitle>
                <CardDescription>
                  {plan
                    ? `${plan.days.length}-day personalised sequence • ${insights.goalCompletionPct}% milestone progress`
                    : "Complete onboarding to generate your personalised multi-day roadmap."}
                </CardDescription>
              </div>
              <Link href="/app/progress">
                <Button variant="ghost" size="sm">
                  Full Insights
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {plan ? (
              <div className="space-y-2.5">
                {plan.days.slice(0, 4).map((day) => {
                  const scenarioDone = completedSessions.some(
                    (s) => s.scenarioId === day.recommendedScenarioId
                  );
                  const missionDone = activeWorkspace.completedMissions.some(
                    (m) => m.missionId === day.recommendedMissionId
                  );
                  return (
                    <div
                      key={day.dayNumber}
                      className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-[11px] font-bold text-[#1C6E7D]">
                            DAY {day.dayNumber}
                          </span>
                          <span className="text-xs font-semibold text-[#122138] truncate">
                            {day.focusSkill}
                          </span>
                        </div>
                        <p className="text-xs text-[#4B5A70] truncate mt-0.5">
                          {day.guidanceNote}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {scenarioDone || missionDone ? (
                          <Badge variant="success">
                            <CheckCircle2 className="h-3 w-3" />
                            Done
                          </Badge>
                        ) : (
                          <Link href={`/app/practice?scenario=${day.recommendedScenarioId}`}>
                            <Button variant="outline" size="sm">
                              Practise
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#D3CAB9] p-6 text-center space-y-3">
                <Target className="h-7 w-7 text-[#1C6E7D] mx-auto" />
                <p className="text-sm text-[#4B5A70]">
                  No personalised plan generated yet.
                </p>
                <Link href="/onboarding">
                  <Button variant="primary" size="sm">
                    Build My Growth Plan
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* 6. Practice History & 8. Recommended Scenarios */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recent Practice History</CardTitle>
              <Link href="/app/practice" className="text-xs font-semibold text-[#1C6E7D] hover:underline">
                Open Arena
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {completedSessions.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D3CAB9] bg-[#FAF8F4] p-5 text-center space-y-2">
                <p className="text-sm font-medium text-[#122138]">
                  No completed practice sessions yet
                </p>
                <p className="text-xs text-[#4B5A70]">
                  Finish your first multi-turn scenario and generate coaching feedback to track scores here.
                </p>
                <Link href="/app/practice">
                  <Button variant="outline" size="sm">
                    Start First Scenario
                  </Button>
                </Link>
              </div>
            ) : (
              completedSessions.slice(0, 4).map((session) => {
                const avgScore = session.feedback?.dimensions.length
                  ? Math.round(
                      session.feedback.dimensions.reduce((a, b) => a + b.score, 0) /
                        session.feedback.dimensions.length
                    )
                  : null;
                return (
                  <div
                    key={session.id}
                    className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#122138] truncate">
                        {session.scenarioTitle}
                      </p>
                      <p className="text-xs text-[#4B5A70] mt-0.5">
                        {session.category} •{" "}
                        {formatShortDate(session.completedAt ?? session.startedAt)}
                      </p>
                    </div>
                    {avgScore !== null ? (
                      <Badge variant="teal" className="font-mono-num shrink-0">
                        {avgScore}%
                      </Badge>
                    ) : (
                      <Badge variant="neutral">Completed</Badge>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Recommended Scenarios</CardTitle>
              <Link href="/app/practice" className="text-xs font-semibold text-[#1C6E7D] hover:underline">
                View All 12
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recommendedScenarios.map((scenario) => (
              <div
                key={scenario.id}
                className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="neutral">{scenario.difficulty}</Badge>
                    <span className="text-[11px] text-[#69778B]">
                      {scenario.category}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[#122138] truncate mt-1">
                    {scenario.title}
                  </p>
                </div>
                <Link href={`/app/practice?scenario=${scenario.id}`} className="shrink-0">
                  <Button variant="outline" size="sm">
                    Practise
                  </Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* 9. Upcoming Workshops & Meetups + 10. Community Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Workshops & Local Meetups</CardTitle>
              <div className="flex gap-3 text-xs font-semibold text-[#1C6E7D]">
                <Link href="/app/events" className="hover:underline">
                  Events
                </Link>
                <Link href="/app/workshops" className="hover:underline">
                  Workshops
                </Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingWorkshops.length > 0 ? (
              upcomingWorkshops.map((booking) => (
                <div
                  key={booking.id}
                  className="rounded-xl border border-[#C4E3D4] bg-[#ECF6F1] p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#1E5C44] inline-flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {booking.workshopTitle}
                    </span>
                    <Badge variant="success">Demo Reserved</Badge>
                  </div>
                  <p className="text-[#1E5C44]">{booking.sessionLabel}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-[#4B5A70]">
                No workshop reservations yet.{" "}
                <Link href="/app/workshops" className="text-[#1C6E7D] font-medium underline">
                  Browse demo workshops
                </Link>
                .
              </p>
            )}

            {fallbackMeetups.map((meetup) => {
              const voted = activeWorkspace.votedMeetupIds.includes(meetup.id);
              const totalVotes = meetup.baseSampleVotes + (voted ? 1 : 0);
              return (
                <div
                  key={meetup.id}
                  className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#122138] inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#E46036]" />
                      {meetup.title} ({meetup.locality})
                    </span>
                    <span className="font-mono-num text-[#1C6E7D] font-semibold">
                      {totalVotes}/{meetup.threshold}
                    </span>
                  </div>
                  <Progress value={totalVotes} max={meetup.threshold} tone="coral" />
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Community Activity</CardTitle>
              <Link href="/app/community" className="text-xs font-semibold text-[#1C6E7D] hover:underline">
                Open Community
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4B5A70]">
              <Users className="h-4 w-4 text-[#1C6E7D]" />
              <span>
                Joined {activeWorkspace.joinedGroupIds.length} of{" "}
                {SAMPLE_PEER_GROUPS.length} sample peer groups
              </span>
            </div>
            {recentCommunityPosts.map((post) => (
              <div
                key={post.id}
                className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#122138]">{post.authorName}</span>
                  <span className="text-[#69778B]">{post.authorTag}</span>
                </div>
                <p className="text-[#4B5A70] line-clamp-2">{post.content}</p>
              </div>
            ))}
            <Link href="/app/community" className="inline-block">
              <Button variant="outline" size="sm">
                <Sparkles className="h-3.5 w-3.5" />
                Join Weekly Peer Prompt
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
