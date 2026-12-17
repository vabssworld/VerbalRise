"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Compass,
  Flame,
  MapPin,
  MessageSquare,
  Sparkles,
  Target,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

const FAQ_ITEMS = [
  {
    q: "How is VerbalRise different from a video public-speaking course?",
    a: "Watching tips rarely changes how you feel when a professor or interviewer puts you on the spot. VerbalRise pairs active multi-turn scenario practice with structured text feedback, real-world everyday missions, and city-based peer circles.",
  },
  {
    q: "How does AI coaching & voice delivery feedback work?",
    a: "VerbalRise combines multi-turn conversation coaching with Web Audio acoustic delivery telemetry and AI evaluation (when configured). It measures observable speaking characteristics like pace (WPM), pauses, filler words, vocal volume consistency, pitch variation, structure, and relevance — never claiming psychological diagnosis or voiceprint identity.",
  },
  {
    q: "How do meetups, workshops, and automatic group chats work?",
    a: "You can discover workshops and meetups across Indian cities with real-time seat limits and optional near-me sorting. Once you confirm an event or workshop booking, you are automatically added to that event's private cohort group chat.",
  },
  {
    q: "How is my personal data and voice audio protected?",
    a: "Every user creates a private, password-hashed verified account. Your email, contact number, AI feedback, and voice recordings are strictly isolated to your account and never exposed in community feeds or cohort chats. You can delete stored audio or export/delete your account anytime in Settings.",
  },
  {
    q: "Can colleges pilot VerbalRise for student cohorts?",
    a: "Yes. Colleges can request a pilot covering structured campus speaking challenges, placement interview labs, peer practice tables, and planned partner-enabled VR practice modules via the For Colleges enquiry form.",
  },
];

export function ProductUiShowcase() {
  const [tab, setTab] = React.useState<"simulator" | "feedback" | "missions">("simulator");

  return (
    <div className="rounded-3xl border border-[#E6E0D4] bg-white p-4 sm:p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D4] pb-4">
        <div
          role="tablist"
          aria-label="Product interface previews"
          className="inline-flex flex-wrap gap-1.5 rounded-xl bg-[#F3EFE7] p-1 border border-[#E6E0D4]"
        >
          {[
            { id: "simulator" as const, label: "1. Practice Simulator" },
            { id: "feedback" as const, label: "2. Coaching Signals" },
            { id: "missions" as const, label: "3. Real-World Missions" },
          ].map((item) => (
            <button
              key={item.id}
              id={`showcase-tab-${item.id}`}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              aria-controls={`showcase-panel-${item.id}`}
              onClick={() => setTab(item.id)}
              className={cn(
                "rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-colors cursor-pointer",
                tab === item.id
                  ? "bg-white text-[#122138] shadow-xs"
                  : "text-[#4B5A70] hover:text-[#122138]"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <Link href="/app/practice" className="text-xs font-semibold text-[#1C6E7D] hover:underline inline-flex items-center gap-1">
          Try live workspace
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {tab === "simulator" && (
        <div
          id="showcase-panel-simulator"
          role="tabpanel"
          aria-labelledby="showcase-tab-simulator"
          className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5"
        >
          <div className="lg:col-span-5 rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="teal">Classroom & Group Discussions</Badge>
              <span className="font-mono-num text-xs text-[#69778B]">8 min • Intermediate</span>
            </div>
            <h4 className="font-display text-base font-semibold text-[#122138]">
              Defending your project feasibility to a sceptical professor
            </h4>
            <p className="text-xs text-[#4B5A70] leading-relaxed">
              Your guide appreciates your problem statement but doubts a three-person team can validate real user data in 10 weeks.
            </p>
            <div className="rounded-xl bg-white border border-[#E6E0D4] p-3 text-xs space-y-1">
              <p className="font-semibold text-[#122138]">Adaptive partner behaviour</p>
              <p className="text-[#4B5A70]">
                If your reply is vague or overly brief, Prof. Deshmukh pushes for concrete numbers or milestones before advancing.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-[#E6E0D4] bg-white p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#69778B]">
              <span>Round 2 of 3 • Multi-turn Simulation</span>
              <span className="text-[#1C6E7D] font-medium">Optional voice transcript supported</span>
            </div>
            <div className="space-y-2.5 text-sm">
              <div className="rounded-xl bg-[#F3EFE7] p-3 text-[#122138]">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#69778B] mb-1">
                  Prof. Deshmukh
                </p>
                &ldquo;Suppose only half your target participants respond by week four. What is your concrete fallback?&rdquo;
              </div>
              <div className="rounded-xl bg-[#EAF4F5] border border-[#C6E2E6] p-3 text-[#122138] ml-4 sm:ml-10">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#145460] mb-1">
                  Learner Response
                </p>
                &ldquo;Because recruitment can lag, we capped phase one at 25 volunteers and pre-arranged baseline logs from last semester&apos;s lab study as our week-4 fallback.&rdquo;
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "feedback" && (
        <div
          id="showcase-panel-feedback"
          role="tabpanel"
          aria-labelledby="showcase-tab-feedback"
          className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5"
        >
          <div className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-[#122138]">Measured Text Signals</p>
              <Badge variant="neutral">Demo Rule-Based Coach</Badge>
            </div>
            {[
              { label: "Clarity", score: 84, note: "Zero filler phrases detected across 2 turns" },
              { label: "Structure", score: 80, note: "Used causal signposting ('Because...')" },
              { label: "Relevance", score: 88, note: "Directly addressed week-4 fallback risk" },
              { label: "Specificity", score: 82, note: "Included concrete numbers (25 volunteers)" },
            ].map((d) => (
              <div key={d.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[#122138]">{d.label}</span>
                  <span className="font-mono-num text-[#1C6E7D]">{d.score}/100</span>
                </div>
                <Progress value={d.score} />
                <p className="text-[11px] text-[#4B5A70]">{d.note}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#E6E0D4] bg-white p-4 space-y-3 text-sm">
            <p className="font-semibold text-[#122138]">Actionable Coaching Breakdown</p>
            <div className="rounded-xl bg-[#ECF6F1] border border-[#C4E3D4] p-3 text-xs text-[#1E5C44]">
              <strong>What worked well:</strong> Named a concrete contingency data source rather than simply promising harder outreach.
            </div>
            <div className="rounded-xl bg-[#FDF5E9] border border-[#F3DCBA] p-3 text-xs text-[#9A5810]">
              <strong>Where to tighten:</strong> State a specific minimum completion percentage (e.g., 70%) that triggers the fallback.
            </div>
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E6E0D4] p-3 text-xs text-[#4B5A70]">
              <strong className="text-[#122138]">Next practice focus:</strong> Replay once focusing on crisp opening sentences, then log a live classroom question mission.
            </div>
          </div>
        </div>
      )}

      {tab === "missions" && (
        <div
          id="showcase-panel-missions"
          role="tabpanel"
          aria-labelledby="showcase-tab-missions"
          className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <Card className="bg-[#FAF8F4]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="coral">Daily Mission</Badge>
                <span className="font-mono-num text-xs text-[#69778B]">+40 XP</span>
              </div>
              <CardTitle className="text-base mt-2">Ask one question in class</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#4B5A70] space-y-2">
              <p>Ask one clarifying question aloud without prefacing it with an apology.</p>
              <div className="flex items-center gap-1.5 text-[#267355] font-medium">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Verified via reflection</span>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#FAF8F4]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="teal">City Demand Vote</Badge>
                <span className="font-mono-num text-xs text-[#1C6E7D]">23 / 25</span>
              </div>
              <CardTitle className="text-base mt-2">Bengaluru Confidence Circle</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#4B5A70] space-y-2">
              <p>Indiranagar weekend speaking circle unlocks launch status once 25 learners vote.</p>
              <Progress value={23} max={25} tone="coral" />
            </CardContent>
          </Card>

          <Card className="bg-[#FAF8F4]">
            <CardHeader>
              <div className="flex items-center justify-between">
                <Badge variant="neutral">Personal Insights</Badge>
                <Flame className="h-4 w-4 text-[#E46036]" />
              </div>
              <CardTitle className="text-base mt-2">Reflection & Skill Log</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-[#4B5A70] space-y-2">
              <p>Tracks real sessions, mission reflections, and weekly consistency separately from self-ratings.</p>
              <div className="inline-flex items-center gap-1.5 text-[#122138] font-medium">
                <Target className="h-3.5 w-3.5 text-[#1C6E7D]" />
                <span>Zero invented metrics</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <div className="space-y-3">
      {FAQ_ITEMS.map((item, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={item.q}
            className="rounded-2xl border border-[#E6E0D4] bg-white overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-medium text-[#122138] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
            >
              <span className="text-sm sm:text-base font-semibold">{item.q}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 shrink-0 text-[#69778B] transition-transform duration-200",
                  isOpen && "rotate-180 text-[#122138]"
                )}
              />
            </button>
            {isOpen ? (
              <div className="px-5 pb-4 text-sm text-[#4B5A70] leading-relaxed border-t border-[#F3EFE7] pt-3">
                {item.a}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function LandingProblemsGrid() {
  const problems = [
    {
      title: "Speaking up in class",
      description:
        "You know the answer or question, wait ten seconds too long, and watch the discussion move on without you.",
      icon: MessageSquare,
    },
    {
      title: "Answering unexpected questions",
      description:
        "Your thoughts scatter the moment a professor, judge, or panel asks something you didn't script beforehand.",
      icon: Sparkles,
    },
    {
      title: "Interview anxiety",
      description:
        "Strong project work gets undersold when nerves make introductions rush or behavioural answers turn vague.",
      icon: Target,
    },
    {
      title: "Presenting ideas",
      description:
        "Turning complex technical or creative work into a crisp 3-minute narrative that keeps a room engaged.",
      icon: Compass,
    },
    {
      title: "Handling disagreement",
      description:
        "Pushing back on unrealistic group timelines or feedback politely without staying silent or sounding defensive.",
      icon: Users,
    },
    {
      title: "Networking & starting chats",
      description:
        "Breaking the ice with unfamiliar peers, alumni, or mentors at events without rehearsed awkwardness.",
      icon: MapPin,
    },
  ];

  return (
    <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {problems.map((problem) => {
        const Icon = problem.icon;
        return (
          <Card key={problem.title} className="bg-[#FAF8F4]">
            <CardContent className="p-5 space-y-2.5">
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white border border-[#E6E0D4] text-[#1C6E7D]">
                <Icon className="h-4 w-4" />
              </span>
              <h3 className="font-display text-base font-semibold text-[#122138]">
                {problem.title}
              </h3>
              <p className="text-sm text-[#4B5A70] leading-relaxed">
                {problem.description}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
