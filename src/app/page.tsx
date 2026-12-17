import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  Compass,
  MapPin,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { HeroJourneyIllustration } from "@/components/illustrations/hero-journey";
import {
  FaqAccordion,
  LandingProblemsGrid,
  ProductUiShowcase,
} from "@/components/landing/landing-sections";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { INITIAL_MEETUP_PROPOSALS } from "@/data/meetups";
import { GROWTH_MISSIONS } from "@/data/missions";
import { CANONICAL_PLANS } from "@/data/pricing";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { WORKSHOPS_CATALOG } from "@/data/workshops";
import { formatCurrencyINR } from "@/lib/utils";

const METHOD_STEPS = [
  {
    num: "01",
    name: "Discover",
    summary: "Map your goals, friction moments, and daily time budget into a personalised plan.",
  },
  {
    num: "02",
    name: "Practise",
    summary: "Rehearse multi-turn scenarios with realistic pushback before high-stakes conversations.",
  },
  {
    num: "03",
    name: "Improve",
    summary: "Receive clear breakdown notes on clarity, structure, relevance, and concrete detail.",
  },
  {
    num: "04",
    name: "Apply",
    summary: "Complete small real-world missions in class, interviews, and work with honest reflection.",
  },
  {
    num: "05",
    name: "Connect",
    summary: "Practise alongside peers in online cohorts, city speaking circles, and live workshops.",
  },
];

export default function HomePage() {
  const featuredScenarios = PRACTICE_SCENARIOS.slice(0, 3);
  const featuredMissions = GROWTH_MISSIONS.slice(0, 3);
  const featuredMeetups = INITIAL_MEETUP_PROPOSALS.slice(0, 2);
  const featuredWorkshops = WORKSHOPS_CATALOG.slice(0, 3);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />

      <main className="flex-1">
        {/* 2. Hero Section */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D3CAB9] bg-white px-3.5 py-1.5 text-xs font-medium text-[#122138]">
                <span className="h-2 w-2 rounded-full bg-[#E46036]" />
                <span>VerbalRise • From practice to presence</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#122138] leading-[1.1]">
                Become confident in the moments that matter.
              </h1>

              <p className="text-base sm:text-lg text-[#4B5A70] leading-relaxed max-w-xl">
                Practise real conversations, build stronger communication habits and
                turn personal growth into everyday action.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href="/onboarding">
                  <Button variant="primary" size="lg">
                    Build My Growth Plan
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="#how-it-works">
                  <Button variant="outline" size="lg">
                    Explore How It Works
                  </Button>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-[#4B5A70]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#1C6E7D]" />
                  AI text &amp; observable voice-delivery coaching
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-[#1C6E7D]" />
                  Built for students & early-career professionals
                </span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroJourneyIllustration />
            </div>
          </div>
        </section>

        {/* 3. Problem Section */}
        <section className="border-y border-[#E6E0D4] bg-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl space-y-3">
              <Badge variant="coral">The Real Gap</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
                Knowing what to say isn&apos;t the same as feeling ready to say it.
              </h2>
              <p className="text-sm sm:text-base text-[#4B5A70]">
                Confidence is not built by consuming passive advice. It is built by
                practising realistic pushback, receiving clear feedback, and applying
                what you learn in real rooms.
              </p>
            </div>

            <LandingProblemsGrid />
          </div>
        </section>

        {/* 4. The VerbalRise Method */}
        <section id="how-it-works" className="scroll-mt-20 py-16 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3">
            <Badge variant="teal">The VerbalRise Method</Badge>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
              A five-step loop connecting digital rehearsal with human interaction.
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {METHOD_STEPS.map((step) => (
              <div
                key={step.name}
                className="rounded-2xl border border-[#E6E0D4] bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono-num text-xs font-bold text-[#E46036]">
                    STEP {step.num}
                  </span>
                  <h3 className="font-display text-lg font-semibold text-[#122138] mt-1">
                    {step.name}
                  </h3>
                  <p className="text-sm text-[#4B5A70] mt-2 leading-relaxed">
                    {step.summary}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Product Feature Showcase */}
        <section className="py-14 bg-[#F3EFE7]/70 border-y border-[#E6E0D4]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-2xl space-y-2">
                <Badge variant="neutral">Inside the Platform</Badge>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
                  See the actual practice, coaching, and mission experience.
                </h2>
              </div>
              <Link href="/auth?mode=register">
                <Button variant="secondary" size="md">
                  Create Free Account
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
            <ProductUiShowcase />
          </div>
        </section>

        {/* 6. Featured Practice Scenarios */}
        <section className="py-16 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <Badge variant="teal">Practice Arena</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
                Featured multi-turn conversation scenarios
              </h2>
              <p className="text-sm sm:text-base text-[#4B5A70]">
                Twelve interactive simulations spanning interviews, classrooms, assertiveness, leadership, and unexpected Q&A.
              </p>
            </div>
            <Link href="/app/practice">
              <Button variant="outline">
                Browse all scenarios
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredScenarios.map((scenario) => (
              <Card key={scenario.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="teal">{scenario.category}</Badge>
                    <span className="font-mono-num text-xs text-[#69778B]">
                      {scenario.difficulty} • {scenario.estimatedMinutes}m
                    </span>
                  </div>
                  <CardTitle className="text-base mt-3">{scenario.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-[#4B5A70] line-clamp-3">
                    {scenario.context}
                  </p>
                  <Link href={`/app/practice?scenario=${scenario.id}`}>
                    <Button variant="outline" size="sm" className="w-full">
                      Start Practice
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 7. Personal Growth Missions & 8. Community/Meetups */}
        <section className="py-16 bg-white border-y border-[#E6E0D4]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-10">
            {/* Missions Preview */}
            <div className="space-y-5">
              <div className="space-y-2">
                <Badge variant="coral">Real-World Missions</Badge>
                <h2 className="font-display text-2xl font-bold text-[#122138]">
                  Small steps outside the screen
                </h2>
                <p className="text-sm text-[#4B5A70]">
                  Every mission pairs clear instructions with a mandatory reflection so growth comes from real action, not empty clicks.
                </p>
              </div>
              <div className="space-y-3">
                {featuredMissions.map((mission) => (
                  <div
                    key={mission.id}
                    className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Compass className="h-4 w-4 text-[#E46036]" />
                        <h3 className="font-semibold text-sm text-[#122138]">
                          {mission.title}
                        </h3>
                      </div>
                      <p className="text-xs text-[#4B5A70]">{mission.objective}</p>
                    </div>
                    <Badge variant="neutral">+{mission.xpReward} XP</Badge>
                  </div>
                ))}
              </div>
              <Link href="/app/missions" className="inline-block">
                <Button variant="outline">
                  Explore Missions
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {/* Community & Local Meetups Preview */}
            <div className="space-y-5">
              <div className="space-y-2">
                <Badge variant="teal">Community & Local Meetups</Badge>
                <h2 className="font-display text-2xl font-bold text-[#122138]">
                  Vote local speaking circles into existence
                </h2>
                <p className="text-sm text-[#4B5A70]">
                  Join sample peer challenges online and vote on city meetups (starting with Bengaluru) to validate local demand before launch.
                </p>
              </div>
              <div className="space-y-3">
                {featuredMeetups.map((meetup) => (
                  <div
                    key={meetup.id}
                    className="rounded-2xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-medium text-[#1C6E7D]">
                          {meetup.city} • {meetup.locality}
                        </p>
                        <h3 className="font-semibold text-sm text-[#122138]">
                          {meetup.title}
                        </h3>
                      </div>
                      <Badge variant="neutral">Sample Proposal</Badge>
                    </div>
                    <Progress
                      value={meetup.baseSampleVotes}
                      max={meetup.threshold}
                      tone="coral"
                    />
                    <div className="flex items-center justify-between text-xs text-[#4B5A70]">
                      <span>{meetup.preferredDateRange}</span>
                      <span className="font-mono-num font-semibold text-[#122138]">
                        {meetup.baseSampleVotes} / {meetup.threshold} votes
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/app/events">
                  <Button variant="teal">
                    Vote on City Meetups
                    <MapPin className="h-4 w-4" />
                  </Button>
                </Link>
                <Link href="/app/community">
                  <Button variant="outline">
                    Peer Challenges
                    <Users className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Workshops Preview */}
        <section className="py-16 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <Badge variant="neutral">Live Workshops & Future VR Pilot</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
                Facilitated sessions & partner-enabled experiences
              </h2>
              <p className="text-sm text-[#4B5A70]">
                Small-cohort live practice workshops with confirmed group chats, plus a transparent preview of planned campus VR scenarios.
              </p>
            </div>
            <Link href="/app/workshops">
              <Button variant="outline">
                View All Workshops
                <CalendarDays className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {featuredWorkshops.map((ws) => (
              <Card key={ws.id}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="teal">{ws.format}</Badge>
                    <span className="font-mono-num text-xs font-semibold text-[#122138]">
                      {ws.priceINR === 0 ? "Free" : formatCurrencyINR(ws.priceINR)}
                    </span>
                  </div>
                  <CardTitle className="text-base mt-3">{ws.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-[#4B5A70]">
                  <p className="line-clamp-3">{ws.description}</p>
                  <p className="text-xs text-[#69778B]">
                    {ws.durationLabel} • {ws.city}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 10. College Partnerships */}
        <section className="py-16 bg-[#122138] text-white">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#C6E2E6]">
                <Building2 className="h-3.5 w-3.5" />
                <span>Institutional Programmes</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                Partner with VerbalRise to build practical communication readiness on campus.
              </h2>
              <p className="text-sm sm:text-base text-[#D3CAB9] max-w-2xl leading-relaxed">
                Run structured speaking challenges, placement interview labs, peer circles, and optional future campus VR modules — backed by cohort participation insights.
              </p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <Link href="/for-colleges">
                <Button variant="primary" size="lg">
                  Submit College Enquiry
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* 11. Pricing Preview */}
        <section className="py-16 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <Badge variant="coral">Memberships &amp; Plans</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
                Start free, upgrade as your goals grow
              </h2>
              <p className="text-sm text-[#4B5A70]">
                Clear Free, Student Premium (₹199/month), and Professional Premium (₹399/month) plans with verified checkout.
              </p>
            </div>
            <Link href="/pricing">
              <Button variant="outline">
                Compare All Features
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {CANONICAL_PLANS.map((plan) => (
              <Card
                key={plan.id}
                className={
                  plan.highlighted
                    ? "border-[#E46036] ring-1 ring-[#E46036]/20"
                    : undefined
                }
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Badge variant={plan.priceInr > 0 ? "coral" : "neutral"}>
                      {plan.priceInr > 0 ? "Premium" : "Free"}
                    </Badge>
                    <span className="text-xs text-[#69778B]">
                      {plan.priceInr === 0 ? "Always free" : "Monthly"}
                    </span>
                  </div>
                  <CardTitle className="text-lg mt-2">{plan.name}</CardTitle>
                  <p className="font-mono-num text-2xl font-bold text-[#122138] mt-1">
                    {plan.priceInr === 0 ? "Free" : `${formatCurrencyINR(plan.priceInr)}/mo`}
                  </p>
                </CardHeader>
                <CardContent className="text-xs text-[#4B5A70] space-y-3">
                  <p>{plan.summary}</p>
                  <Link href={`/pricing?select=${plan.id}`} className="block pt-1">
                    <Button
                      variant={plan.highlighted ? "primary" : "outline"}
                      size="sm"
                      className="w-full"
                    >
                      {plan.priceInr === 0 ? "Start Free" : "View Plan & Upgrade"}
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 12. FAQ */}
        <section className="py-14 bg-white border-t border-[#E6E0D4]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="text-center space-y-2">
              <Badge variant="neutral">Questions & Transparency</Badge>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
                Frequently asked questions
              </h2>
            </div>
            <FaqAccordion />
          </div>
        </section>

        {/* 13. Closing CTA */}
        <section className="py-16 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-[#E6E0D4] bg-[#F3EFE7] p-8 sm:p-12 text-center space-y-5">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#122138] text-white mx-auto">
              <TrendingUp className="h-5 w-5 text-[#E46036]" />
            </div>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#122138]">
              Ready for your first real rep?
            </h2>
            <p className="text-sm sm:text-base text-[#4B5A70] max-w-xl mx-auto">
              Build your personalised 7, 10, or 30-day communication plan in two minutes, or jump straight into an interactive practice scenario.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link href="/onboarding">
                <Button variant="primary" size="lg">
                  Build My Growth Plan
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/auth?mode=login">
                <Button variant="outline" size="lg">
                  Sign In to Workspace
                  <Sparkles className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
