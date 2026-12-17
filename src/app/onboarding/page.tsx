"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Sparkles,
  Target,
} from "lucide-react";
import { GrowthStepArt } from "@/components/illustrations/editorial-art";
import { PublicHeader } from "@/components/layout/public-header";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import {
  AGE_RANGES,
  COMMITMENT_OPTIONS,
  DAILY_MINUTES_OPTIONS,
  GOAL_OPTIONS,
  LEARNING_STYLE_OPTIONS,
  POPULAR_CITIES,
  PRACTICE_FREQUENCY_OPTIONS,
  ROLE_STATUS_OPTIONS,
  STRUGGLE_OPTIONS,
} from "@/data/onboarding";
import { GROWTH_MISSIONS } from "@/data/missions";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { cn } from "@/lib/utils";
import {
  CommitmentDuration,
  GoalOptionId,
  LearningStyle,
  OnboardingAnswers,
  RoleStatus,
  StruggleOptionId,
  UserProfile,
} from "@/types/verbalrise";

const TOTAL_STEPS = 5;

function OnboardingWizard({ initialProfile }: { initialProfile: UserProfile | null }) {
  const router = useRouter();
  const { activeWorkspace, submitOnboarding } = useApp();

  const [step, setStep] = React.useState(1);
  const [completed, setCompleted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const prefill = initialProfile && !initialProfile.isSampleDemo ? initialProfile : null;

  const [name, setName] = React.useState(prefill?.name ?? "");
  const [ageRange, setAgeRange] = React.useState<string>(prefill?.ageRange ?? "21–23");
  const [roleStatus, setRoleStatus] = React.useState<RoleStatus>(
    prefill?.roleStatus ?? "student"
  );
  const [city, setCity] = React.useState<string>(prefill?.city ?? "Bengaluru");
  const [fieldOrOccupation, setFieldOrOccupation] = React.useState(
    prefill?.fieldOrOccupation ?? ""
  );

  const [goals, setGoals] = React.useState<GoalOptionId[]>([
    "interview-prep",
    "class-meetings",
  ]);
  const [struggles, setStruggles] = React.useState<StruggleOptionId[]>([
    "unexpected-questions",
    "organising-thoughts",
  ]);
  const [confidenceBaseline, setConfidenceBaseline] = React.useState(5);
  const [practiceFrequency, setPracticeFrequency] =
    React.useState<OnboardingAnswers["practiceFrequency"]>("occasionally");
  const [dailyMinutes, setDailyMinutes] = React.useState<10 | 15 | 25 | 40>(15);
  const [learningStyle, setLearningStyle] = React.useState<LearningStyle>("mixed");
  const [commitmentDuration, setCommitmentDuration] =
    React.useState<CommitmentDuration>(10);

  function toggleGoal(id: GoalOptionId) {
    setError(null);
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function toggleStruggle(id: StruggleOptionId) {
    setError(null);
    setStruggles((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function validateStep(currentStep: number): boolean {
    if (currentStep === 1) {
      if (name.trim().length < 2) {
        setError("Please enter your name (at least 2 characters).");
        return false;
      }
      if (city.trim().length < 2) {
        setError("Please select or enter your city.");
        return false;
      }
    }
    if (currentStep === 2 && goals.length === 0) {
      setError("Please select at least one growth goal.");
      return false;
    }
    if (currentStep === 3 && struggles.length === 0) {
      setError("Please select at least one area where you struggle.");
      return false;
    }
    setError(null);
    return true;
  }

  function handleNext() {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(TOTAL_STEPS, s + 1));
  }

  function handleBack() {
    setError(null);
    setStep((s) => Math.max(1, s - 1));
  }

  async function handleFinish(e: React.FormEvent) {
    e.preventDefault();
    if (step < TOTAL_STEPS) {
      handleNext();
      return;
    }
    if (!validateStep(step)) return;

    const answers: OnboardingAnswers = {
      name: name.trim(),
      ageRange,
      roleStatus,
      city: city.trim(),
      fieldOrOccupation: fieldOrOccupation.trim() || undefined,
      goals,
      struggles,
      confidenceBaseline,
      practiceFrequency,
      dailyMinutes,
      learningStyle,
      commitmentDuration,
      completedAt: new Date().toISOString(),
    };

    const ok = await submitOnboarding(answers);
    if (ok) {
      setCompleted(true);
    }
  }

  const generatedPlan = activeWorkspace?.growthPlan;

  if (completed && generatedPlan) {
    return (
      <Card className="border-[#1C6E7D]/40 bg-white overflow-hidden">
        <CardContent className="p-6 sm:p-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#E6E0D4]">
            <div className="space-y-3 max-w-xl">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#ECF6F1] border border-[#C4E3D4] px-3 py-1 text-xs font-semibold text-[#1E5C44]">
                <CheckCircle2 className="h-4 w-4" />
                <span>Personalised Roadmap Ready</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
                {generatedPlan.headline}
              </h1>
              <p className="text-sm text-[#4B5A70] leading-relaxed">
                {generatedPlan.focusSummary}
              </p>
            </div>
            <GrowthStepArt className="h-24 w-48 shrink-0" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1C6E7D]">
                Priority Practice Tracks
              </p>
              <div className="flex flex-wrap gap-2">
                {generatedPlan.targetCategories.map((cat) => (
                  <Badge key={cat} variant="teal">
                    {cat}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-[#4B5A70] pt-1">
                Daily cadence: {generatedPlan.dailyMinutes} minutes/day across{" "}
                {generatedPlan.durationDays} days.
              </p>
            </div>

            <div className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#B8431D]">
                Starter Real-World Missions
              </p>
              <ul className="space-y-1.5 text-xs text-[#122138]">
                {generatedPlan.starterMissionIds.slice(0, 3).map((mId) => {
                  const mission = GROWTH_MISSIONS.find((m) => m.id === mId);
                  if (!mission) return null;
                  return (
                    <li key={mId} className="flex items-center gap-2">
                      <Compass className="h-3.5 w-3.5 text-[#E46036] shrink-0" />
                      <span>{mission.title}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#122138]">
              First 3 Days of Your Roadmap
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {generatedPlan.days.slice(0, 3).map((day) => {
                const scenario = PRACTICE_SCENARIOS.find(
                  (s) => s.id === day.recommendedScenarioId
                );
                return (
                  <div
                    key={day.dayNumber}
                    className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5 space-y-1.5"
                  >
                    <span className="font-mono-num text-[11px] font-bold text-[#1C6E7D]">
                      DAY {day.dayNumber} • {day.estimatedMinutes} MIN
                    </span>
                    <p className="text-xs font-semibold text-[#122138]">
                      {scenario?.title ?? day.title}
                    </p>
                    <p className="text-[11px] text-[#4B5A70]">{day.guidanceNote}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6E0D4]">
            <Button
              variant="outline"
              onClick={() => {
                setCompleted(false);
                setStep(1);
              }}
            >
              Edit Onboarding Answers
            </Button>
            <Button
              variant="primary"
              size="lg"
              onClick={() => router.push("/app/dashboard")}
            >
              Enter My Dashboard
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="coral">Personalised Onboarding</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138] mt-2">
            Build your communication growth plan
          </h1>
        </div>
        <span className="font-mono-num text-sm font-semibold text-[#1C6E7D]">
          Step {step} of {TOTAL_STEPS}
        </span>
      </div>

      <Progress
        value={step}
        max={TOTAL_STEPS}
        label={`Onboarding step ${step} of ${TOTAL_STEPS}`}
      />

      <Card>
        <CardContent className="p-6 sm:p-8">
          <form onSubmit={handleFinish} className="space-y-6">
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#122138]">
                    Step 1: About you
                  </h2>
                  <p className="text-sm text-[#4B5A70] mt-1">
                    Tell us a little context so scenarios and city circles match your stage.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ob-name"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      Name *
                    </label>
                    <Input
                      id="ob-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Arjun Mehta"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ob-age"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      Age Range
                    </label>
                    <Select
                      id="ob-age"
                      value={ageRange}
                      onChange={(e) => setAgeRange(e.target.value)}
                    >
                      {AGE_RANGES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#122138] mb-2">
                    Current Status
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {ROLE_STATUS_OPTIONS.map((opt) => {
                      const selected = roleStatus === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setRoleStatus(opt.value)}
                          className={cn(
                            "rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                            selected
                              ? "border-[#1C6E7D] bg-[#EAF4F5]"
                              : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4]"
                          )}
                        >
                          <p className="text-sm font-semibold text-[#122138]">
                            {opt.label}
                          </p>
                          <p className="text-xs text-[#4B5A70] mt-1">{opt.detail}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ob-city"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      City *
                    </label>
                    <Input
                      id="ob-city"
                      list="popular-cities"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                    />
                    <datalist id="popular-cities">
                      {POPULAR_CITIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label
                      htmlFor="ob-field"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      Field of Study or Occupation (optional)
                    </label>
                    <Input
                      id="ob-field"
                      value={fieldOrOccupation}
                      onChange={(e) => setFieldOrOccupation(e.target.value)}
                      placeholder="e.g., B.E. CSE / Product Analyst"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#122138]">
                    Step 2: Your growth goals
                  </h2>
                  <p className="text-sm text-[#4B5A70] mt-1">
                    Select all areas you want to strengthen first. Your choices shape which simulations and missions we prioritise.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {GOAL_OPTIONS.map((goal) => {
                    const selected = goals.includes(goal.id);
                    return (
                      <button
                        key={goal.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleGoal(goal.id)}
                        className={cn(
                          "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                          selected
                            ? "border-[#1C6E7D] bg-[#EAF4F5]"
                            : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4]"
                        )}
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#122138]">
                            {goal.label}
                          </p>
                          <p className="text-xs text-[#4B5A70] mt-0.5">
                            {goal.description}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                            selected
                              ? "bg-[#1C6E7D] border-[#1C6E7D] text-white"
                              : "border-[#D3CAB9] bg-white"
                          )}
                        >
                          {selected ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#122138]">
                    Step 3: Where do you struggle?
                  </h2>
                  <p className="text-sm text-[#4B5A70] mt-1">
                    Select the exact moments where you feel stuck or hesitate.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STRUGGLE_OPTIONS.map((item) => {
                    const selected = struggles.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleStruggle(item.id)}
                        className={cn(
                          "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                          selected
                            ? "border-[#E46036] bg-[#FDF0EB]"
                            : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4]"
                        )}
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#122138]">
                            {item.label}
                          </p>
                          <p className="text-xs text-[#4B5A70] mt-0.5">{item.hint}</p>
                        </div>
                        <span
                          className={cn(
                            "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                            selected
                              ? "bg-[#E46036] border-[#E46036] text-white"
                              : "border-[#D3CAB9] bg-white"
                          )}
                        >
                          {selected ? <Check className="h-3.5 w-3.5" /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#122138]">
                    Step 4: Your starting point
                  </h2>
                  <p className="text-sm text-[#4B5A70] mt-1">
                    This helps calibrate scenario difficulty and daily practice time.
                  </p>
                </div>

                <div className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      id="confidence-slider-label"
                      className="text-sm font-semibold text-[#122138]"
                    >
                      Self-reported speaking confidence (1–10)
                    </label>
                    <span className="font-mono-num text-lg font-bold text-[#1C6E7D]">
                      {confidenceBaseline} / 10
                    </span>
                  </div>
                  <Slider
                    min={1}
                    max={10}
                    step={1}
                    value={[confidenceBaseline]}
                    onValueChange={([v]) => setConfidenceBaseline(v)}
                    aria-labelledby="confidence-slider-label"
                  />
                  <div className="flex justify-between text-[11px] text-[#69778B]">
                    <span>1 — Usually stay silent</span>
                    <span>5 — Comfortable with familiar people</span>
                    <span>10 — Ready for high-pressure stages</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ob-freq"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      How often do you practise speaking deliberately?
                    </label>
                    <Select
                      id="ob-freq"
                      value={practiceFrequency}
                      onChange={(e) =>
                        setPracticeFrequency(
                          e.target.value as OnboardingAnswers["practiceFrequency"]
                        )
                      }
                    >
                      {PRACTICE_FREQUENCY_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <label
                      htmlFor="ob-time"
                      className="block text-xs font-semibold text-[#122138] mb-1.5"
                    >
                      Daily time you can realistically invest
                    </label>
                    <Select
                      id="ob-time"
                      value={String(dailyMinutes)}
                      onChange={(e) =>
                        setDailyMinutes(Number(e.target.value) as 10 | 15 | 25 | 40)
                      }
                    >
                      {DAILY_MINUTES_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label} ({opt.hint})
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#122138] mb-2">
                    Preferred learning style
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {LEARNING_STYLE_OPTIONS.map((style) => {
                      const selected = learningStyle === style.value;
                      return (
                        <button
                          key={style.value}
                          type="button"
                          onClick={() => setLearningStyle(style.value)}
                          className={cn(
                            "rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                            selected
                              ? "border-[#1C6E7D] bg-[#EAF4F5]"
                              : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4]"
                          )}
                        >
                          <p className="text-sm font-semibold text-[#122138]">
                            {style.label}
                          </p>
                          <p className="text-xs text-[#4B5A70] mt-1">
                            {style.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#122138]">
                    Step 5: Your commitment
                  </h2>
                  <p className="text-sm text-[#4B5A70] mt-1">
                    Choose the roadmap duration you want to start with right now.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {COMMITMENT_OPTIONS.map((opt) => {
                    const selected = commitmentDuration === opt.days;
                    return (
                      <button
                        key={opt.days}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setCommitmentDuration(opt.days)}
                        className={cn(
                          "rounded-2xl border p-5 text-left transition-all cursor-pointer flex flex-col justify-between gap-4",
                          selected
                            ? "border-[#E46036] bg-[#FDF0EB] ring-1 ring-[#E46036]/30"
                            : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4]"
                        )}
                      >
                        <div>
                          <Badge variant={selected ? "coral" : "neutral"}>
                            {opt.bestFor}
                          </Badge>
                          <h3 className="font-display text-lg font-bold text-[#122138] mt-3">
                            {opt.title}
                          </h3>
                          <p className="text-xs text-[#4B5A70] mt-1.5 leading-relaxed">
                            {opt.subtitle}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#122138]">
                          <Target className="h-3.5 w-3.5 text-[#1C6E7D]" />
                          <span>{opt.days} tailored daily sessions</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error ? (
              <p role="alert" className="text-sm font-medium text-[#C23B3B]">
                {error}
              </p>
            ) : null}

            <div className="flex items-center justify-between gap-3 pt-4 border-t border-[#E6E0D4]">
              {step > 1 ? (
                <Button type="button" variant="outline" onClick={handleBack}>
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </Button>
              ) : (
                <Link
                  href="/auth"
                  className="text-xs font-medium text-[#4B5A70] hover:text-[#122138]"
                >
                  Already have an account? Sign in
                </Link>
              )}

              {step < TOTAL_STEPS ? (
                <Button key="btn-continue" type="button" variant="primary" onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button key="btn-generate-plan" type="submit" variant="primary" size="lg">
                  Generate My Growth Plan
                  <Sparkles className="h-4 w-4" />
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OnboardingPage() {
  const { hydrated, activeWorkspace } = useApp();

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 py-10 sm:py-12">
        {!hydrated ? (
          <div className="py-12 text-sm text-[#4B5A70]">
            Preparing personalised onboarding...
          </div>
        ) : (
          <OnboardingWizard initialProfile={activeWorkspace?.profile ?? null} />
        )}
      </main>
    </div>
  );
}
