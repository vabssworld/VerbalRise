"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Clock, Search, Sparkles } from "lucide-react";
import { PracticeSimulator } from "@/components/practice/practice-simulator";
import { VoicePracticeStudio } from "@/components/voice/voice-practice-studio";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { DifficultyLevel, PracticeCategory } from "@/types/verbalrise";

const ALL_CATEGORIES: Array<"All" | PracticeCategory> = [
  "All",
  "Interviews",
  "Public Speaking",
  "Everyday Conversations",
  "Classroom and Group Discussions",
  "Assertiveness",
  "Leadership",
  "Networking",
  "Negotiation and Conflict Resolution",
  "Spontaneous Questions",
];

function PracticeArenaInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeScenarioId = searchParams.get("scenario");
  const { activeWorkspace } = useApp();

  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState<"All" | PracticeCategory>(
    "All"
  );
  const [difficultyFilter, setDifficultyFilter] = React.useState<
    "All" | DifficultyLevel
  >("All");

  const activeScenario = React.useMemo(
    () => PRACTICE_SCENARIOS.find((s) => s.id === activeScenarioId) ?? null,
    [activeScenarioId]
  );

  const filteredScenarios = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return PRACTICE_SCENARIOS.filter((s) => {
      if (categoryFilter !== "All" && s.category !== categoryFilter) return false;
      if (difficultyFilter !== "All" && s.difficulty !== difficultyFilter) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.context.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [search, categoryFilter, difficultyFilter]);

  function openScenario(id: string) {
    router.push(`/app/practice?scenario=${encodeURIComponent(id)}`);
  }

  function closeScenario() {
    router.push("/app/practice");
  }

  if (activeScenario) {
    return (
      <div className="space-y-6">
        <PracticeSimulator
          key={activeScenario.id}
          scenario={activeScenario}
          onExit={closeScenario}
        />
        <VoicePracticeStudio scenario={activeScenario} />
      </div>
    );
  }

  const completedIds = new Set(
    activeWorkspace?.practiceSessions
      .filter((s) => s.status === "completed")
      .map((s) => s.scenarioId) ?? []
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <Badge variant="teal">Interactive Practice Arena</Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138]">
            Practise real conversations before they happen
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Choose a scenario across 9 core communication categories. Partner follow-ups adapt to what you actually say, followed by structured text-signal coaching.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => openScenario("scenario-professor-feasibility")}
        >
          <Sparkles className="h-4 w-4" />
          Try Featured Scenario
        </Button>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-[#69778B] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scenarios (e.g., professor, interview, disagreement)"
              className="pl-9"
              aria-label="Search practice scenarios"
            />
          </div>
          <div className="md:col-span-4">
            <Select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(e.target.value as "All" | PracticeCategory)
              }
            >
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === "All" ? "All 9 Categories" : cat}
                </option>
              ))}
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by difficulty"
              value={difficultyFilter}
              onChange={(e) =>
                setDifficultyFilter(e.target.value as "All" | DifficultyLevel)
              }
            >
              <option value="All">All Difficulties</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Scenario Grid */}
      {filteredScenarios.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-3">
            <p className="text-base font-semibold text-[#122138]">
              No scenarios match your current filters
            </p>
            <p className="text-sm text-[#4B5A70]">
              Try clearing your search or switching back to all categories.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setCategoryFilter("All");
                setDifficultyFilter("All");
              }}
            >
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredScenarios.map((scenario) => {
            const isDone = completedIds.has(scenario.id);
            const isPlanMatch =
              activeWorkspace?.growthPlan?.targetCategories.includes(
                scenario.category
              ) ?? false;

            return (
              <Card key={scenario.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="teal">{scenario.category}</Badge>
                      <Badge variant="neutral">{scenario.difficulty}</Badge>
                      {isPlanMatch ? <Badge variant="coral">In Your Plan</Badge> : null}
                      {isDone ? <Badge variant="success">Practised</Badge> : null}
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono-num text-xs text-[#69778B]">
                      <Clock className="h-3.5 w-3.5" />
                      {scenario.estimatedMinutes}m
                    </span>
                  </div>
                  <CardTitle className="text-lg mt-3">{scenario.title}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-[#4B5A70] leading-relaxed">
                    {scenario.context}
                  </p>
                  <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 text-xs space-y-1.5">
                    <p>
                      <strong className="text-[#122138]">Your role:</strong>{" "}
                      <span className="text-[#4B5A70]">{scenario.userRole}</span>
                    </p>
                    <p>
                      <strong className="text-[#122138]">Other person:</strong>{" "}
                      <span className="text-[#4B5A70]">
                        {scenario.otherPersonName} — {scenario.otherRole}
                      </span>
                    </p>
                    <p>
                      <strong className="text-[#122138]">Objective:</strong>{" "}
                      <span className="text-[#4B5A70]">{scenario.learningObjective}</span>
                    </p>
                  </div>
                  <Button
                    variant="primary"
                    className="w-full"
                    onClick={() => openScenario(scenario.id)}
                  >
                    Start Practice
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function PracticePage() {
  return (
    <React.Suspense
      fallback={
        <div className="py-10 text-sm text-[#4B5A70]">Loading practice arena...</div>
      }
    >
      <PracticeArenaInner />
    </React.Suspense>
  );
}
