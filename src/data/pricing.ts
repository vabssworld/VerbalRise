import { PricingPlan } from "@/types/verbalrise";

export interface CanonicalPlanDefinition {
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
  active: boolean;
}

/**
 * Pure client-safe single source of truth for subscription plan defaults.
 * Seeded cleanly into Postgres `subscription_plans` on bootstrap and editable
 * by the platform owner via /admin.
 */
export const CANONICAL_PLANS: CanonicalPlanDefinition[] = [
  {
    id: "free",
    name: "Free",
    tier: "free",
    priceInr: 0,
    durationDays: 3650,
    summary:
      "Start with core communication drills, limited AI practice sessions, and city meetup discovery.",
    features: [
      "Basic communication practice",
      "Limited AI conversation sessions (3/day)",
      "Limited basic coaching feedback",
      "Basic voice delivery check (2/month)",
      "Basic communication scenarios & starter progress",
    ],
    limits: {
      dailyTextSessions: 3,
      monthlyVoiceAnalyses: 2,
      advancedVoiceAnalysis: false,
      proScenarios: false,
      proAnalytics: false,
      priorityEvents: false,
    },
    highlighted: false,
    active: true,
  },
  {
    id: "student-premium",
    name: "Student Premium",
    tier: "student_premium",
    priceInr: 199,
    durationDays: 30,
    summary:
      "Built for college students preparing for placements, group discussions, vivas, and stage confidence.",
    features: [
      "Extensive AI conversation practice (25/day)",
      "Interview simulations & group discussion labs",
      "Presentation rehearsal & personalised AI feedback",
      "Advanced voice-delivery analysis (30/month) + attempt comparison",
      "Speaking confidence development indicators & personal dashboard",
      "Guided real-world speaking missions & premium challenges",
    ],
    limits: {
      dailyTextSessions: 25,
      monthlyVoiceAnalyses: 30,
      advancedVoiceAnalysis: true,
      proScenarios: false,
      proAnalytics: false,
      priorityEvents: true,
    },
    highlighted: true,
    active: true,
  },
  {
    id: "professional-premium",
    name: "Professional Premium",
    tier: "professional_premium",
    priceInr: 399,
    durationDays: 30,
    summary:
      "Complete communication acceleration for graduates and working professionals across workplace & leadership moments.",
    features: [
      "All Student Premium features included",
      "Professional communication & workplace meeting simulations",
      "Business communication & advanced interview preparation",
      "Leadership & assertiveness exercises",
      "Professional presentation training",
      "Advanced progress analytics & professional roadmap",
      "Unlimited AI text sessions & unlimited voice-delivery analyses",
    ],
    limits: {
      dailyTextSessions: 500,
      monthlyVoiceAnalyses: 500,
      advancedVoiceAnalysis: true,
      proScenarios: true,
      proAnalytics: true,
      priorityEvents: true,
    },
    highlighted: false,
    active: true,
  },
];

export const PRICING_PILOT_NOTICE =
  "Membership plans unlock strictly upon verified UPI or gateway payment settlement.";

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Starter Practice",
    tier: "Free",
    durationLabel: "Always free",
    priceINR: 0,
    summary: "Explore guided simulations, core missions, and city meetup discovery.",
    features: CANONICAL_PLANS[0].features,
  },
  {
    id: "pass-30",
    name: "Student Premium",
    tier: "Premium",
    durationLabel: "30 days",
    priceINR: 199,
    summary: CANONICAL_PLANS[1].summary,
    highlighted: true,
    features: CANONICAL_PLANS[1].features,
  },
];
