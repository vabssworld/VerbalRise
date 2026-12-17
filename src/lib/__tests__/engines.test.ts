import { describe, expect, it } from "vitest";
import { PRACTICE_SCENARIOS } from "@/data/scenarios";
import { WORKSHOPS_CATALOG } from "@/data/workshops";
import { generateDemoCoachingFeedback } from "@/lib/coach/engine";
import { generatePersonalizedPlan } from "@/lib/plan/generator";
import { generateAdaptivePartnerReply } from "@/lib/practice/engine";
import { calculateProgressInsights } from "@/lib/progress/insights";
import {
  activateDemoProfile,
  bookWorkshopSession,
  completeMissionWithReflection,
  createLocalProfile,
  getActiveWorkspace,
  getAvailableSeats,
  saveOnboardingAndGeneratePlan,
  suggestMeetupProposal,
  toggleMeetupVote,
} from "@/lib/services/data-service";
import { createInitialStore, parseStoreSafely } from "@/lib/storage/schema";
import { OnboardingAnswers, PracticeTurn } from "@/types/verbalrise";

describe("Personalised Growth Plan Generator", () => {
  const baseAnswers: OnboardingAnswers = {
    name: "Ananya",
    ageRange: "21–23",
    roleStatus: "student",
    city: "Bengaluru",
    goals: ["interview-prep", "clear-ideas"],
    struggles: ["unexpected-questions", "organising-thoughts"],
    confidenceBaseline: 4,
    practiceFrequency: "occasionally",
    dailyMinutes: 15,
    learningStyle: "structured-drills",
    commitmentDuration: 7,
    completedAt: "2026-12-16T09:00:00.000Z",
  };

  it("generates distinct plans for different onboarding goals and durations", () => {
    const interview7 = generatePersonalizedPlan(baseAnswers);
    const leadership30 = generatePersonalizedPlan({
      ...baseAnswers,
      goals: ["leadership", "assertiveness", "difficult-conversations"],
      struggles: ["expressing-disagreement", "handling-pressure"],
      confidenceBaseline: 8,
      dailyMinutes: 25,
      learningStyle: "real-world-challenges",
      commitmentDuration: 30,
    });

    expect(interview7.days).toHaveLength(7);
    expect(leadership30.days).toHaveLength(30);
    expect(interview7.targetCategories).not.toEqual(leadership30.targetCategories);
    expect(interview7.days[0].recommendedScenarioId).not.toEqual(
      leadership30.days[0].recommendedScenarioId
    );
    expect(interview7.headline).not.toEqual(leadership30.headline);
  });
});

describe("Adaptive Practice Simulator & Deterministic Coaching", () => {
  const profScenario = PRACTICE_SCENARIOS.find(
    (s) => s.id === "scenario-professor-feasibility"
  )!;

  it("adapts follow-up response based on user message specificity vs brevity", () => {
    const openingTurn: PracticeTurn = {
      id: "t1",
      speaker: "partner",
      text: profScenario.openingLine,
      timestamp: "2026-12-16T09:00:00.000Z",
      inputMethod: "text",
    };

    const briefReply = generateAdaptivePartnerReply(
      profScenario,
      [openingTurn],
      "It will work fine.",
      0
    );
    expect(briefReply.nextStageIndex).toBe(0);
    expect(briefReply.partnerReply.toLowerCase()).toContain("short");

    const concreteReply = generateAdaptivePartnerReply(
      profScenario,
      [openingTurn],
      "Because ten weeks is tight, we scoped phase one to 25 student volunteers in weeks 1 to 4 and defined a 70% completion pilot milestone.",
      0
    );
    expect(concreteReply.nextStageIndex).toBe(1);
    expect(concreteReply.partnerReply).toContain(profScenario.stages[1].partnerMessage);
  });

  it("scores concrete structured responses higher than vague filler-heavy answers", () => {
    const vagueTurns: PracticeTurn[] = [
      {
        id: "1",
        speaker: "user",
        text: "Umm basically maybe things will somehow work out like good enough.",
        timestamp: "2026-12-16T09:00:00.000Z",
        inputMethod: "text",
      },
    ];
    const strongTurns: PracticeTurn[] = [
      {
        id: "2",
        speaker: "user",
        text: "First, we narrowed our capstone scope to one department pilot. Specifically, in weeks 1 to 4 we will test our prototype with 25 students and measure risk weekly. What metric would you like us to bring to Friday's review?",
        timestamp: "2026-12-16T09:00:00.000Z",
        inputMethod: "text",
      },
    ];

    const vagueFeedback = generateDemoCoachingFeedback(profScenario, vagueTurns);
    const strongFeedback = generateDemoCoachingFeedback(profScenario, strongTurns);

    expect(strongFeedback.mode).toBe("demo-rule-engine");
    const avg = (fb: typeof strongFeedback) =>
      fb.dimensions.reduce((sum, d) => sum + d.score, 0) / fb.dimensions.length;

    expect(avg(strongFeedback)).toBeGreaterThan(avg(vagueFeedback) + 15);
    expect(strongFeedback.signals.hasExample).toBe(true);
    expect(strongFeedback.signals.hasStructureMarker).toBe(true);
    expect(vagueFeedback.signals.fillerCount).toBeGreaterThan(0);
  });
});

describe("Storage Recovery, Voting, Capacity & Mission Rules", () => {
  it("recovers safely from corrupted JSON storage", () => {
    const res = parseStoreSafely("{corrupt-json!!!");
    expect(res.recoveredFromCorruption).toBe(true);
    expect(res.store.version).toBe(1);
  });

  it("prevents duplicate meetup votes and toggles cleanly", () => {
    let store = createLocalProfile(createInitialStore(false), {
      name: "Meera",
      ageRange: "18–20",
      roleStatus: "student",
      city: "Bengaluru",
    });

    store = toggleMeetupVote(store, "meetup-blr-confidence-circle");
    expect(getActiveWorkspace(store)?.votedMeetupIds).toEqual([
      "meetup-blr-confidence-circle",
    ]);

    store = toggleMeetupVote(store, "meetup-blr-confidence-circle");
    expect(getActiveWorkspace(store)?.votedMeetupIds).toEqual([]);
  });

  it("enforces workshop capacity and blocks duplicate bookings", () => {
    let store = createLocalProfile(createInitialStore(false), {
      name: "Rohan",
      ageRange: "21–23",
      roleStatus: "graduate",
      city: "Bengaluru",
    });

    const fullWorkshop = WORKSHOPS_CATALOG.find((w) => w.id === "ws-think-on-feet")!;
    const fullSession = fullWorkshop.sessions[1]; // 18/18 sample seats booked
    expect(getAvailableSeats(getActiveWorkspace(store), fullWorkshop.id, fullSession.id)).toBe(0);

    const blocked = bookWorkshopSession(store, fullWorkshop.id, fullSession.id);
    expect(blocked.error).toBeDefined();

    const openSession = fullWorkshop.sessions[0];
    const booked = bookWorkshopSession(store, fullWorkshop.id, openSession.id);
    expect(booked.error).toBeUndefined();
    store = booked.store;

    const duplicate = bookWorkshopSession(store, fullWorkshop.id, openSession.id);
    expect(duplicate.error).toBeDefined();
  });

  it("requires meaningful reflection before completing missions and updates insights", () => {
    let store = createLocalProfile(createInitialStore(false), {
      name: "Kavya",
      ageRange: "21–23",
      roleStatus: "student",
      city: "Pune",
    });

    const tooShort = completeMissionWithReflection(store, {
      missionId: "mission-ask-one-question",
      missionTitle: "Ask one question in class",
      skillFocus: "Listening and Questioning",
      xpEarned: 40,
      reflection: "Done",
      criteriaChecked: ["Criterion 1"],
    });
    expect(tooShort.error).toBeDefined();

    const valid = completeMissionWithReflection(store, {
      missionId: "mission-ask-one-question",
      missionTitle: "Ask one question in class",
      skillFocus: "Listening and Questioning",
      xpEarned: 40,
      reflection:
        "Asked my database professor about B-tree splitting during lecture without apologising.",
      criteriaChecked: ["Criterion 1"],
    });
    expect(valid.error).toBeUndefined();
    store = valid.store;

    const insights = calculateProgressInsights(getActiveWorkspace(store)!);
    expect(insights.completedMissionCount).toBe(1);
    expect(insights.totalXp).toBe(40);
    expect(insights.recentReflections).toHaveLength(1);
  });

  it("creates a clean personal profile when completing onboarding from sample demo mode", () => {
    let store = activateDemoProfile(createInitialStore(false));
    expect(getActiveWorkspace(store)?.profile.isSampleDemo).toBe(true);
    expect(getActiveWorkspace(store)?.practiceSessions.length).toBeGreaterThan(0);

    store = saveOnboardingAndGeneratePlan(store, {
      name: "Kavya Sharma",
      ageRange: "21–23",
      roleStatus: "student",
      city: "Bengaluru",
      fieldOrOccupation: "B.Tech CSE",
      goals: ["public-speaking", "interview-prep"],
      struggles: ["unexpected-questions"],
      confidenceBaseline: 5,
      practiceFrequency: "occasionally",
      dailyMinutes: 15,
      learningStyle: "mixed",
      commitmentDuration: 7,
      completedAt: "2026-12-16T10:00:00.000Z",
    });

    const active = getActiveWorkspace(store)!;
    expect(active.profile.isSampleDemo).toBe(false);
    expect(active.profile.name).toBe("Kavya Sharma");
    expect(active.practiceSessions).toHaveLength(0);
    expect(active.completedMissions).toHaveLength(0);
    expect(active.growthPlan?.durationDays).toBe(7);
  });

  it("redirects off-topic simulator replies and avoids penalizing polite 'would like' phrasing", () => {
    const profScenario = PRACTICE_SCENARIOS.find(
      (s) => s.id === "scenario-professor-feasibility"
    )!;
    const openingTurn: PracticeTurn = {
      id: "open-1",
      speaker: "partner",
      text: profScenario.openingLine,
      timestamp: "2026-12-16T10:00:00.000Z",
      inputMethod: "text",
    };

    const offTopic = generateAdaptivePartnerReply(
      profScenario,
      [openingTurn],
      "I really enjoy eating masala dosa and drinking filter coffee every sunday morning.",
      0
    );
    expect(offTopic.nextStageIndex).toBe(0);
    expect(offTopic.detectedObservation.toLowerCase()).toContain("off-topic");

    const politeFeedback = generateDemoCoachingFeedback(profScenario, [
      {
        id: "u-polite",
        speaker: "user",
        text: "That is a good question. I would like to narrow phase one scope to 25 student volunteers in weeks 1 to 4.",
        timestamp: "2026-12-16T10:01:00.000Z",
        inputMethod: "text",
      },
    ]);
    expect(politeFeedback.signals.fillerCount).toBe(0);
    expect(politeFeedback.signals.vagueCount).toBe(0);
  });

  it("rejects repeated-character reflections and duplicate meetup proposals", () => {
    let store = createLocalProfile(createInitialStore(false), {
      name: "Dev",
      ageRange: "21–23",
      roleStatus: "student",
      city: "Bengaluru",
    });

    const badMission = completeMissionWithReflection(store, {
      missionId: "mission-ask-one-question",
      missionTitle: "Ask one question in class",
      skillFocus: "Listening and Questioning",
      xpEarned: 40,
      reflection: "aaaaaaaaaaaaaaaaaaaaaaaaa",
      criteriaChecked: ["Criterion 1"],
    });
    expect(badMission.error).toBeDefined();

    const firstMeetup = suggestMeetupProposal(store, {
      city: "Bengaluru",
      locality: "Jayanagar",
      category: "Confidence meetups",
      title: "Jayanagar Morning Circle",
      description: "Weekly 60-minute small-group speaking circle and Q&A practice.",
      preferredDateRange: "Jan 18–19",
      threshold: 25,
    });
    expect(firstMeetup.error).toBeUndefined();
    store = firstMeetup.store;

    const dupMeetup = suggestMeetupProposal(store, {
      city: "Bengaluru",
      locality: "Jayanagar",
      category: "Confidence meetups",
      title: "Jayanagar Morning Circle",
      description: "Duplicate meetup entry test with full length description.",
      preferredDateRange: "Jan 18–19",
      threshold: 25,
    });
    expect(dupMeetup.error).toBeDefined();
  });
});
