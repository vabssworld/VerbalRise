import { WORKSHOPS_CATALOG } from "@/data/workshops";
import { INITIAL_MEETUP_PROPOSALS } from "@/data/meetups";
import { generatePersonalizedPlan } from "@/lib/plan/generator";
import { getDayKey } from "@/lib/utils";
import {
  createEmptyUserWorkspace,
  createInitialStore,
  createSampleDemoWorkspace,
  parseStoreSafely,
  SAMPLE_DEMO_PROFILE_ID,
  STORAGE_KEY,
} from "@/lib/storage/schema";
import {
  CollegeEnquiry,
  CommunityPost,
  MeetupCategory,
  MeetupProposal,
  OnboardingAnswers,
  PracticeSessionRecord,
  PricingPlan,
  ReactionType,
  RoleStatus,
  UserPreferences,
  UserProfile,
  VerbalRiseStore,
  WorkspaceUserData,
} from "@/types/verbalrise";

export interface DataService {
  loadStore(): { store: VerbalRiseStore; recoveredFromCorruption: boolean };
  saveStore(store: VerbalRiseStore): VerbalRiseStore;
}

export class LocalStorageDataService implements DataService {
  loadStore() {
    if (typeof window === "undefined") {
      return { store: createInitialStore(false), recoveredFromCorruption: false };
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const result = parseStoreSafely(raw);
      if (!raw || result.recoveredFromCorruption) {
        this.saveStore(result.store);
      }
      return result;
    } catch {
      return { store: createInitialStore(false), recoveredFromCorruption: true };
    }
  }

  saveStore(store: VerbalRiseStore): VerbalRiseStore {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
      } catch {
        // Storage full or unavailable in private browsing; keep in-memory state safe
      }
    }
    return store;
  }
}

export const localDataService = new LocalStorageDataService();

export function getActiveWorkspace(store: VerbalRiseStore): WorkspaceUserData | null {
  if (!store.activeProfileId) return null;
  return store.profiles[store.activeProfileId] ?? null;
}

export function createLocalProfile(
  store: VerbalRiseStore,
  input: {
    name: string;
    ageRange: string;
    roleStatus: RoleStatus;
    city: string;
    fieldOrOccupation?: string;
  }
): VerbalRiseStore {
  const id = `profile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const profile: UserProfile = {
    id,
    name: input.name.trim(),
    ageRange: input.ageRange,
    roleStatus: input.roleStatus,
    city: input.city.trim() || "Bengaluru",
    fieldOrOccupation: input.fieldOrOccupation?.trim() || undefined,
    createdAt: new Date().toISOString(),
    isSampleDemo: false,
  };

  return {
    ...store,
    activeProfileId: id,
    profiles: {
      ...store.profiles,
      [id]: createEmptyUserWorkspace(profile, 15),
    },
  };
}

export function activateDemoProfile(store: VerbalRiseStore): VerbalRiseStore {
  const existing = store.profiles[SAMPLE_DEMO_PROFILE_ID];
  const validSample =
    existing &&
    existing.profile.isSampleDemo &&
    existing.profile.name.startsWith("Aarav Verma")
      ? existing
      : createSampleDemoWorkspace();
  return {
    ...store,
    activeProfileId: SAMPLE_DEMO_PROFILE_ID,
    profiles: {
      ...store.profiles,
      [SAMPLE_DEMO_PROFILE_ID]: validSample,
    },
  };
}

export function signInToProfile(
  store: VerbalRiseStore,
  profileId: string
): VerbalRiseStore {
  if (!store.profiles[profileId]) return store;
  return {
    ...store,
    activeProfileId: profileId,
  };
}

export function signOutProfile(store: VerbalRiseStore): VerbalRiseStore {
  return {
    ...store,
    activeProfileId: null,
  };
}

export function updateActiveWorkspace(
  store: VerbalRiseStore,
  updater: (workspace: WorkspaceUserData) => WorkspaceUserData
): VerbalRiseStore {
  const current = getActiveWorkspace(store);
  if (!current) return store;
  const updated = updater(current);
  return {
    ...store,
    profiles: {
      ...store.profiles,
      [current.profile.id]: updated,
    },
  };
}

export function saveOnboardingAndGeneratePlan(
  store: VerbalRiseStore,
  answers: OnboardingAnswers
): VerbalRiseStore {
  const generatedPlan = generatePersonalizedPlan(answers);
  const existing = getActiveWorkspace(store);

  // Never mutate the pre-seeded Sample Demo workspace into a personal user profile;
  // creating a plan from sample mode spawns a clean personal profile instead.
  if (!existing || existing.profile.isSampleDemo) {
    const id = `profile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const profile: UserProfile = {
      id,
      name: answers.name.trim(),
      ageRange: answers.ageRange,
      roleStatus: answers.roleStatus,
      city: answers.city.trim() || "Bengaluru",
      fieldOrOccupation: answers.fieldOrOccupation?.trim() || undefined,
      createdAt: new Date().toISOString(),
      isSampleDemo: false,
    };
    const workspace = createEmptyUserWorkspace(profile, answers.dailyMinutes);
    return {
      ...store,
      activeProfileId: id,
      profiles: {
        ...store.profiles,
        [id]: {
          ...workspace,
          onboarding: answers,
          growthPlan: generatedPlan,
        },
      },
    };
  }

  return updateActiveWorkspace(store, (ws) => ({
    ...ws,
    profile: {
      ...ws.profile,
      name: answers.name.trim(),
      ageRange: answers.ageRange,
      roleStatus: answers.roleStatus,
      city: answers.city.trim() || ws.profile.city,
      fieldOrOccupation: answers.fieldOrOccupation?.trim() || undefined,
    },
    onboarding: answers,
    growthPlan: generatedPlan,
    preferences: {
      ...ws.preferences,
      dailyMinutesTarget: answers.dailyMinutes,
    },
  }));
}

export function upsertPracticeSession(
  store: VerbalRiseStore,
  session: PracticeSessionRecord
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => {
    const exists = ws.practiceSessions.some((s) => s.id === session.id);
    const nextSessions = exists
      ? ws.practiceSessions.map((s) => (s.id === session.id ? session : s))
      : [session, ...ws.practiceSessions];
    return {
      ...ws,
      practiceSessions: nextSessions,
    };
  });
}

export function completeMissionWithReflection(
  store: VerbalRiseStore,
  input: {
    missionId: string;
    missionTitle: string;
    skillFocus: WorkspaceUserData["completedMissions"][number]["skillFocus"];
    xpEarned: number;
    reflection: string;
    criteriaChecked: string[];
  }
): { store: VerbalRiseStore; error?: string } {
  const cleanReflection = input.reflection.trim();
  const wordCount = cleanReflection.split(/\s+/).filter(Boolean).length;
  if (cleanReflection.length < 20 || wordCount < 4) {
    return {
      store,
      error: "Write a genuine reflection (at least 20 characters and 4 words) on what you tried or noticed.",
    };
  }
  if (input.criteriaChecked.length === 0) {
    return {
      store,
      error: "Confirm at least one completion criterion before logging this mission.",
    };
  }

  const ws = getActiveWorkspace(store);
  if (!ws) {
    return { store, error: "Sign in or start a demo profile first." };
  }

  // Prevent duplicate identical mission log on the same local day
  const today = getDayKey(new Date());
  const alreadyCompletedToday = ws.completedMissions.some(
    (m) => m.missionId === input.missionId && getDayKey(new Date(m.completedAt)) === today
  );
  if (alreadyCompletedToday) {
    return {
      store,
      error: "You already logged this mission today. Try another mission or log again tomorrow.",
    };
  }

  const nextStore = updateActiveWorkspace(store, (curr) => ({
    ...curr,
    completedMissions: [
      {
        id: `mc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        missionId: input.missionId,
        missionTitle: input.missionTitle,
        skillFocus: input.skillFocus,
        xpEarned: input.xpEarned,
        reflection: cleanReflection,
        criteriaChecked: input.criteriaChecked,
        completedAt: new Date().toISOString(),
      },
      ...curr.completedMissions,
    ],
  }));

  return { store: nextStore };
}

export function toggleJoinPeerGroup(
  store: VerbalRiseStore,
  groupId: string
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => {
    const exists = ws.joinedGroupIds.includes(groupId);
    return {
      ...ws,
      joinedGroupIds: exists
        ? ws.joinedGroupIds.filter((id) => id !== groupId)
        : [...ws.joinedGroupIds, groupId],
    };
  });
}

export function toggleJoinChallenge(
  store: VerbalRiseStore,
  promptId: string
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => {
    const exists = ws.joinedChallengeIds.includes(promptId);
    return {
      ...ws,
      joinedChallengeIds: exists
        ? ws.joinedChallengeIds.filter((id) => id !== promptId)
        : [...ws.joinedChallengeIds, promptId],
    };
  });
}

export function addCommunitySubmission(
  store: VerbalRiseStore,
  input: { promptId: string; groupId: string; content: string }
): { store: VerbalRiseStore; error?: string } {
  const content = input.content.trim();
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  if (content.length < 15 || wordCount < 3) {
    return { store, error: "Please write at least 15 characters and 3 words for your practice response." };
  }
  const ws = getActiveWorkspace(store);
  if (!ws) return { store, error: "Please sign in first." };

  const newPost: CommunityPost = {
    id: `post-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    promptId: input.promptId,
    groupId: input.groupId,
    authorName: `${ws.profile.name.replace(" (Sample Profile)", "")} (You)`,
    authorTag: `${ws.profile.roleStatus === "student" ? "Student" : ws.profile.roleStatus === "graduate" ? "Graduate" : "Professional"} • ${ws.profile.city}`,
    isCurrentUser: true,
    isSampleMember: false,
    content,
    createdAt: new Date().toISOString(),
    reactions: { helpful: 0, clearStructure: 0, relatable: 0 },
    userReacted: [],
  };

  return {
    store: updateActiveWorkspace(store, (curr) => ({
      ...curr,
      joinedChallengeIds: curr.joinedChallengeIds.includes(input.promptId)
        ? curr.joinedChallengeIds
        : [...curr.joinedChallengeIds, input.promptId],
      communityPosts: [newPost, ...curr.communityPosts],
    })),
  };
}

export function togglePostReaction(
  store: VerbalRiseStore,
  postId: string,
  reaction: ReactionType
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => ({
    ...ws,
    communityPosts: ws.communityPosts.map((post) => {
      if (post.id !== postId) return post;
      const already = post.userReacted.includes(reaction);
      return {
        ...post,
        reactions: {
          ...post.reactions,
          [reaction]: Math.max(0, post.reactions[reaction] + (already ? -1 : 1)),
        },
        userReacted: already
          ? post.userReacted.filter((r) => r !== reaction)
          : [...post.userReacted, reaction],
      };
    }),
  }));
}

export function toggleMeetupVote(
  store: VerbalRiseStore,
  meetupId: string
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => {
    const exists = ws.votedMeetupIds.includes(meetupId);
    return {
      ...ws,
      votedMeetupIds: exists
        ? ws.votedMeetupIds.filter((id) => id !== meetupId)
        : [...ws.votedMeetupIds, meetupId],
    };
  });
}

export function suggestMeetupProposal(
  store: VerbalRiseStore,
  input: {
    city: string;
    locality: string;
    category: MeetupCategory;
    title: string;
    description: string;
    preferredDateRange: string;
    threshold: number;
  }
): { store: VerbalRiseStore; proposal?: MeetupProposal; error?: string } {
  if (
    input.title.trim().length < 5 ||
    input.locality.trim().length < 2 ||
    input.city.trim().length < 2 ||
    input.description.trim().length < 15
  ) {
    return {
      store,
      error: "Please provide a clear title (5+ chars), city, locality, and description (15+ chars).",
    };
  }
  const ws = getActiveWorkspace(store);
  const normalizedTitle = input.title.trim().toLowerCase();
  const normalizedCity = input.city.trim().toLowerCase();
  const duplicateProposal = getAllMeetupsForWorkspace(ws).some(
    (m) =>
      m.title.trim().toLowerCase() === normalizedTitle &&
      m.city.trim().toLowerCase() === normalizedCity
  );
  if (duplicateProposal) {
    return {
      store,
      error: "A meetup proposal with this title already exists for this city.",
    };
  }
  const proposal: MeetupProposal = {
    id: `meetup-custom-${Date.now().toString(36)}`,
    city: input.city.trim(),
    locality: input.locality.trim(),
    category: input.category,
    title: input.title.trim(),
    description: input.description.trim(),
    preferredDateRange: input.preferredDateRange.trim() || "Upcoming Weekend",
    baseSampleVotes: 0,
    threshold: Math.max(10, Math.min(60, input.threshold)),
    isSampleDemo: false,
    createdByUser: true,
    createdAt: new Date().toISOString(),
  };

  return {
    proposal,
    store: updateActiveWorkspace(store, (ws) => ({
      ...ws,
      customMeetups: [proposal, ...ws.customMeetups],
      votedMeetupIds: ws.votedMeetupIds.includes(proposal.id)
        ? ws.votedMeetupIds
        : [...ws.votedMeetupIds, proposal.id],
    })),
  };
}

export function getAllMeetupsForWorkspace(ws: WorkspaceUserData | null): MeetupProposal[] {
  const custom = ws?.customMeetups ?? [];
  return [...custom, ...INITIAL_MEETUP_PROPOSALS];
}

export function getAvailableSeats(
  ws: WorkspaceUserData | null,
  workshopId: string,
  sessionId: string
): number {
  const workshop = WORKSHOPS_CATALOG.find((w) => w.id === workshopId);
  const session = workshop?.sessions.find((s) => s.id === sessionId);
  if (!session) return 0;
  const userBookedCount =
    ws?.workshopBookings.filter(
      (b) =>
        b.workshopId === workshopId &&
        b.sessionId === sessionId &&
        b.status === "confirmed-demo"
    ).length ?? 0;

  return Math.max(0, session.totalSeats - session.sampleBookedSeats - userBookedCount);
}

export function bookWorkshopSession(
  store: VerbalRiseStore,
  workshopId: string,
  sessionId: string
): { store: VerbalRiseStore; error?: string } {
  const ws = getActiveWorkspace(store);
  if (!ws) return { store, error: "Please sign in or enter demo mode before booking." };

  const workshop = WORKSHOPS_CATALOG.find((w) => w.id === workshopId);
  const session = workshop?.sessions.find((s) => s.id === sessionId);
  if (!workshop || !session) {
    return { store, error: "Selected workshop session was not found." };
  }

  const alreadyBooked = ws.workshopBookings.some(
    (b) =>
      b.workshopId === workshopId &&
      b.sessionId === sessionId &&
      b.status === "confirmed-demo"
  );
  if (alreadyBooked) {
    return { store, error: "You already hold a demo reservation for this session." };
  }

  const remaining = getAvailableSeats(ws, workshopId, sessionId);
  if (remaining <= 0) {
    return {
      store,
      error: "This demo session has reached capacity. Please choose another slot.",
    };
  }

  const booking = {
    id: `booking-${Date.now().toString(36)}`,
    workshopId: workshop.id,
    workshopTitle: workshop.title,
    sessionId: session.id,
    sessionLabel: `${session.dateLabel} • ${session.timeLabel}`,
    format: workshop.format,
    venueOrLink: session.venueOrLink,
    priceINR: workshop.priceINR,
    bookedAt: new Date().toISOString(),
    status: "confirmed-demo" as const,
    simulatedMode: true as const,
  };

  return {
    store: updateActiveWorkspace(store, (curr) => ({
      ...curr,
      workshopBookings: [booking, ...curr.workshopBookings],
    })),
  };
}

export function cancelWorkshopBooking(
  store: VerbalRiseStore,
  bookingId: string
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => ({
    ...ws,
    workshopBookings: ws.workshopBookings.map((b) =>
      b.id === bookingId ? { ...b, status: "cancelled" } : b
    ),
  }));
}

export function selectMembershipPlan(
  store: VerbalRiseStore,
  plan: PricingPlan
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => ({
    ...ws,
    membership: {
      planId: plan.id,
      planName: plan.name,
      priceINR: plan.priceINR,
      durationLabel: plan.durationLabel,
      selectedAt: new Date().toISOString(),
      simulatedDemo: true,
    },
  }));
}

export function saveCollegeEnquiry(
  store: VerbalRiseStore,
  input: Omit<CollegeEnquiry, "id" | "submittedAt" | "status">
): VerbalRiseStore {
  const record: CollegeEnquiry = {
    ...input,
    id: `enq-${Date.now().toString(36)}`,
    submittedAt: new Date().toISOString(),
    status: "saved-locally",
  };
  return {
    ...store,
    collegeEnquiries: [record, ...store.collegeEnquiries],
  };
}

export function updateProfileAndPreferences(
  store: VerbalRiseStore,
  updates: {
    name?: string;
    city?: string;
    fieldOrOccupation?: string;
    goals?: OnboardingAnswers["goals"];
    preferences?: Partial<UserPreferences>;
  }
): VerbalRiseStore {
  return updateActiveWorkspace(store, (ws) => {
    const nextOnboarding =
      ws.onboarding && updates.goals && updates.goals.length > 0
        ? { ...ws.onboarding, goals: updates.goals, city: updates.city ?? ws.onboarding.city }
        : ws.onboarding;

    const nextPlan =
      nextOnboarding &&
      (updates.goals || updates.preferences?.dailyMinutesTarget)
        ? generatePersonalizedPlan({
            ...nextOnboarding,
            dailyMinutes: (updates.preferences?.dailyMinutesTarget ??
              nextOnboarding.dailyMinutes) as OnboardingAnswers["dailyMinutes"],
          })
        : ws.growthPlan;

    return {
      ...ws,
      profile: {
        ...ws.profile,
        name: updates.name?.trim() || ws.profile.name,
        city: updates.city?.trim() || ws.profile.city,
        fieldOrOccupation:
          updates.fieldOrOccupation !== undefined
            ? updates.fieldOrOccupation.trim() || undefined
            : ws.profile.fieldOrOccupation,
      },
      onboarding: nextOnboarding,
      growthPlan: nextPlan,
      preferences: {
        ...ws.preferences,
        ...updates.preferences,
      },
    };
  });
}

export function resetDemoStore(): VerbalRiseStore {
  const fresh = createInitialStore(true);
  localDataService.saveStore(fresh);
  return fresh;
}

export function exportWorkspaceAsJson(store: VerbalRiseStore): string {
  const active = getActiveWorkspace(store);
  const payload = {
    exportedAt: new Date().toISOString(),
    product: "VerbalRise (Local Demo Export)",
    activeWorkspace: active,
    collegeEnquiries: store.collegeEnquiries,
  };
  return JSON.stringify(payload, null, 2);
}
