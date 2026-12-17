"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, CheckCircle2, Info, Sparkles } from "lucide-react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PRICING_PILOT_NOTICE, PRICING_PLANS } from "@/data/pricing";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { PricingPlan } from "@/types/verbalrise";

function PricingContent() {
  const searchParams = useSearchParams();
  const initialPlanId = searchParams.get("select");
  const { activeWorkspace, chooseMembership, enterDemoMode } = useApp();
  const [selectedPlan, setSelectedPlan] = React.useState<PricingPlan | null>(() => {
    return PRICING_PLANS.find((p) => p.id === initialPlanId) ?? null;
  });

  function handleSelectPlan(plan: PricingPlan) {
    setSelectedPlan(plan);
    if (!activeWorkspace) {
      enterDemoMode();
    }
    chooseMembership(plan);
  }

  const currentPlanId = activeWorkspace?.membership?.planId ?? null;

  return (
    <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      <div className="max-w-2xl space-y-3">
        <Badge variant="coral">Pilot Membership Preview</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#122138]">
          Simple passes built around real practice cycles
        </h1>
        <p className="text-sm sm:text-base text-[#4B5A70]">
          Start free with core drills and missions, or evaluate our proposed sprint and monthly pilot passes.
        </p>
      </div>

      <div className="rounded-2xl border border-[#F3DCBA] bg-[#FDF5E9] p-4 flex items-start gap-3 text-sm text-[#9A5810]">
        <Info className="h-5 w-5 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold">Simulated Demonstration Pricing</p>
          <p className="text-xs sm:text-sm mt-0.5">{PRICING_PILOT_NOTICE}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {PRICING_PLANS.map((plan) => {
          const isActive = currentPlanId === plan.id;
          return (
            <Card
              key={plan.id}
              className={cn(
                "flex flex-col justify-between",
                plan.highlighted && "border-[#E46036] ring-1 ring-[#E46036]/25",
                isActive && "border-[#1C6E7D] ring-2 ring-[#1C6E7D]/25"
              )}
            >
              <div>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant={plan.tier === "Premium" ? "coral" : "neutral"}>
                      {plan.tier}
                    </Badge>
                    <span className="text-xs text-[#69778B]">{plan.durationLabel}</span>
                  </div>
                  <CardTitle className="mt-3">{plan.name}</CardTitle>
                  <p className="font-mono-num text-3xl font-bold text-[#122138] mt-2">
                    {plan.priceINR === 0 ? "₹0" : formatCurrencyINR(plan.priceINR)}
                  </p>
                  <CardDescription>{plan.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  {plan.features.map((feat) => (
                    <div
                      key={feat}
                      className="flex items-start gap-2 text-xs text-[#122138]"
                    >
                      <CheckCircle2 className="h-4 w-4 text-[#267355] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </CardContent>
              </div>

              <div className="p-5 pt-0">
                <Button
                  variant={isActive ? "teal" : plan.highlighted ? "primary" : "outline"}
                  className="w-full"
                  onClick={() => handleSelectPlan(plan)}
                >
                  {isActive ? "Selected (Demo Mode)" : `Select ${plan.name}`}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {selectedPlan || activeWorkspace?.membership ? (
        <Card className="bg-white border-[#1C6E7D]/40">
          <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#E46036]" />
                <p className="text-sm font-semibold text-[#122138]">
                  Active Demo Selection:{" "}
                  {(selectedPlan?.name ?? activeWorkspace?.membership?.planName) || ""}
                </p>
              </div>
              <p className="text-xs text-[#4B5A70]">
                Saved locally to your browser workspace as a simulated pilot selection. No payment was processed or subscription billed.
              </p>
            </div>
            <Link href="/app/dashboard">
              <Button variant="primary">
                Continue in Workspace
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : null}
    </main>
  );
}

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <React.Suspense
        fallback={
          <div className="flex-1 mx-auto max-w-7xl px-6 py-12 text-sm text-[#4B5A70]">
            Loading pilot plans...
          </div>
        }
      >
        <PricingContent />
      </React.Suspense>
      <PublicFooter />
    </div>
  );
}
