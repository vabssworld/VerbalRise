"use client";

import * as React from "react";
import { ArrowRight, CheckCircle2, Compass, MessageSquare, Sparkles, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StageKey = "practice" | "feedback" | "action" | "growth";

const STAGES: Array<{
  key: StageKey;
  step: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
  headline: string;
  caption: string;
}> = [
  {
    key: "practice",
    step: "01",
    label: "Practice",
    icon: MessageSquare,
    accent: "text-[#1C6E7D] bg-[#EAF4F5] border-[#C6E2E6]",
    headline: "Multi-turn scenario rehearsal",
    caption: "Respond to realistic pushback before high-stakes moments happen.",
  },
  {
    key: "feedback",
    step: "02",
    label: "Feedback",
    icon: Sparkles,
    accent: "text-[#B8431D] bg-[#FDF0EB] border-[#F6D3C6]",
    headline: "Specific, text-grounded pointers",
    caption: "Inspect clarity, structure, relevance, and concrete examples.",
  },
  {
    key: "action",
    step: "03",
    label: "Real-world Action",
    icon: Compass,
    accent: "text-[#1E5C44] bg-[#ECF6F1] border-[#C4E3D4]",
    headline: "Everyday confidence missions",
    caption: "Take one clear step in class, work, or local speaking circles.",
  },
  {
    key: "growth",
    step: "04",
    label: "Growth",
    icon: TrendingUp,
    accent: "text-[#122138] bg-[#F3EFE7] border-[#D3CAB9]",
    headline: "Track real patterns over time",
    caption: "Build repeatable presence through reflection and peer practice.",
  },
];

export function HeroJourneyIllustration() {
  const [active, setActive] = React.useState<StageKey>("practice");
  const current = STAGES.find((s) => s.key === active) ?? STAGES[0];

  return (
    <div className="relative rounded-3xl border border-[#E6E0D4] bg-white p-5 sm:p-6 shadow-[0_12px_36px_-18px_rgba(18,33,56,0.18)]">
      {/* Subtle geometric editorial corner curve */}
      <svg
        className="pointer-events-none absolute right-4 top-4 h-20 w-20 text-[#EBE5DA]"
        viewBox="0 0 80 80"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M12 68C12 36 38 12 70 12"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="4 4"
        />
        <circle cx="70" cy="12" r="3" fill="#E46036" fillOpacity="0.65" />
      </svg>

      <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E6E0D4]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1C6E7D]">
            Continuous Growth Loop
          </p>
          <p className="text-sm font-medium text-[#4B5A70] mt-0.5">
            Select a stage to inspect how VerbalRise works
          </p>
        </div>
        <Badge variant="neutral" className="hidden sm:inline-flex">
          Interactive Preview
        </Badge>
      </div>

      {/* Interactive 4-node journey rail */}
      <div
        role="tablist"
        aria-label="VerbalRise journey stages"
        className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2"
      >
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          const isSelected = stage.key === active;
          return (
            <button
              key={stage.key}
              id={`hero-tab-${stage.key}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={`hero-panel-${stage.key}`}
              onClick={() => setActive(stage.key)}
              className={cn(
                "relative flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                isSelected
                  ? "border-[#122138] bg-[#FAF8F4] shadow-xs"
                  : "border-[#E6E0D4] bg-white hover:bg-[#FAF8F4]"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <span className="font-mono-num text-[11px] font-semibold text-[#69778B]">
                  {stage.step}
                </span>
                <span
                  className={cn(
                    "flex h-6 w-6 items-center justify-center rounded-lg border",
                    stage.accent
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
              </div>
              <span className="mt-2 text-xs font-semibold text-[#122138]">
                {stage.label}
              </span>
              {idx < STAGES.length - 1 ? (
                <ArrowRight
                  className="hidden sm:block absolute -right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#B9AE9A] bg-white rounded-full"
                  aria-hidden="true"
                />
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Stage live detail preview */}
      <div
        id={`hero-panel-${active}`}
        role="tabpanel"
        aria-labelledby={`hero-tab-${active}`}
        className="mt-4 rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="font-display text-base font-semibold text-[#122138]">
              {current.headline}
            </h3>
            <p className="text-xs text-[#4B5A70] mt-0.5">{current.caption}</p>
          </div>
          <Badge variant="teal">Stage {current.step}</Badge>
        </div>

        {active === "practice" && (
          <div className="space-y-2.5 text-sm">
            <div className="rounded-xl bg-white border border-[#E6E0D4] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#69778B]">
                Prof. Deshmukh • Classroom Feasibility
              </p>
              <p className="text-[#122138] mt-1">
                &ldquo;Ten weeks is tight for three students. What makes you confident
                this won&apos;t stall halfway through data collection?&rdquo;
              </p>
            </div>
            <div className="rounded-xl bg-[#EAF4F5] border border-[#C6E2E6] p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#145460]">
                Your Practised Reply
              </p>
              <p className="text-[#122138] mt-1">
                &ldquo;First, we scoped phase one to 25 student volunteers in weeks 1–4
                so we test reliability before expanding.&rdquo;
              </p>
            </div>
          </div>
        )}

        {active === "feedback" && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {[
                { label: "Clarity", score: 82 },
                { label: "Structure", score: 78 },
                { label: "Relevance", score: 85 },
                { label: "Specificity", score: 80 },
              ].map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl bg-white border border-[#E6E0D4] p-2.5"
                >
                  <div className="flex items-center justify-between font-medium text-[#122138]">
                    <span>{m.label}</span>
                    <span className="font-mono-num text-[#1C6E7D]">{m.score}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#EBE5DA]">
                    <div
                      className="h-full rounded-full bg-[#1C6E7D]"
                      style={{ width: `${m.score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#4B5A70] bg-white rounded-xl border border-[#E6E0D4] p-3">
              <strong className="text-[#122138]">Next adjustment:</strong> Add your
              fallback criterion if volunteer sign-ups drop below 70% in week 4.
            </p>
          </div>
        )}

        {active === "action" && (
          <div className="rounded-xl bg-white border border-[#E6E0D4] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#122138]">
                Today&apos;s Real-World Mission
              </span>
              <Badge variant="coral">+40 XP</Badge>
            </div>
            <p className="text-sm font-medium text-[#122138]">
              Ask one question in class or team sync without apologising first.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#267355]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Requires real reflection note before completion is logged</span>
            </div>
          </div>
        )}

        {active === "growth" && (
          <div className="rounded-xl bg-white border border-[#E6E0D4] p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-[#122138]">
                  Bengaluru Confidence Circle
                </p>
                <p className="text-[11px] text-[#4B5A70]">
                  Indiranagar • Demand validation vote (Demo)
                </p>
              </div>
              <span className="font-mono-num text-xs font-semibold text-[#1C6E7D]">
                23 / 25 votes
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#EBE5DA]">
              <div className="h-full w-[92%] rounded-full bg-[#E46036]" />
            </div>
            <p className="text-xs text-[#4B5A70]">
              Connect digital skill tracking with real peer speaking circles in your city.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
