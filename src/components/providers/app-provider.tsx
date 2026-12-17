"use client";

import * as React from "react";
import { useToast } from "@/components/ui/toast";
import {
  activateDemoProfile,
  addCommunitySubmission,
  bookWorkshopSession,
  cancelWorkshopBooking,
  completeMissionWithReflection,
  createLocalProfile,
  exportWorkspaceAsJson,
  getActiveWorkspace,
  localDataService,
  resetDemoStore,
  saveCollegeEnquiry,
  saveOnboardingAndGeneratePlan,
  selectMembershipPlan,
  signInToProfile,
  signOutProfile,
  suggestMeetupProposal,
  toggleJoinChallenge,
  toggleJoinPeerGroup,
  toggleMeetupVote,
  togglePostReaction,
  updateProfileAndPreferences,
  upsertPracticeSession,
} from "@/lib/services/data-service";
import { createInitialStore } from "@/lib/storage/schema";
import {
  CollegeEnquiry,
  MeetupCategory,
  OnboardingAnswers,
  PracticeSessionRecord,
  PricingPlan,
  ReactionType,
  RoleStatus,
  UserPreferences,
  VerbalRiseStore,
  WorkspaceUserData,
} from "@/types/verbalrise";

interface AppContextValue {
  hydrated: boolean;
  store: VerbalRiseStore;
  activeWorkspace: WorkspaceUserData | null;
  savedProfiles: WorkspaceUserData[];
  createProfile: (input: {
    name: string;
    ageRange: string;
    roleStatus: RoleStatus;
    city: string;
    fieldOrOccupation?: string;
  }) => void;
  enterDemoMode: () => void;
  signInProfile: (profileId: string) => void;
  signOut: () => void;
  submitOnboarding: (answers: OnboardingAnswers) => void;
  savePracticeSession: (session: PracticeSessionRecord) => void;
  completeMission: (input: {
    missionId: string;
    missionTitle: string;
    skillFocus: WorkspaceUserData["completedMissions"][number]["skillFocus"];
    xpEarned: number;
    reflection: string;
    criteriaChecked: string[];
  }) => { ok: boolean; error?: string };
  toggleGroup: (groupId: string) => void;
  toggleChallenge: (promptId: string) => void;
  submitCommunityPost: (input: {
    promptId: string;
    groupId: string;
    content: string;
  }) => { ok: boolean; error?: string };
  reactToPost: (postId: string, reaction: ReactionType) => void;
  voteMeetup: (meetupId: string) => void;
  proposeMeetup: (input: {
    city: string;
    locality: string;
    category: MeetupCategory;
    title: string;
    description: string;
    preferredDateRange: string;
    threshold: number;
  }) => { ok: boolean; error?: string };
  bookWorkshop: (
    workshopId: string,
    sessionId: string
  ) => { ok: boolean; error?: string };
  cancelBooking: (bookingId: string) => void;
  chooseMembership: (plan: PricingPlan) => void;
  submitCollegeEnquiry: (
    input: Omit<CollegeEnquiry, "id" | "submittedAt" | "status">
  ) => void;
  saveSettings: (updates: {
    name?: string;
    city?: string;
    fieldOrOccupation?: string;
    goals?: OnboardingAnswers["goals"];
    preferences?: Partial<UserPreferences>;
  }) => void;
  resetAllDemoData: () => void;
  exportJson: () => string;
}

const SERVER_SNAPSHOT: VerbalRiseStore = createInitialStore(false);
let cachedStore: VerbalRiseStore | null = null;
const storeListeners = new Set<() => void>();

function notifyStoreListeners() {
  storeListeners.forEach((listener) => listener());
}

function subscribeStore(listener: () => void) {
  storeListeners.add(listener);
  if (typeof window !== "undefined") {
    const onStorage = () => {
      cachedStore = localDataService.loadStore().store;
      notifyStoreListeners();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      storeListeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    storeListeners.delete(listener);
  };
}

function getClientStoreSnapshot(): VerbalRiseStore {
  if (!cachedStore) {
    cachedStore = localDataService.loadStore().store;
  }
  return cachedStore;
}

function getServerStoreSnapshot(): VerbalRiseStore {
  return SERVER_SNAPSHOT;
}

function subscribeHydration() {
  return () => {};
}

const AppContext = React.createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { pushToast } = useToast();
  const hydrated = React.useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false
  );
  const store = React.useSyncExternalStore(
    subscribeStore,
    getClientStoreSnapshot,
    getServerStoreSnapshot
  );

  const commit = React.useCallback(
    (updater: (prev: VerbalRiseStore) => VerbalRiseStore) => {
      const current = getClientStoreSnapshot();
      const next = updater(current);
      cachedStore = next;
      localDataService.saveStore(next);
      notifyStoreListeners();
    },
    []
  );

  const activeWorkspace = React.useMemo(() => getActiveWorkspace(store), [store]);
  const savedProfiles = React.useMemo(
    () => Object.values(store.profiles),
    [store.profiles]
  );

  const createProfile = React.useCallback(
    (input: {
      name: string;
      ageRange: string;
      roleStatus: RoleStatus;
      city: string;
      fieldOrOccupation?: string;
    }) => {
      commit((prev) => createLocalProfile(prev, input));
      pushToast({
        tone: "success",
        title: "Local profile created",
        description: "Stored in your browser. Next, tailor your growth plan.",
      });
    },
    [commit, pushToast]
  );

  const enterDemoMode = React.useCallback(() => {
    commit((prev) => activateDemoProfile(prev));
    pushToast({
      tone: "info",
      title: "Interactive sample profile active",
      description:
        "Exploring sample data for Aarav Verma (Bengaluru). Everything stays local.",
    });
  }, [commit, pushToast]);

  const signInProfile = React.useCallback(
    (profileId: string) => {
      commit((prev) => signInToProfile(prev, profileId));
      pushToast({
        tone: "success",
        title: "Signed in locally",
      });
    },
    [commit, pushToast]
  );

  const signOut = React.useCallback(() => {
    commit((prev) => signOutProfile(prev));
    pushToast({
      tone: "info",
      title: "Signed out of active profile",
      description: "Your saved local profiles remain available on this device.",
    });
  }, [commit, pushToast]);

  const submitOnboarding = React.useCallback(
    (answers: OnboardingAnswers) => {
      commit((prev) => saveOnboardingAndGeneratePlan(prev, answers));
      pushToast({
        tone: "success",
        title: "Personalised growth plan ready",
        description: `${answers.commitmentDuration}-day roadmap generated for your goals.`,
      });
    },
    [commit, pushToast]
  );

  const savePracticeSession = React.useCallback(
    (session: PracticeSessionRecord) => {
      commit((prev) => upsertPracticeSession(prev, session));
    },
    [commit]
  );

  const completeMission = React.useCallback(
    (input: {
      missionId: string;
      missionTitle: string;
      skillFocus: WorkspaceUserData["completedMissions"][number]["skillFocus"];
      xpEarned: number;
      reflection: string;
      criteriaChecked: string[];
    }) => {
      let resultError: string | undefined;
      commit((prev) => {
        const res = completeMissionWithReflection(prev, input);
        resultError = res.error;
        return res.store;
      });
      if (resultError) {
        pushToast({ tone: "error", title: "Could not log mission", description: resultError });
        return { ok: false, error: resultError };
      }
      pushToast({
        tone: "success",
        title: `Mission completed (+${input.xpEarned} XP)`,
        description: "Your reflection has been saved to Personal Insights.",
      });
      return { ok: true };
    },
    [commit, pushToast]
  );

  const toggleGroup = React.useCallback(
    (groupId: string) => {
      commit((prev) => toggleJoinPeerGroup(prev, groupId));
    },
    [commit]
  );

  const toggleChallenge = React.useCallback(
    (promptId: string) => {
      commit((prev) => toggleJoinChallenge(prev, promptId));
    },
    [commit]
  );

  const submitCommunityPost = React.useCallback(
    (input: { promptId: string; groupId: string; content: string }) => {
      let resultError: string | undefined;
      commit((prev) => {
        const res = addCommunitySubmission(prev, input);
        resultError = res.error;
        return res.store;
      });
      if (resultError) {
        pushToast({ tone: "error", title: "Submission too short", description: resultError });
        return { ok: false, error: resultError };
      }
      pushToast({
        tone: "success",
        title: "Practice response shared",
        description: "Posted locally in this sample cohort view.",
      });
      return { ok: true };
    },
    [commit, pushToast]
  );

  const reactToPost = React.useCallback(
    (postId: string, reaction: ReactionType) => {
      commit((prev) => togglePostReaction(prev, postId, reaction));
    },
    [commit]
  );

  const voteMeetup = React.useCallback(
    (meetupId: string) => {
      commit((prev) => toggleMeetupVote(prev, meetupId));
    },
    [commit]
  );

  const proposeMeetup = React.useCallback(
    (input: {
      city: string;
      locality: string;
      category: MeetupCategory;
      title: string;
      description: string;
      preferredDateRange: string;
      threshold: number;
    }) => {
      let resultError: string | undefined;
      commit((prev) => {
        const res = suggestMeetupProposal(prev, input);
        resultError = res.error;
        return res.store;
      });
      if (resultError) {
        pushToast({ tone: "error", title: "Could not add proposal", description: resultError });
        return { ok: false, error: resultError };
      }
      pushToast({
        tone: "success",
        title: "Meetup proposal added",
        description: "Saved locally and automatically counted your interest vote.",
      });
      return { ok: true };
    },
    [commit, pushToast]
  );

  const bookWorkshop = React.useCallback(
    (workshopId: string, sessionId: string) => {
      let resultError: string | undefined;
      commit((prev) => {
        const res = bookWorkshopSession(prev, workshopId, sessionId);
        resultError = res.error;
        return res.store;
      });
      if (resultError) {
        pushToast({ tone: "error", title: "Booking failed", description: resultError });
        return { ok: false, error: resultError };
      }
      pushToast({
        tone: "success",
        title: "Demo booking confirmed",
        description: "Added to My Activities (no payment was processed).",
      });
      return { ok: true };
    },
    [commit, pushToast]
  );

  const cancelBooking = React.useCallback(
    (bookingId: string) => {
      commit((prev) => cancelWorkshopBooking(prev, bookingId));
      pushToast({
        tone: "info",
        title: "Demo booking cancelled",
      });
    },
    [commit, pushToast]
  );

  const chooseMembership = React.useCallback(
    (plan: PricingPlan) => {
      commit((prev) => selectMembershipPlan(prev, plan));
      pushToast({
        tone: "success",
        title: `${plan.name} selected (Demo)`,
        description: "Saved locally as your pilot preference — no payment charged.",
      });
    },
    [commit, pushToast]
  );

  const submitCollegeEnquiry = React.useCallback(
    (input: Omit<CollegeEnquiry, "id" | "submittedAt" | "status">) => {
      commit((prev) => saveCollegeEnquiry(prev, input));
      pushToast({
        tone: "success",
        title: "Institutional enquiry saved locally",
        description:
          "Demonstration submission recorded for partner review.",
      });
    },
    [commit, pushToast]
  );

  const saveSettings = React.useCallback(
    (updates: {
      name?: string;
      city?: string;
      fieldOrOccupation?: string;
      goals?: OnboardingAnswers["goals"];
      preferences?: Partial<UserPreferences>;
    }) => {
      commit((prev) => updateProfileAndPreferences(prev, updates));
      pushToast({
        tone: "success",
        title: "Preferences saved",
        description: "Your profile and plan preferences have been updated locally.",
      });
    },
    [commit, pushToast]
  );

  const resetAllDemoData = React.useCallback(() => {
    const fresh = resetDemoStore();
    cachedStore = fresh;
    notifyStoreListeners();
    pushToast({
      tone: "info",
      title: "Demo data reset",
      description: "Restored clean sample workspace in localStorage.",
    });
  }, [pushToast]);

  const exportJson = React.useCallback(() => exportWorkspaceAsJson(store), [store]);

  return (
    <AppContext.Provider
      value={{
        hydrated,
        store,
        activeWorkspace,
        savedProfiles,
        createProfile,
        enterDemoMode,
        signInProfile,
        signOut,
        submitOnboarding,
        savePracticeSession,
        completeMission,
        toggleGroup,
        toggleChallenge,
        submitCommunityPost,
        reactToPost,
        voteMeetup,
        proposeMeetup,
        bookWorkshop,
        cancelBooking,
        chooseMembership,
        submitCollegeEnquiry,
        saveSettings,
        resetAllDemoData,
        exportJson,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = React.useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
