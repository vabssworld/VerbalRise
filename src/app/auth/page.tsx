"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Info, ShieldCheck, Sparkles, UserPlus, Users } from "lucide-react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { AGE_RANGES, POPULAR_CITIES, ROLE_STATUS_OPTIONS } from "@/data/onboarding";
import { RoleStatus } from "@/types/verbalrise";

export default function AuthPage() {
  const router = useRouter();
  const {
    hydrated,
    activeWorkspace,
    savedProfiles,
    createProfile,
    enterDemoMode,
    signInProfile,
    signOut,
  } = useApp();

  const [name, setName] = React.useState("");
  const [ageRange, setAgeRange] = React.useState<string>(AGE_RANGES[1]);
  const [roleStatus, setRoleStatus] = React.useState<RoleStatus>("student");
  const [city, setCity] = React.useState<string>(POPULAR_CITIES[0]);
  const [field, setField] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  function handleCreateProfile(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (city.trim().length < 2) {
      setError("Please enter your city.");
      return;
    }
    setError(null);
    createProfile({
      name,
      ageRange,
      roleStatus,
      city,
      fieldOrOccupation: field,
    });
    router.push("/onboarding");
  }

  function handleTryDemo() {
    enterDemoMode();
    router.push("/app/dashboard");
  }

  function handleSignIn(profileId: string) {
    signInProfile(profileId);
    const chosen = savedProfiles.find((p) => p.profile.id === profileId);
    if (chosen?.onboarding) {
      router.push("/app/dashboard");
    } else {
      router.push("/onboarding");
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
        <div className="max-w-2xl space-y-3">
          <Badge variant="teal">Local Demo Entry</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#122138]">
            Create a profile, sign in, or explore the interactive demo
          </h1>
          <p className="text-sm sm:text-base text-[#4B5A70]">
            This prototype uses local browser authentication without external servers or stored passwords. Everything stays privately on this device.
          </p>
        </div>

        <div className="rounded-2xl border border-[#C6E2E6] bg-[#EAF4F5] p-4 flex items-start gap-3 text-sm text-[#145460]">
          <ShieldCheck className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Local-only storage guarantee</p>
            <p className="text-xs sm:text-sm mt-0.5">
              Demo profiles are saved only in your browser&apos;s localStorage. VerbalRise never asks for or stores real passwords in demo mode.
            </p>
          </div>
        </div>

        {hydrated && activeWorkspace ? (
          <Card className="border-[#1C6E7D] bg-white">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#267355]" />
                  <p className="text-sm font-semibold text-[#122138]">
                    Currently active: {activeWorkspace.profile.name}
                  </p>
                  {activeWorkspace.profile.isSampleDemo ? (
                    <Badge variant="warning">Sample Demo Profile</Badge>
                  ) : null}
                </div>
                <p className="text-xs text-[#4B5A70]">
                  {activeWorkspace.profile.city} •{" "}
                  {activeWorkspace.onboarding
                    ? `${activeWorkspace.onboarding.commitmentDuration}-day plan active`
                    : "Onboarding not finished yet"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={activeWorkspace.onboarding ? "/app/dashboard" : "/onboarding"}>
                  <Button variant="primary" size="sm">
                    {activeWorkspace.onboarding ? "Go to Dashboard" : "Finish Onboarding"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
                <Button variant="outline" size="sm" onClick={signOut}>
                  Sign Out
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : null}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Profile */}
          <Card className="lg:col-span-6">
            <CardHeader>
              <div className="flex items-center gap-2 text-[#E46036]">
                <UserPlus className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase tracking-wider">
                  New Learner
                </span>
              </div>
              <CardTitle className="mt-1">Create a local profile</CardTitle>
              <CardDescription>
                Start from scratch and generate your own personalised growth plan.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateProfile} className="space-y-4">
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#122138] mb-1.5">
                    Your Name *
                  </label>
                  <Input
                    id="auth-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Priya Nair"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-age" className="block text-xs font-semibold text-[#122138] mb-1.5">
                      Age Range
                    </label>
                    <Select
                      id="auth-age"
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
                  <div>
                    <label htmlFor="auth-role" className="block text-xs font-semibold text-[#122138] mb-1.5">
                      Current Stage
                    </label>
                    <Select
                      id="auth-role"
                      value={roleStatus}
                      onChange={(e) => setRoleStatus(e.target.value as RoleStatus)}
                    >
                      {ROLE_STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auth-city" className="block text-xs font-semibold text-[#122138] mb-1.5">
                      City *
                    </label>
                    <Input
                      id="auth-city"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-field" className="block text-xs font-semibold text-[#122138] mb-1.5">
                      Field of Study / Role (optional)
                    </label>
                    <Input
                      id="auth-field"
                      value={field}
                      onChange={(e) => setField(e.target.value)}
                      placeholder="e.g., B.Com, Software Intern"
                    />
                  </div>
                </div>

                {error ? (
                  <p role="alert" className="text-xs font-medium text-[#C23B3B]">
                    {error}
                  </p>
                ) : null}

                <Button type="submit" variant="primary" className="w-full">
                  Create Profile & Personalise Plan
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Right Column: Instant Demo + Saved Profiles Sign In */}
          <div className="lg:col-span-6 space-y-6">
            <Card className="border-[#E46036]/40 bg-[#FDF0EB]/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#B8431D]">
                    <Sparkles className="h-4 w-4" />
                    Fastest Evaluation Path
                  </span>
                  <Badge variant="warning">Sample Data</Badge>
                </div>
                <CardTitle className="mt-1">Try Interactive Demo</CardTitle>
                <CardDescription>
                  Explore a pre-seeded sample profile (Aarav Verma, Bengaluru) with a 10-day plan, 1 sample practice breakdown, 1 logged mission, and a demo workshop reservation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="rounded-xl bg-white border border-[#F6D3C6] p-3 text-xs text-[#4B5A70] flex items-start gap-2">
                  <Info className="h-4 w-4 shrink-0 text-[#B8431D] mt-0.5" />
                  <span>
                    All seeded records inside this profile are clearly tagged as sample demonstration data.
                  </span>
                </div>
                <Button variant="secondary" className="w-full" onClick={handleTryDemo}>
                  Launch Interactive Sample Workspace
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2 text-[#1C6E7D]">
                  <Users className="h-4 w-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Saved on This Browser
                  </span>
                </div>
                <CardTitle className="mt-1">Sign in to an existing local profile</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {!hydrated ? (
                  <p className="text-sm text-[#4B5A70]">Loading local profiles...</p>
                ) : savedProfiles.length === 0 ? (
                  <p className="text-sm text-[#4B5A70]">
                    No profiles saved yet. Create one on the left or try the interactive demo.
                  </p>
                ) : (
                  savedProfiles.map((ws) => (
                    <div
                      key={ws.profile.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3.5"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#122138]">
                            {ws.profile.name}
                          </p>
                          {ws.profile.isSampleDemo ? (
                            <Badge variant="warning">Sample</Badge>
                          ) : (
                            <Badge variant="teal">Your Profile</Badge>
                          )}
                        </div>
                        <p className="text-xs text-[#4B5A70] mt-0.5">
                          {ws.profile.city} • {ws.practiceSessions.length} practices •{" "}
                          {ws.completedMissions.length} missions
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSignIn(ws.profile.id)}
                      >
                        Sign In
                      </Button>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
