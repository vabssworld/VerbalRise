import { z } from "zod";
import { INITIAL_SAMPLE_COMMUNITY_POSTS } from "@/data/community";
import { WORKSHOPS_CATALOG } from "@/data/workshops";
import { generatePersonalizedPlan } from "@/lib/plan/generator";
import {
  OnboardingAnswers,
  UserProfile,
  VerbalRiseStore,
  WorkspaceUserData,
} from "@/types/verbalrise";

export const STORAGE_KEY = "verbalrise_state_v1";

const userProfileSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  ageRange: z.string().min(1),
  roleStatus: z.enum(["student", "graduate", "professional"]),
  city: z.string().min(1),
  fieldOrOccupation: z.string().optional(),
  createdAt: z.string(),
  isSampleDemo: z.boolean(),
});

const onboardingSchema = z.object({
  name: z.string().min(1),
  ageRange: z.string().min(1),
  roleStatus: z.enum(["student", "graduate", "professional"]),
  city: z.string().min(1),
  fieldOrOccupation: z.string().optional(),
  goals: z.array(z.any()).min(1),
  struggles: z.array(z.any()).min(1),
  confidenceBaseline: z.number().min(1).max(10),
  practiceFrequency: z.enum(["rarely", "occasionally", "weekly", "almost-daily"]),
  dailyMinutes: z.union([z.literal(10), z.literal(15), z.literal(25), z.literal(40)]),
  learningStyle: z.enum([
    "structured-drills",
    "real-world-challenges",
    "peer-discussion",
    "mixed",
  ]),
  commitmentDuration: z.union([z.literal(7), z.literal(10), z.literal(30)]),
  completedAt: z.string(),
});

const practiceSessionSchema = z.object({
  id: z.string().min(1),
  scenarioId: z.string().min(1),
  scenarioTitle: z.string().min(1),
  category: z.any(),
  difficulty: z.enum(["Beginner", "Intermediate", "Advanced"]),
  skillFocus: z.any(),
  startedAt: z.string(),
  completedAt: z.string().optional(),
  durationMinutes: z.number().nonnegative(),
  turns: z.array(
    z.object({
      id: z.string(),
      speaker: z.enum(["partner", "user"]),
      text: z.string(),
      timestamp: z.string(),
      inputMethod: z.enum(["text", "voice-transcript"]),
    })
  ),
  status: z.enum(["in-progress", "completed"]),
  feedback: z.any().optional(),
});

const missionCompletionSchema = z.object({
  id: z.string().min(1),
  missionId: z.string().min(1),
  missionTitle: z.string().min(1),
  skillFocus: z.any(),
  xpEarned: z.number().nonnegative(),
  reflection: z.string().min(1),
  criteriaChecked: z.array(z.string()),
  completedAt: z.string(),
});

const communityPostSchema = z.object({
  id: z.string().min(1),
  promptId: z.string().min(1),
  groupId: z.string().min(1),
  authorName: z.string().min(1),
  authorTag: z.string(),
  isCurrentUser: z.boolean(),
  isSampleMember: z.boolean(),
  content: z.string().min(1),
  createdAt: z.string(),
  reactions: z.object({
    helpful: z.number().nonnegative(),
    clearStructure: z.number().nonnegative(),
    relatable: z.number().nonnegative(),
  }),
  userReacted: z.array(z.enum(["helpful", "clearStructure", "relatable"])),
});

const meetupProposalSchema = z.object({
  id: z.string().min(1),
  city: z.string().min(1),
  locality: z.string().min(1),
  category: z.any(),
  title: z.string().min(1),
  description: z.string().min(1),
  preferredDateRange: z.string().min(1),
  baseSampleVotes: z.number().nonnegative(),
  threshold: z.number().positive(),
  isSampleDemo: z.boolean(),
  createdByUser: z.boolean().optional(),
  createdAt: z.string(),
});

const workshopBookingSchema = z.object({
  id: z.string().min(1),
  workshopId: z.string().min(1),
  workshopTitle: z.string().min(1),
  sessionId: z.string().min(1),
  sessionLabel: z.string().min(1),
  format: z.string(),
  venueOrLink: z.string(),
  priceINR: z.number().nonnegative(),
  bookedAt: z.string(),
  status: z.enum(["confirmed-demo", "cancelled"]),
  simulatedMode: z.literal(true),
});

const workspaceUserDataSchema = z.object({
  profile: userProfileSchema,
  onboarding: onboardingSchema.nullable(),
  growthPlan: z.any().nullable(),
  practiceSessions: z.array(practiceSessionSchema),
  completedMissions: z.array(missionCompletionSchema),
  joinedGroupIds: z.array(z.string()),
  joinedChallengeIds: z.array(z.string()),
  communityPosts: z.array(communityPostSchema),
  votedMeetupIds: z.array(z.string()),
  customMeetups: z.array(meetupProposalSchema),
  workshopBookings: z.array(workshopBookingSchema),
  membership: z
    .object({
      planId: z.enum(["free", "pass-7", "pass-10", "pass-30"]),
      planName: z.string(),
      priceINR: z.number().nonnegative(),
      durationLabel: z.string(),
      selectedAt: z.string(),
      simulatedDemo: z.literal(true),
    })
    .nullable(),
  preferences: z.object({
    dailyReminderEnabled: z.boolean(),
    weeklyDigestEnabled: z.boolean(),
    communityUpdatesEnabled: z.boolean(),
    shareProgressInSampleGroup: z.boolean(),
    dailyMinutesTarget: z.number().positive(),
  }),
});

export const verbalRiseStoreSchema = z.object({
  version: z.literal(1),
  activeProfileId: z.string().nullable(),
  profiles: z.record(z.string(), workspaceUserDataSchema),
  collegeEnquiries: z.array(
    z.object({
      id: z.string(),
      institutionName: z.string(),
      contactPerson: z.string(),
      workEmail: z.string(),
      studentCount: z.string(),
      city: z.string(),
      programmeInterest: z.string(),
      message: z.string(),
      submittedAt: z.string(),
      status: z.literal("saved-locally"),
    })
  ),
});

export function createEmptyUserWorkspace(
  profile: UserProfile,
  dailyMinutes = 15
): WorkspaceUserData {
  return {
    profile,
    onboarding: null,
    growthPlan: null,
    practiceSessions: [],
    completedMissions: [],
    joinedGroupIds: [],
    joinedChallengeIds: [],
    communityPosts: INITIAL_SAMPLE_COMMUNITY_POSTS.map((p) => ({
      ...p,
      reactions: { ...p.reactions },
      userReacted: [...p.userReacted],
    })),
    votedMeetupIds: [],
    customMeetups: [],
    workshopBookings: [],
    membership: {
      planId: "free",
      planName: "Starter Practice",
      priceINR: 0,
      durationLabel: "Always free in pilot",
      selectedAt: new Date().toISOString(),
      simulatedDemo: true,
    },
    preferences: {
      dailyReminderEnabled: true,
      weeklyDigestEnabled: true,
      communityUpdatesEnabled: true,
      shareProgressInSampleGroup: false,
      dailyMinutesTarget: dailyMinutes,
    },
  };
}

export const SAMPLE_DEMO_PROFILE_ID = "demo-learner-aarav";

export function createSampleDemoWorkspace(): WorkspaceUserData {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const profile: UserProfile = {
    id: SAMPLE_DEMO_PROFILE_ID,
    name: "Aarav Verma (Sample Profile)",
    ageRange: "21–23",
    roleStatus: "student",
    city: "Bengaluru",
    fieldOrOccupation: "B.Tech Computer Science",
    createdAt: yesterday.toISOString(),
    isSampleDemo: true,
  };

  const onboarding: OnboardingAnswers = {
    name: profile.name,
    ageRange: "21–23",
    roleStatus: "student",
    city: "Bengaluru",
    fieldOrOccupation: "B.Tech Computer Science",
    goals: ["interview-prep", "class-meetings", "clear-ideas"],
    struggles: ["unexpected-questions", "organising-thoughts", "speaking-groups"],
    confidenceBaseline: 5,
    practiceFrequency: "occasionally",
    dailyMinutes: 15,
    learningStyle: "mixed",
    commitmentDuration: 10,
    completedAt: yesterday.toISOString(),
  };

  const growthPlan = generatePersonalizedPlan(onboarding);
  const sampleWorkshop = WORKSHOPS_CATALOG[0];
  const sampleSession = sampleWorkshop.sessions[0];

  return {
    ...createEmptyUserWorkspace(profile, 15),
    onboarding,
    growthPlan,
    practiceSessions: [
      {
        id: "sample-session-prof-1",
        scenarioId: "scenario-professor-feasibility",
        scenarioTitle: "Defending your project feasibility to a sceptical professor",
        category: "Classroom and Group Discussions",
        difficulty: "Intermediate",
        skillFocus: "Response Structure",
        startedAt: yesterday.toISOString(),
        completedAt: yesterday.toISOString(),
        durationMinutes: 8,
        status: "completed",
        turns: [
          {
            id: "st-1",
            speaker: "partner",
            text: "The problem statement makes sense, but honestly, ten weeks is tight for three students. What makes you confident this won't stall halfway through data collection?",
            timestamp: yesterday.toISOString(),
            inputMethod: "text",
          },
          {
            id: "st-2",
            speaker: "user",
            text: "That's a fair concern. First, we scoped our pilot to 25 student volunteers in week 1–4 rather than the entire campus, so we can validate reliability early.",
            timestamp: yesterday.toISOString(),
            inputMethod: "text",
          },
        ],
        feedback: {
          mode: "demo-rule-engine",
          providerLabel: "Demo Rule-Based Coach (Sample Evaluation)",
          generatedAt: yesterday.toISOString(),
          strengths: [
            "Sample session: acknowledged the 10-week constraint and named a 25-volunteer pilot boundary.",
          ],
          weaknesses: [
            "Sample session: could specify an explicit contingency metric if sign-ups lag.",
          ],
          dimensions: [
            { key: "clarity", label: "Clarity", score: 78, note: "Concise opening with low clutter." },
            { key: "structure", label: "Structure", score: 74, note: "Used 'First' to signpost scope." },
            { key: "relevance", label: "Relevance", score: 80, note: "Directly answered timeline feasibility." },
            { key: "specificity", label: "Specificity", score: 76, note: "Included concrete numbers (25 volunteers, weeks 1–4)." },
          ],
          improvementPointers: [
            "Pair every timeline commitment with a fallback plan.",
          ],
          strongerExample:
            "First, we capped phase one to 25 volunteers in weeks 1–4; if completion drops below 70%, we pivot to existing departmental survey logs.",
          nextAction: "Try the 'Handling an unexpected interview probe' scenario next.",
          signals: {
            wordCount: 31,
            sentenceCount: 2,
            fillerCount: 0,
            vagueCount: 0,
            hasExample: true,
            hasStructureMarker: true,
            addressesPrompt: true,
            asksClarifyingQuestion: false,
          },
        },
      },
    ],
    completedMissions: [
      {
        id: "sample-mc-1",
        missionId: "mission-ask-one-question",
        missionTitle: "Ask one question in class",
        skillFocus: "Listening and Questioning",
        xpEarned: 40,
        reflection:
          "Sample reflection: Asked Prof. Rao how the indexing example applies to sparse tables—kept it to one sentence and got a helpful clarification.",
        criteriaChecked: [
          "I asked at least one question aloud in a live class, tutorial, or meeting.",
          "I stated the question directly without prefacing it with 'sorry, maybe a silly question'.",
        ],
        completedAt: yesterday.toISOString(),
      },
    ],
    joinedGroupIds: ["group-campus-voices"],
    joinedChallengeIds: ["prompt-weekly-2min"],
    votedMeetupIds: ["meetup-blr-confidence-circle"],
    workshopBookings: [
      {
        id: "sample-booking-1",
        workshopId: sampleWorkshop.id,
        workshopTitle: sampleWorkshop.title,
        sessionId: sampleSession.id,
        sessionLabel: `${sampleSession.dateLabel} • ${sampleSession.timeLabel}`,
        format: sampleWorkshop.format,
        venueOrLink: sampleSession.venueOrLink,
        priceINR: sampleWorkshop.priceINR,
        bookedAt: yesterday.toISOString(),
        status: "confirmed-demo",
        simulatedMode: true,
      },
    ],
  };
}

export function createInitialStore(withDemoActive = false): VerbalRiseStore {
  const sampleWorkspace = createSampleDemoWorkspace();
  return {
    version: 1,
    activeProfileId: withDemoActive ? sampleWorkspace.profile.id : null,
    profiles: {
      [sampleWorkspace.profile.id]: sampleWorkspace,
    },
    collegeEnquiries: [],
  };
}

export function parseStoreSafely(rawJson: string | null): {
  store: VerbalRiseStore;
  recoveredFromCorruption: boolean;
} {
  if (!rawJson) {
    return { store: createInitialStore(false), recoveredFromCorruption: false };
  }
  try {
    const parsed = JSON.parse(rawJson);
    const validated = verbalRiseStoreSchema.safeParse(parsed);
    if (validated.success) {
      return {
        store: validated.data as VerbalRiseStore,
        recoveredFromCorruption: false,
      };
    }
    return { store: createInitialStore(false), recoveredFromCorruption: true };
  } catch {
    return { store: createInitialStore(false), recoveredFromCorruption: true };
  }
}
