"use client";

import * as React from "react";
import { useToast } from "@/components/ui/toast";
import type { AuthenticatedSession } from "@/lib/auth/session";
import {
  CollegeEnquiry,
  CommunityPost,
  GrowthPlan,
  MeetupProposal,
  MissionCompletionRecord,
  OnboardingAnswers,
  PracticeSessionRecord,
  PricingPlan,
  ReactionType,
  SkillDimension,
  UserPreferences,
  WorkshopBooking,
  WorkspaceUserData,
} from "@/types/verbalrise";

export interface VoiceAnalysisSummary {
  id: string;
  scenarioId: string;
  attemptNumber: number;
  durationSeconds: number;
  overallScore: number;
  parameterScores: Record<string, number>;
  acousticTelemetry: {
    durationSeconds: number;
    wordCount: number;
    wordsPerMinute: number;
    fillerCount: number;
    fillerWordsFound: string[];
    pauseCount: number;
    avgPauseMs: number;
    longestPauseMs: number;
    rmsMeanDb: number | null;
    rmsStdDevDb: number | null;
    pitchMeanHz: number | null;
    pitchRangeHz: number | null;
    voicedFrameRatio: number | null;
    measurementSource: "web-audio+transcript" | "transcript-only";
  };
  strengths: string[];
  improvements: string[];
  recommendations: string[];
  suggestedExercises: string[];
  analysisTier: "basic" | "advanced";
  providerMode: string;
  hasStoredAudio: boolean;
  createdAt: string;
}

export interface UserNotificationRecord {
  id: string;
  category: string;
  title: string;
  body: string;
  linkHref: string | null;
  readAt: string | null;
  createdAt: string;
}

interface AppContextValue {
  hydrated: boolean;
  loading: boolean;
  databaseConfigured: boolean;
  session: AuthenticatedSession | null;
  activeWorkspace: WorkspaceUserData | null;
  voiceAnalyses: VoiceAnalysisSummary[];
  notifications: UserNotificationRecord[];
  unreadNotifications: number;
  refreshWorkspace: () => Promise<void>;
  signOut: (allSessions?: boolean) => Promise<void>;
  submitOnboarding: (answers: OnboardingAnswers) => Promise<boolean>;
  savePracticeSession: (session: PracticeSessionRecord) => Promise<boolean>;
  completeMission: (input: {
    missionId: string;
    missionTitle: string;
    skillFocus: SkillDimension;
    xpEarned: number;
    reflection: string;
    criteriaChecked: string[];
  }) => Promise<{ ok: boolean; error?: string }>;
  markNotificationsRead: () => Promise<void>;
  submitCollegeEnquiry: (input: {
    institutionName: string;
    contactPerson: string;
    workEmail: string;
    studentCount: string;
    city: string;
    programmeInterest: string;
    message: string;
  }) => Promise<{ ok: boolean; error?: string; enquiry?: CollegeEnquiry }>;
  toggleGroup: (groupId: string) => Promise<void>;
  toggleChallenge: (promptId: string) => Promise<void>;
  submitCommunityPost: (input: {
    promptId: string;
    groupId: string;
    content: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  reactToPost: (postId: string, reaction: ReactionType) => Promise<void>;
  voteMeetup: (meetupId: string) => Promise<void>;
  proposeMeetup: (input: {
    city: string;
    locality: string;
    category: string;
    title: string;
    description: string;
    preferredDateRange: string;
    threshold: number;
  }) => Promise<{ ok: boolean; error?: string }>;
  chooseMembership: (plan: PricingPlan) => Promise<void>;
}

const AppContext = React.createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const { pushToast } = useToast();
  const [hydrated, setHydrated] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [databaseConfigured, setDatabaseConfigured] = React.useState(true);
  const [session, setSession] = React.useState<AuthenticatedSession | null>(null);
  const [unreadNotifications, setUnreadNotifications] = React.useState(0);
  const [notifications, setNotifications] = React.useState<UserNotificationRecord[]>([]);
  const [voiceAnalyses, setVoiceAnalyses] = React.useState<VoiceAnalysisSummary[]>([]);
  const [activeWorkspace, setActiveWorkspace] =
    React.useState<WorkspaceUserData | null>(null);

  const loadAll = React.useCallback(async () => {
    try {
      const sessRes = await fetch("/api/auth/session", { cache: "no-store" });
      const sessJson = (await sessRes.json()) as {
        authenticated: boolean;
        databaseConfigured: boolean;
        session: AuthenticatedSession | null;
        unreadNotifications: number;
      };
      setDatabaseConfigured(Boolean(sessJson.databaseConfigured));
      setUnreadNotifications(sessJson.unreadNotifications ?? 0);

      if (!sessJson.authenticated || !sessJson.session) {
        setSession(null);
        setActiveWorkspace(null);
        setNotifications([]);
        setVoiceAnalyses([]);
        return;
      }

      setSession(sessJson.session);

      const [wsRes, commRes, evtRes, meetupRes] = await Promise.all([
        fetch("/api/workspace", { cache: "no-store" }),
        fetch("/api/community", { cache: "no-store" }),
        fetch("/api/events", { cache: "no-store" }),
        fetch("/api/meetups", { cache: "no-store" }),
      ]);

      const wsJson = wsRes.ok ? await wsRes.json() : null;
      const commJson = commRes.ok ? await commRes.json() : { joinedGroupIds: [], posts: [] };
      const evtJson = evtRes.ok ? await evtRes.json() : { myBookings: [] };
      const meetupJson = meetupRes.ok ? await meetupRes.json() : { proposals: [] };

      const s = sessJson.session;
      setNotifications(wsJson?.notifications ?? []);
      setVoiceAnalyses(wsJson?.voiceAnalyses ?? []);

      const mappedSessions: PracticeSessionRecord[] = (
        wsJson?.practiceSessions ?? []
      ).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        scenarioId: String(row.scenarioId),
        scenarioTitle: String(row.scenarioTitle),
        category: row.category as PracticeSessionRecord["category"],
        difficulty: row.difficulty as PracticeSessionRecord["difficulty"],
        skillFocus:
          (row.feedback as { skillFocus?: SkillDimension } | null)?.skillFocus ??
          "Clarity",
        startedAt: String(row.startedAt),
        completedAt: row.completedAt ? String(row.completedAt) : undefined,
        durationMinutes: Number(row.durationMinutes ?? 4),
        turns: (row.turns as PracticeSessionRecord["turns"]) ?? [],
        status: row.status as "in-progress" | "completed",
        feedback: (row.feedback as PracticeSessionRecord["feedback"]) ?? undefined,
      }));

      const mappedMissions: MissionCompletionRecord[] = (
        wsJson?.completedMissions ?? []
      ).map((row: Record<string, unknown>) => ({
        id: String(row.id),
        missionId: String(row.missionId),
        missionTitle: String(row.missionTitle),
        skillFocus: row.skillFocus as SkillDimension,
        xpEarned: Number(row.xpEarned),
        reflection: String(row.reflection),
        criteriaChecked: (row.criteriaChecked as string[]) ?? [],
        completedAt: String(row.completedAt),
      }));

      const mappedPosts: CommunityPost[] = (commJson?.posts ?? []).map(
        (p: Record<string, unknown>) => ({
          id: String(p.id),
          promptId: String(p.promptId),
          groupId: String(p.groupId),
          authorName: String(p.authorDisplayName),
          authorTag: String(p.authorCity),
          isCurrentUser: Boolean(p.isCurrentUser),
          isSampleMember: false,
          content: String(p.content),
          createdAt: String(p.createdAt),
          reactions: {
            helpful: Number((p.reactions as Record<string, number>)?.helpful ?? 0),
            clearStructure: Number((p.reactions as Record<string, number>)?.clear ?? 0),
            relatable: Number((p.reactions as Record<string, number>)?.inspiring ?? 0),
          },
          userReacted: ((p.userReacted as string[]) ?? []).map((r) =>
            r === "clear" ? "clearStructure" : r === "inspiring" ? "relatable" : "helpful"
          ),
        })
      );

      const mappedBookings: WorkshopBooking[] = (evtJson?.myBookings ?? [])
        .filter((b: Record<string, unknown>) => b.status !== "cancelled")
        .map((b: Record<string, unknown>) => {
          const evt = b.event as Record<string, unknown>;
          return {
            id: String(b.bookingId),
            workshopId: String(evt.id),
            workshopTitle: String(evt.title),
            sessionId: String(evt.id),
            sessionLabel: `${evt.dateLabel} · ${evt.timeLabel}`,
            format: String(evt.format),
            venueOrLink: String(evt.venueAddress),
            priceINR: Number(evt.priceInr ?? 0),
            bookedAt: String(b.bookedAt),
            status: "confirmed-demo",
            simulatedMode: true,
          };
        });

      const votedMeetupIds: string[] = (meetupJson?.proposals ?? [])
        .filter((m: Record<string, unknown>) => Boolean(m.hasVoted))
        .map((m: Record<string, unknown>) => String(m.id));

      const prefs: UserPreferences = {
        dailyReminderEnabled: true,
        weeklyDigestEnabled: true,
        communityUpdatesEnabled: true,
        shareProgressInSampleGroup: true,
        dailyMinutesTarget: Number(
          (wsJson?.onboarding as OnboardingAnswers | null)?.dailyMinutes ?? 15
        ),
      };

      const workspace: WorkspaceUserData = {
        profile: {
          id: s.userId,
          name: s.fullName,
          ageRange: s.ageRange,
          roleStatus: s.roleStatus,
          city: s.city,
          fieldOrOccupation: s.fieldOrOccupation ?? undefined,
          createdAt: new Date().toISOString(),
          isSampleDemo: false,
        },
        onboarding: (wsJson?.onboarding as OnboardingAnswers | null) ?? null,
        growthPlan: (wsJson?.growthPlan as GrowthPlan | null) ?? null,
        practiceSessions: mappedSessions,
        completedMissions: mappedMissions,
        joinedGroupIds: (commJson?.joinedGroupIds as string[]) ?? [],
        joinedChallengeIds: [],
        communityPosts: mappedPosts,
        votedMeetupIds,
        customMeetups: (meetupJson?.proposals ?? []).map((m: Record<string, unknown>) => ({
          id: String(m.id),
          city: String(m.city),
          locality: String(m.locality),
          category: m.category as MeetupProposal["category"],
          title: String(m.title),
          description: String(m.description),
          preferredDateRange: String(m.preferredDateRange),
          baseSampleVotes: Number(m.voteCount ?? 0),
          threshold: Number(m.threshold ?? 25),
          isSampleDemo: false,
          createdAt: String(m.createdAt),
        })),
        workshopBookings: mappedBookings,
        membership: {
          planId: "free",
          planName: s.planName,
          priceINR: s.planId === "student-premium" ? 199 : s.planId === "professional-premium" ? 399 : 0,
          durationLabel: "Monthly",
          selectedAt: new Date().toISOString(),
          simulatedDemo: true,
        },
        preferences: prefs,
      };

      setActiveWorkspace(workspace);
    } catch {
      // Keep UI safe
    } finally {
      setHydrated(true);
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const id = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(id);
  }, [loadAll]);

  const signOut = React.useCallback(
    async (allSessions = false) => {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allSessions }),
      });
      setSession(null);
      setActiveWorkspace(null);
      setNotifications([]);
      setVoiceAnalyses([]);
      setUnreadNotifications(0);
      pushToast({
        tone: "info",
        title: allSessions ? "Signed out of all devices" : "Signed out",
      });
    },
    [pushToast]
  );

  const submitOnboarding = React.useCallback(
    async (answers: OnboardingAnswers): Promise<boolean> => {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save-onboarding", answers }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: "Could not save growth plan",
          description: json.error,
        });
        return false;
      }
      await loadAll();
      pushToast({
        tone: "success",
        title: "Personalised growth roadmap saved",
      });
      return true;
    },
    [loadAll, pushToast]
  );

  const savePracticeSession = React.useCallback(
    async (sessionRecord: PracticeSessionRecord): Promise<boolean> => {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save-practice", sessionRecord }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({
          tone: "error",
          title: res.status === 402 ? "Daily plan limit reached" : "Save error",
          description: json.error,
        });
        return false;
      }
      await loadAll();
      return true;
    },
    [loadAll, pushToast]
  );

  const completeMission = React.useCallback(
    async (input: {
      missionId: string;
      missionTitle: string;
      skillFocus: SkillDimension;
      xpEarned: number;
      reflection: string;
      criteriaChecked: string[];
    }): Promise<{ ok: boolean; error?: string }> => {
      const res = await fetch("/api/workspace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "complete-mission", ...input }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || "Could not complete mission." };
      }
      await loadAll();
      pushToast({
        tone: "success",
        title: `Mission completed (+${input.xpEarned} XP)`,
      });
      return { ok: true };
    },
    [loadAll, pushToast]
  );

  const markNotificationsRead = React.useCallback(async () => {
    await fetch("/api/workspace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark-notifications-read" }),
    });
    setUnreadNotifications(0);
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, readAt: n.readAt ?? new Date().toISOString() }))
    );
  }, []);

  const submitCollegeEnquiry = React.useCallback(
    async (input: {
      institutionName: string;
      contactPerson: string;
      workEmail: string;
      studentCount: string;
      city: string;
      programmeInterest: string;
      message: string;
    }) => {
      const res = await fetch("/api/colleges/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institutionName: input.institutionName,
          contactPerson: input.contactPerson,
          workEmail: input.workEmail,
          studentCountBand: input.studentCount,
          city: input.city,
          programme: input.programmeInterest,
          message: input.message,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || "Could not send enquiry." };
      }
      pushToast({
        tone: "success",
        title: "Partnership enquiry received",
        description: "Saved to VerbalRise institutional records.",
      });
      return { ok: true };
    },
    [pushToast]
  );

  const toggleGroup = React.useCallback(
    async (groupId: string) => {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle-group", groupId }),
      });
      if (res.ok) {
        await loadAll();
      }
    },
    [loadAll]
  );

  const toggleChallenge = React.useCallback(async () => {
    // Tracked locally by prompt contribution in feed
  }, []);

  const submitCommunityPost = React.useCallback(
    async (input: { promptId: string; groupId: string; content: string }) => {
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create-post", ...input }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || "Unable to post." };
      }
      await loadAll();
      pushToast({ tone: "success", title: "Practice response shared" });
      return { ok: true };
    },
    [loadAll, pushToast]
  );

  const reactToPost = React.useCallback(
    async (postId: string, reaction: ReactionType) => {
      const serverReaction =
        reaction === "clearStructure"
          ? "clear"
          : reaction === "relatable"
          ? "inspiring"
          : "helpful";
      const res = await fetch("/api/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "react", postId, reaction: serverReaction }),
      });
      if (res.ok) {
        await loadAll();
      }
    },
    [loadAll]
  );

  const voteMeetup = React.useCallback(
    async (meetupId: string) => {
      const res = await fetch("/api/meetups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle-vote", proposalId: meetupId }),
      });
      if (res.ok) {
        await loadAll();
      }
    },
    [loadAll]
  );

  const proposeMeetup = React.useCallback(
    async (input: {
      city: string;
      locality: string;
      category: string;
      title: string;
      description: string;
      preferredDateRange: string;
      threshold: number;
    }) => {
      const res = await fetch("/api/meetups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "propose", ...input }),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json.error || "Could not submit meetup." };
      }
      await loadAll();
      pushToast({ tone: "success", title: "Meetup proposal created" });
      return { ok: true };
    },
    [loadAll, pushToast]
  );

  const chooseMembership = React.useCallback(async () => {
    await loadAll();
  }, [loadAll]);

  const value = React.useMemo<AppContextValue>(
    () => ({
      hydrated,
      loading,
      databaseConfigured,
      session,
      activeWorkspace,
      voiceAnalyses,
      notifications,
      unreadNotifications,
      refreshWorkspace: loadAll,
      signOut,
      submitOnboarding,
      savePracticeSession,
      completeMission,
      markNotificationsRead,
      submitCollegeEnquiry,
      toggleGroup,
      toggleChallenge,
      submitCommunityPost,
      reactToPost,
      voteMeetup,
      proposeMeetup,
      chooseMembership,
    }),
    [
      hydrated,
      loading,
      databaseConfigured,
      session,
      activeWorkspace,
      voiceAnalyses,
      notifications,
      unreadNotifications,
      loadAll,
      signOut,
      submitOnboarding,
      savePracticeSession,
      completeMission,
      markNotificationsRead,
      submitCollegeEnquiry,
      toggleGroup,
      toggleChallenge,
      submitCommunityPost,
      reactToPost,
      voteMeetup,
      proposeMeetup,
      chooseMembership,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = React.useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
