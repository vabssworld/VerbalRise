import { PricingPlan } from "@/types/verbalrise";

/**
 * Editable pilot demonstration pricing configuration.
 * Keep all plan pricing & benefits in this single source of truth.
 */
export const PRICING_PILOT_NOTICE =
  "Proposed pilot prices for early evaluation only. Selecting a plan in demo mode saves your preference locally — no payment is charged.";

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Starter Practice",
    tier: "Free",
    durationLabel: "Always free in pilot",
    priceINR: 0,
    summary: "Explore guided simulations, core missions, and city meetup discovery.",
    features: [
      "Selected daily simulation scenarios",
      "Core real-world personal growth missions",
      "Basic progress & reflection log",
      "Community prompt discovery & meetup voting",
    ],
  },
  {
    id: "pass-7",
    name: "7-Day Sprint Pass",
    tier: "Premium",
    durationLabel: "7 days",
    priceINR: 99,
    summary: "Focused preparation ahead of placements, vivas, or key presentations.",
    features: [
      "Personalised 7-day sprint plan",
      "Full library of 12+ interactive simulations",
      "Extended multi-dimension coaching feedback",
      "Priority mission progression & detailed insights",
    ],
  },
  {
    id: "pass-10",
    name: "10-Day Growth Pass",
    tier: "Premium",
    durationLabel: "10 days",
    priceINR: 149,
    summary: "Build repeatable speaking habits across campus and workplace scenarios.",
    highlighted: true,
    features: [
      "Personalised 10-day adaptive growth roadmap",
      "All practice categories including spontaneous Q&A",
      "Extended structure & specificity breakdowns",
      "Full mission & reflection analytics",
    ],
  },
  {
    id: "pass-30",
    name: "Monthly Presence Pass",
    tier: "Premium",
    durationLabel: "30 days",
    priceINR: 249,
    summary: "Complete 30-day cycle uniting daily drills, real-world missions, and cohort practice.",
    features: [
      "Personalised 30-day growth roadmap",
      "Unlimited simulations across all difficulty tiers",
      "Full coaching breakdown & stronger-response models",
      "Extended skill progress reports & priority meetup access",
    ],
  },
];
