"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Info, Minus, Sparkles } from "lucide-react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CANONICAL_PLANS } from "@/data/pricing";
import { cn, formatCurrencyINR } from "@/lib/utils";

interface PlanItem {
  id: string;
  name: string;
  tier: "free" | "student_premium" | "professional_premium";
  priceInr: number;
  durationDays: number;
  summary: string;
  features: string[];
  limits: {
    dailyTextSessions: number;
    monthlyVoiceAnalyses: number;
    advancedVoiceAnalysis: boolean;
    proScenarios: boolean;
    proAnalytics: boolean;
    priorityEvents: boolean;
  };
  highlighted: boolean;
}

const COMPARISON_ROWS: Array<{
  feature: string;
  free: string;
  student: string;
  professional: string;
}> = [
  {
    feature: "Monthly Price (INR)",
    free: "₹0",
    student: "₹199 / month",
    professional: "₹399 / month",
  },
  {
    feature: "AI Text Practice Sessions",
    free: "Limited (3 / day)",
    student: "Extensive (25 / day)",
    professional: "Unlimited",
  },
  {
    feature: "AI Voice Delivery Analysis",
    free: "Basic check (2 / month)",
    student: "Advanced 11-metric (30 / mo)",
    professional: "Advanced Unlimited",
  },
  {
    feature: "Interview & Group Discussion Prep",
    free: "Starter scenarios",
    student: "Full Interview + GD + Viva labs",
    professional: "All + Executive & Behavioural Prep",
  },
  {
    feature: "Workplace, Business & Leadership Sims",
    free: "—",
    student: "—",
    professional: "Full Library + Assertiveness Labs",
  },
  {
    feature: "Speaking Confidence Indicators & Comparison",
    free: "Basic score summary",
    student: "Attempt-over-attempt delta tracking",
    professional: "Full analytics & Professional Roadmap",
  },
  {
    feature: "Guided Real-World Missions & Challenges",
    free: "Core starter missions",
    student: "Full guided missions & challenges",
    professional: "Full missions + priority event perks",
  },
];

export default function PricingPage() {
  const router = useRouter();
  const { session } = useApp();
  const [plans, setPlans] = React.useState<PlanItem[]>(CANONICAL_PLANS);

  React.useEffect(() => {
    fetch("/api/plans", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.plans?.length) {
          setPlans(json.plans);
        }
      })
      .catch(() => undefined);
  }, []);

  function handleSelectPlan(plan: PlanItem) {
    if (plan.priceInr === 0 || plan.id === "free") {
      router.push(session ? "/app/dashboard" : "/auth?mode=register");
      return;
    }
    const checkoutTarget = `/checkout?plan=${encodeURIComponent(plan.id)}`;
    if (!session) {
      router.push(`/auth?mode=register&next=${encodeURIComponent(checkoutTarget)}`);
      return;
    }
    router.push(checkoutTarget);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-12">
        <div className="max-w-2xl space-y-3">
          <Badge variant="coral">Memberships &amp; Plans</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#122138]">
            Choose a practice plan built for your stage
          </h1>
          <p className="text-sm sm:text-base text-[#4B5A70]">
            Start on the Free plan with core drills, or unlock advanced AI voice-delivery coaching, interview labs, and leadership scenarios with Student or Professional Premium.
          </p>
        </div>

        <div className="rounded-2xl border border-[#C6E2E6] bg-[#EAF4F5] p-4 flex items-start gap-3 text-xs sm:text-sm text-[#145460]">
          <Info className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Backend-Verified Subscription Activation</p>
            <p className="mt-0.5">
              Premium membership unlocks only after verified payment confirmation (via UPI transaction reconciliation or verified payment gateway webhook). Subscription quotas and scenario limits are enforced server-side.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((plan) => {
            const isCurrent = session?.planId === plan.id;
            return (
              <Card
                key={plan.id}
                className={cn(
                  "flex flex-col justify-between",
                  plan.highlighted && "border-[#E46036] ring-1 ring-[#E46036]/25",
                  isCurrent && "border-[#1C6E7D] ring-2 ring-[#1C6E7D]/30"
                )}
              >
                <div>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={plan.priceInr > 0 ? "coral" : "neutral"}>
                        {plan.priceInr > 0 ? "Premium" : "Free"}
                      </Badge>
                      <span className="text-xs text-[#69778B]">
                        {plan.priceInr === 0 ? "Ongoing free access" : `${plan.durationDays} days`}
                      </span>
                    </div>
                    <CardTitle className="mt-3 text-xl">{plan.name}</CardTitle>
                    <p className="font-mono-num text-3xl font-bold text-[#122138] mt-2">
                      {plan.priceInr === 0 ? "₹0" : `${formatCurrencyINR(plan.priceInr)}`}
                      {plan.priceInr > 0 && (
                        <span className="text-xs font-normal text-[#69778B]"> / month</span>
                      )}
                    </p>
                    <CardDescription>{plan.summary}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {plan.features.map((feat) => (
                      <div key={feat} className="flex items-start gap-2 text-xs text-[#122138]">
                        <CheckCircle2 className="h-4 w-4 text-[#267355] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </div>
                    ))}
                  </CardContent>
                </div>

                <div className="p-6 pt-2">
                  <Button
                    variant={plan.highlighted ? "primary" : isCurrent ? "teal" : "outline"}
                    className="w-full"
                    onClick={() => handleSelectPlan(plan)}
                  >
                    {isCurrent ? (
                      <>
                        <Sparkles className="h-4 w-4" />
                        Current Active Plan
                      </>
                    ) : plan.priceInr === 0 ? (
                      <>
                        Start Free
                        <ArrowRight className="h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Upgrade to {plan.name}
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Clear Side-by-Side Comparison Table */}
        <section className="space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-bold text-[#122138]">
              Plan Feature Comparison
            </h2>
            <p className="text-sm text-[#4B5A70]">
              Exact breakdown of what is available for free versus paid memberships.
            </p>
          </div>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#E6E0D4] bg-[#FAF8F4]">
                    <th className="p-4 font-semibold text-[#122138]">Capability</th>
                    <th className="p-4 font-semibold text-[#122138]">Free</th>
                    <th className="p-4 font-semibold text-[#E46036]">Student Premium (₹199/mo)</th>
                    <th className="p-4 font-semibold text-[#1C6E7D]">Professional Premium (₹399/mo)</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="border-b border-[#E6E0D4] last:border-0">
                      <td className="p-4 font-medium text-[#122138]">{row.feature}</td>
                      <td className="p-4 text-[#4B5A70]">
                        {row.free === "—" ? <Minus className="h-4 w-4 text-[#9AA6B8]" /> : row.free}
                      </td>
                      <td className="p-4 text-[#122138] font-medium">
                        {row.student === "—" ? <Minus className="h-4 w-4 text-[#9AA6B8]" /> : row.student}
                      </td>
                      <td className="p-4 text-[#122138] font-medium">{row.professional}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        <div className="text-center text-xs text-[#69778B]">
          Already paid?{" "}
          <Link href="/app/settings" className="text-[#1C6E7D] font-semibold hover:underline">
            View your payment &amp; subscription status in Settings
          </Link>
          .
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
