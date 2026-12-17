"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Download,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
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
import { Input, Select } from "@/components/ui/input";
import { DAILY_MINUTES_OPTIONS, GOAL_OPTIONS } from "@/data/onboarding";
import { cn } from "@/lib/utils";
import { GoalOptionId, WorkspaceUserData } from "@/types/verbalrise";

function SettingsForm({ activeWorkspace }: { activeWorkspace: WorkspaceUserData }) {
  const router = useRouter();
  const { saveSettings, exportJson, resetAllDemoData, signOut } = useApp();

  const [name, setName] = React.useState(activeWorkspace.profile.name);
  const [city, setCity] = React.useState(activeWorkspace.profile.city);
  const [fieldOrOccupation, setFieldOrOccupation] = React.useState(
    activeWorkspace.profile.fieldOrOccupation ?? ""
  );
  const [goals, setGoals] = React.useState<GoalOptionId[]>(
    activeWorkspace.onboarding?.goals ?? ["interview-prep", "clear-ideas"]
  );
  const [dailyMinutes, setDailyMinutes] = React.useState(
    activeWorkspace.preferences.dailyMinutesTarget
  );
  const [dailyReminderEnabled, setDailyReminderEnabled] = React.useState(
    activeWorkspace.preferences.dailyReminderEnabled
  );
  const [weeklyDigestEnabled, setWeeklyDigestEnabled] = React.useState(
    activeWorkspace.preferences.weeklyDigestEnabled
  );
  const [communityUpdatesEnabled, setCommunityUpdatesEnabled] = React.useState(
    activeWorkspace.preferences.communityUpdatesEnabled
  );
  const [shareProgress, setShareProgress] = React.useState(
    activeWorkspace.preferences.shareProgressInSampleGroup
  );
  const [resetDialogOpen, setResetDialogOpen] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function toggleGoal(id: GoalOptionId) {
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (goals.length === 0) {
      setError("Keep at least one growth goal selected.");
      return;
    }
    setError(null);
    saveSettings({
      name,
      city,
      fieldOrOccupation,
      goals,
      preferences: {
        dailyMinutesTarget: dailyMinutes,
        dailyReminderEnabled,
        weeklyDigestEnabled,
        communityUpdatesEnabled,
        shareProgressInSampleGroup: shareProgress,
      },
    });
  }

  function handleExportJson() {
    const json = exportJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `verbalrise-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handleConfirmReset() {
    resetAllDemoData();
    setResetDialogOpen(false);
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="space-y-2">
        <Badge variant="neutral">Settings & Local Data Management</Badge>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
          Profile, goals & privacy controls
        </h1>
        <p className="text-sm text-[#4B5A70]">
          Updating your goals or daily commitment automatically refreshes your personalised development plan.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Learner Profile</CardTitle>
            <CardDescription>
              Stored locally in your browser without collecting sensitive credentials.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="set-name"
                className="block text-xs font-semibold text-[#122138] mb-1.5"
              >
                Display Name *
              </label>
              <Input
                id="set-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="set-city"
                className="block text-xs font-semibold text-[#122138] mb-1.5"
              >
                City *
              </label>
              <Input
                id="set-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="set-field"
                className="block text-xs font-semibold text-[#122138] mb-1.5"
              >
                Field of Study / Occupation
              </label>
              <Input
                id="set-field"
                value={fieldOrOccupation}
                onChange={(e) => setFieldOrOccupation(e.target.value)}
              />
            </div>
            <div>
              <label
                htmlFor="set-minutes"
                className="block text-xs font-semibold text-[#122138] mb-1.5"
              >
                Daily Time Commitment
              </label>
              <Select
                id="set-minutes"
                value={String(dailyMinutes)}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
              >
                {DAILY_MINUTES_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Growth Goals</CardTitle>
            <CardDescription>
              Select the areas you want VerbalRise to prioritise in your plan.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {GOAL_OPTIONS.map((goal) => {
              const selected = goals.includes(goal.id);
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => toggleGoal(goal.id)}
                  className={cn(
                    "flex items-center justify-between rounded-xl border p-3 text-left text-xs font-medium cursor-pointer transition-colors",
                    selected
                      ? "border-[#1C6E7D] bg-[#EAF4F5] text-[#122138]"
                      : "border-[#E6E0D4] bg-white text-[#4B5A70] hover:bg-[#FAF8F4]"
                  )}
                >
                  <span>{goal.label}</span>
                  {selected ? <Check className="h-4 w-4 text-[#1C6E7D]" /> : null}
                </button>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Notifications & Privacy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {[
              {
                label: "Daily practice reminder preference (demo setting)",
                checked: dailyReminderEnabled,
                onChange: setDailyReminderEnabled,
              },
              {
                label: "Weekly progress digest preference",
                checked: weeklyDigestEnabled,
                onChange: setWeeklyDigestEnabled,
              },
              {
                label: "Local city meetup threshold alerts",
                checked: communityUpdatesEnabled,
                onChange: setCommunityUpdatesEnabled,
              },
              {
                label: "Allow displaying my name in sample peer cohort & leaderboard",
                checked: shareProgress,
                onChange: setShareProgress,
              },
            ].map((item) => (
              <label
                key={item.label}
                className="flex items-center justify-between gap-4 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 cursor-pointer"
              >
                <span className="text-xs sm:text-sm text-[#122138]">
                  {item.label}
                </span>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="h-4 w-4 accent-[#1C6E7D]"
                />
              </label>
            ))}

            {error ? (
              <p role="alert" className="text-xs font-medium text-[#C23B3B]">
                {error}
              </p>
            ) : null}

            <div className="pt-2">
              <Button type="submit" variant="primary" className="w-full sm:w-auto whitespace-normal h-auto min-h-10 py-2">
                <Save className="h-4 w-4 shrink-0" />
                Save Changes & Refresh Plan
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Data Portability, Reset & Sign Out */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2 text-[#1C6E7D]">
            <ShieldCheck className="h-4 w-4" />
            <CardTitle className="text-base">Data Export & Demo Reset</CardTitle>
          </div>
          <CardDescription>
            Download a portable JSON backup of your progress, reset demo data to defaults, or sign out of this local profile.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button variant="outline" onClick={handleExportJson} className="w-full sm:w-auto whitespace-normal h-auto min-h-10 py-2">
            <Download className="h-4 w-4 shrink-0" />
            Export Personal Progress (JSON)
          </Button>
          <Button
            variant="outline"
            onClick={() => setResetDialogOpen(true)}
            className="w-full sm:w-auto text-[#C23B3B] border-[#F1C4C4] hover:bg-[#FDECEC]"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Demo Data
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              signOut();
              router.push("/auth");
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>

      <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <div className="flex items-center gap-2 text-[#C23B3B]">
              <AlertTriangle className="h-5 w-5" />
              <DialogTitle>Reset all local demo data?</DialogTitle>
            </div>
            <DialogDescription>
              This clears your custom profiles, practice transcripts, reflections, meetup votes, and simulated bookings in this browser, restoring the clean starter demo state.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setResetDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmReset}>
              Yes, Reset Demo Data
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SettingsPage() {
  const { activeWorkspace } = useApp();
  if (!activeWorkspace) return null;
  return (
    <SettingsForm
      key={`${activeWorkspace.profile.id}-${activeWorkspace.profile.createdAt}`}
      activeWorkspace={activeWorkspace}
    />
  );
}
