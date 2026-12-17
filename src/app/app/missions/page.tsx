"use client";

import * as React from "react";
import { CheckCircle2, Clock, Compass, Sparkles, Trophy } from "lucide-react";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/input";
import { GROWTH_MISSIONS } from "@/data/missions";
import { calculateProgressInsights } from "@/lib/progress/insights";
import { cn, formatShortDate } from "@/lib/utils";
import { GrowthMission } from "@/types/verbalrise";

export default function MissionsPage() {
  const { activeWorkspace, completeMission } = useApp();
  const [selectedMission, setSelectedMission] = React.useState<GrowthMission | null>(
    null
  );
  const [checkedCriteria, setCheckedCriteria] = React.useState<string[]>([]);
  const [reflection, setReflection] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [filterSkill, setFilterSkill] = React.useState<string>("All");

  if (!activeWorkspace) return null;

  const insights = calculateProgressInsights(activeWorkspace);
  const completedMissionIds = new Set(
    activeWorkspace.completedMissions.map((m) => m.missionId)
  );
  const userGoals = activeWorkspace.onboarding?.goals ?? [];

  // Adaptively sort missions matching user goals first
  const sortedMissions = [...GROWTH_MISSIONS].sort((a, b) => {
    const overlapA = a.alignedGoals.filter((g) => userGoals.includes(g)).length;
    const overlapB = b.alignedGoals.filter((g) => userGoals.includes(g)).length;
    return overlapB - overlapA;
  });

  const dailyChallenge =
    sortedMissions.find(
      (m) => m.cadence === "daily-pool" && !completedMissionIds.has(m.id)
    ) ?? sortedMissions.find((m) => m.cadence === "daily-pool")!;

  const weeklyChallenge =
    sortedMissions.find(
      (m) => m.cadence === "weekly-pool" && !completedMissionIds.has(m.id)
    ) ?? sortedMissions.find((m) => m.cadence === "weekly-pool")!;

  const visibleMissions =
    filterSkill === "All"
      ? sortedMissions
      : sortedMissions.filter((m) => m.skillFocus === filterSkill);

  function openMissionModal(mission: GrowthMission) {
    setSelectedMission(mission);
    setCheckedCriteria([]);
    setReflection("");
    setFormError(null);
  }

  function toggleCriterion(item: string) {
    setCheckedCriteria((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  }

  async function handleSaveCompletion(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedMission) return;
    if (checkedCriteria.length === 0) {
      setFormError("Please confirm at least one completion criterion you carried out.");
      return;
    }
    const cleanRef = reflection.trim();
    const refWords = cleanRef.split(/\s+/).filter(Boolean).length;
    if (cleanRef.length < 20 || refWords < 4) {
      setFormError(
        "Write a genuine reflection (at least 20 characters and 4 words) about how the real-world step went."
      );
      return;
    }

    const res = await completeMission({
      missionId: selectedMission.id,
      missionTitle: selectedMission.title,
      skillFocus: selectedMission.skillFocus,
      xpEarned: selectedMission.xpReward,
      reflection,
      criteriaChecked: checkedCriteria,
    });

    if (!res.ok) {
      setFormError(res.error ?? "Could not log mission.");
      return;
    }

    setSelectedMission(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="coral">Personal Growth Missions</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Bridge practice to real life
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Real confidence grows outside the screen. Take on an everyday action, verify your completion criteria, and record an honest reflection to earn XP.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E6E0D4] bg-white px-4 py-3 flex items-center gap-3 shrink-0">
          <Trophy className="h-5 w-5 text-[#E46036]" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#69778B]">
              Mission XP & Completed
            </p>
            <p className="font-mono-num text-sm font-bold text-[#122138]">
              {insights.totalXp} XP • {insights.completedMissionCount} completed
            </p>
          </div>
        </div>
      </div>

      {/* Daily & Weekly Adaptive Challenges */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          { label: "Today's Daily Challenge", mission: dailyChallenge, tone: "coral" as const },
          { label: "This Week's Challenge", mission: weeklyChallenge, tone: "teal" as const },
        ].map(({ label, mission, tone }) => (
          <Card
            key={label}
            className={cn(
              "border-2",
              tone === "coral"
                ? "border-[#E46036]/30 bg-[#FDF0EB]/40"
                : "border-[#1C6E7D]/30 bg-[#EAF4F5]/40"
            )}
          >
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <Badge variant={tone}>{label}</Badge>
                <span className="font-mono-num text-xs font-semibold text-[#122138]">
                  +{mission.xpReward} XP • {mission.estimatedMinutes}m
                </span>
              </div>
              <CardTitle className="mt-2">{mission.title}</CardTitle>
              <CardDescription>{mission.objective}</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center justify-between gap-3">
              <span className="text-xs text-[#4B5A70]">
                Skill focus: <strong className="text-[#122138]">{mission.skillFocus}</strong>
              </span>
              <Button
                variant={tone === "coral" ? "primary" : "teal"}
                size="sm"
                onClick={() => openMissionModal(mission)}
              >
                Start & Log Mission
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Skill Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          "All",
          "Listening and Questioning",
          "Clarity",
          "Response Structure",
          "Assertiveness",
          "Presentation Practice",
          "Spontaneous Communication",
        ].map((skill) => (
          <button
            key={skill}
            type="button"
            onClick={() => setFilterSkill(skill)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              filterSkill === skill
                ? "border-[#122138] bg-[#122138] text-white"
                : "border-[#D3CAB9] bg-white text-[#4B5A70] hover:bg-[#F3EFE7]"
            )}
          >
            {skill}
          </button>
        ))}
      </div>

      {/* Full Mission Library */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {visibleMissions.map((mission) => {
          const isCompleted = completedMissionIds.has(mission.id);
          const isGoalAligned = mission.alignedGoals.some((g) =>
            userGoals.includes(g)
          );

          return (
            <Card key={mission.id} className="flex flex-col justify-between">
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="teal">{mission.skillFocus}</Badge>
                    <Badge variant="neutral">{mission.difficulty}</Badge>
                    {isGoalAligned ? <Badge variant="coral">Goal Match</Badge> : null}
                    {isCompleted ? <Badge variant="success">Completed</Badge> : null}
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono-num text-xs text-[#69778B]">
                    <Clock className="h-3.5 w-3.5" />
                    {mission.estimatedMinutes}m • +{mission.xpReward} XP
                  </span>
                </div>
                <CardTitle className="text-lg mt-2.5">{mission.title}</CardTitle>
                <CardDescription>{mission.objective}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 space-y-2 text-xs">
                  <p className="font-semibold text-[#122138]">Action Steps</p>
                  <ul className="list-disc pl-4 space-y-1 text-[#4B5A70]">
                    {mission.instructions.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ul>
                  <p className="font-semibold text-[#122138] pt-1">
                    Reflection Question
                  </p>
                  <p className="text-[#4B5A70] italic">{mission.reflectionQuestion}</p>
                </div>

                <Button
                  variant={isCompleted ? "outline" : "primary"}
                  className="w-full"
                  onClick={() => openMissionModal(mission)}
                >
                  <Compass className="h-4 w-4" />
                  {isCompleted ? "Log Another Rep" : "Start & Complete Mission"}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Completed Missions History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Completed Mission Log ({activeWorkspace.completedMissions.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {activeWorkspace.completedMissions.length === 0 ? (
            <p className="text-sm text-[#4B5A70]">
              You haven&apos;t logged a completed real-world mission yet. Choose one above, try it in real life, and record your reflection.
            </p>
          ) : (
            activeWorkspace.completedMissions.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[#267355]" />
                    <span className="text-sm font-semibold text-[#122138]">
                      {item.missionTitle}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="success">+{item.xpEarned} XP</Badge>
                    <span className="text-xs text-[#69778B]">
                      {formatShortDate(item.completedAt)}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-[#4B5A70] leading-relaxed">
                  {item.reflection}
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Completion & Reflection Modal */}
      <Dialog
        open={Boolean(selectedMission)}
        onOpenChange={(open) => {
          if (!open) setSelectedMission(null);
        }}
      >
        <DialogContent>
          {selectedMission ? (
            <form onSubmit={handleSaveCompletion} className="space-y-4">
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#E46036]" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#B8431D]">
                    Verify Real-World Action
                  </span>
                </div>
                <DialogTitle>{selectedMission.title}</DialogTitle>
                <DialogDescription>
                  Complete the real-world step first, confirm what you did, and capture a brief reflection to earn +{selectedMission.xpReward} XP.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#122138]">
                  Completion Criteria (check what you actually carried out)
                </p>
                {selectedMission.completionCriteria.map((criterion) => {
                  const checked = checkedCriteria.includes(criterion);
                  return (
                    <label
                      key={criterion}
                      className={cn(
                        "flex items-start gap-2.5 rounded-xl border p-3 text-xs cursor-pointer",
                        checked
                          ? "border-[#267355] bg-[#ECF6F1]"
                          : "border-[#E6E0D4] bg-[#FAF8F4]"
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCriterion(criterion)}
                        className="mt-0.5 accent-[#267355]"
                      />
                      <span className="text-[#122138]">{criterion}</span>
                    </label>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="mission-reflection"
                  className="block text-xs font-semibold text-[#122138]"
                >
                  {selectedMission.reflectionQuestion}
                </label>
                <Textarea
                  id="mission-reflection"
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  placeholder="Write 1–3 honest sentences about what happened..."
                />
                <p className="text-[11px] text-[#69778B]">
                  Minimum 20 characters required so reflections remain meaningful.
                </p>
              </div>

              {formError ? (
                <p role="alert" className="text-xs font-medium text-[#C23B3B]">
                  {formError}
                </p>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedMission(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary">
                  Save Reflection & Complete
                </Button>
              </div>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
