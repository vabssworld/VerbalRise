import crypto from "node:crypto";
import { and, desc, eq, gte, sql } from "drizzle-orm";
import { bootstrapDatabase } from "@/db/bootstrap";
import {
  collegeEnquiries,
  communityGroupMembers,
  communityPostReactions,
  communityPosts,
  meetupProposals,
  meetupProposalVotes,
  missionCompletions,
  notifications,
  onboardingPlans,
  practiceSessions,
  users,
  voiceAnalyses,
} from "@/db/schema";
import { ServiceValidationError } from "@/lib/auth/guards";
import { AuthenticatedSession } from "@/lib/auth/session";
import { notifyPlatformOwner } from "@/lib/notifications/service";
import { generatePersonalizedPlan } from "@/lib/plan/generator";
import { recordAuditLog } from "@/lib/security/audit";
import { OnboardingAnswers, PracticeSessionRecord } from "@/types/verbalrise";

export async function getUserWorkspaceSnapshot(userId: string) {
  const db = await bootstrapDatabase();

  const [onboardingRow] = await db
    .select()
    .from(onboardingPlans)
    .where(eq(onboardingPlans.userId, userId))
    .limit(1);

  const sessions = await db
    .select()
    .from(practiceSessions)
    .where(eq(practiceSessions.userId, userId))
    .orderBy(desc(practiceSessions.startedAt))
    .limit(50);

  const voiceHistory = await db
    .select({
      id: voiceAnalyses.id,
      scenarioId: voiceAnalyses.scenarioId,
      attemptNumber: voiceAnalyses.attemptNumber,
      durationSeconds: voiceAnalyses.durationSeconds,
      overallScore: voiceAnalyses.overallScore,
      parameterScores: voiceAnalyses.parameterScores,
      acousticTelemetry: voiceAnalyses.acousticTelemetry,
      strengths: voiceAnalyses.strengths,
      improvements: voiceAnalyses.improvements,
      recommendations: voiceAnalyses.recommendations,
      suggestedExercises: voiceAnalyses.suggestedExercises,
      analysisTier: voiceAnalyses.analysisTier,
      providerMode: voiceAnalyses.providerMode,
      hasStoredAudio: sql<boolean>`(${voiceAnalyses.audioBlobPathname} IS NOT NULL AND ${voiceAnalyses.audioDeletedAt} IS NULL)`,
      createdAt: voiceAnalyses.createdAt,
    })
    .from(voiceAnalyses)
    .where(eq(voiceAnalyses.userId, userId))
    .orderBy(desc(voiceAnalyses.createdAt))
    .limit(30);

  const missions = await db
    .select()
    .from(missionCompletions)
    .where(eq(missionCompletions.userId, userId))
    .orderBy(desc(missionCompletions.completedAt));

  const unreadNotifs = await db
    .select()
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.audience, "user")))
    .orderBy(desc(notifications.createdAt))
    .limit(20);

  return {
    onboarding: onboardingRow?.onboardingAnswers ?? null,
    growthPlan: onboardingRow?.growthPlan ?? null,
    practiceSessions: sessions,
    voiceAnalyses: voiceHistory,
    completedMissions: missions,
    notifications: unreadNotifs,
  };
}

export async function saveUserOnboarding(
  session: AuthenticatedSession,
  answers: OnboardingAnswers
) {
  const db = await bootstrapDatabase();
  const plan = generatePersonalizedPlan(answers);
  const now = new Date();

  await db
    .insert(onboardingPlans)
    .values({
      userId: session.userId,
      onboardingAnswers: answers as unknown as Record<string, unknown>,
      growthPlan: plan as unknown as Record<string, unknown>,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: onboardingPlans.userId,
      set: {
        onboardingAnswers: answers as unknown as Record<string, unknown>,
        growthPlan: plan as unknown as Record<string, unknown>,
        updatedAt: now,
      },
    });

  await db
    .update(users)
    .set({
      city: answers.city.trim() || session.city,
      ageRange: answers.ageRange,
      roleStatus: answers.roleStatus,
      fieldOrOccupation: answers.fieldOrOccupation?.trim() || null,
      updatedAt: now,
    })
    .where(eq(users.id, session.userId));

  await recordAuditLog({
    actorUserId: session.userId,
    action: "ONBOARDING_SAVED",
  });

  return { onboarding: answers, growthPlan: plan };
}

export async function savePracticeSessionRecord(
  session: AuthenticatedSession,
  record: PracticeSessionRecord
) {
  const db = await bootstrapDatabase();
  const now = new Date();
  const [existing] = await db
    .select({ id: practiceSessions.id })
    .from(practiceSessions)
    .where(
      and(
        eq(practiceSessions.id, record.id),
        eq(practiceSessions.userId, session.userId)
      )
    )
    .limit(1);

  if (!existing) {
    // Enforce daily practice session limit on backend for new sessions
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [todayRow] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(practiceSessions)
      .where(
        and(
          eq(practiceSessions.userId, session.userId),
          gte(practiceSessions.startedAt, startOfDay)
        )
      );
    if ((todayRow?.count ?? 0) >= session.limits.dailyTextSessions) {
      throw new ServiceValidationError(
        `Daily practice session limit (${session.limits.dailyTextSessions}/day) reached for your ${session.planName} plan.`,
        402,
        "DAILY_PRACTICE_LIMIT_REACHED"
      );
    }

    await db.insert(practiceSessions).values({
      id: record.id,
      userId: session.userId,
      scenarioId: record.scenarioId,
      scenarioTitle: record.scenarioTitle,
      category: record.category,
      difficulty: record.difficulty,
      turns: record.turns,
      feedback: (record.feedback as unknown as Record<string, unknown>) ?? null,
      durationMinutes: record.durationMinutes,
      status: record.status,
      startedAt: new Date(record.startedAt),
      completedAt: record.completedAt ? new Date(record.completedAt) : null,
    });
  } else {
    await db
      .update(practiceSessions)
      .set({
        turns: record.turns,
        feedback: (record.feedback as unknown as Record<string, unknown>) ?? null,
        durationMinutes: record.durationMinutes,
        status: record.status,
        completedAt: record.completedAt ? new Date(record.completedAt) : null,
      })
      .where(
        and(
          eq(practiceSessions.id, record.id),
          eq(practiceSessions.userId, session.userId)
        )
      );
  }

  return { saved: true, id: record.id };
}

export async function completeUserMission(
  session: AuthenticatedSession,
  input: {
    missionId: string;
    missionTitle: string;
    skillFocus: string;
    xpEarned: number;
    reflection: string;
    criteriaChecked: string[];
  }
) {
  const reflection = input.reflection.trim();
  if (reflection.length < 15) {
    throw new ServiceValidationError(
      "Write a short real-world reflection (at least 15 characters).",
      400
    );
  }
  if (input.criteriaChecked.length === 0) {
    throw new ServiceValidationError(
      "Confirm at least one completion step before saving.",
      400
    );
  }

  const db = await bootstrapDatabase();
  const [existing] = await db
    .select({ id: missionCompletions.id })
    .from(missionCompletions)
    .where(
      and(
        eq(missionCompletions.userId, session.userId),
        eq(missionCompletions.missionId, input.missionId)
      )
    )
    .limit(1);

  if (existing) {
    throw new ServiceValidationError(
      "You have already completed this mission.",
      409,
      "MISSION_ALREADY_COMPLETED"
    );
  }

  const [created] = await db
    .insert(missionCompletions)
    .values({
      id: `mcomp-${crypto.randomUUID()}`,
      userId: session.userId,
      missionId: input.missionId,
      missionTitle: input.missionTitle,
      skillFocus: input.skillFocus,
      xpEarned: input.xpEarned,
      reflection,
      criteriaChecked: input.criteriaChecked,
    })
    .returning();

  return created;
}

export async function listCommunityFeed(viewerUserId?: string | null) {
  const db = await bootstrapDatabase();

  // Strictly public-safe columns: NEVER email, phone, or private account data
  const posts = await db
    .select({
      id: communityPosts.id,
      promptId: communityPosts.promptId,
      groupId: communityPosts.groupId,
      authorId: communityPosts.authorId,
      authorDisplayName: communityPosts.authorDisplayName,
      authorCity: communityPosts.authorCity,
      content: communityPosts.content,
      createdAt: communityPosts.createdAt,
    })
    .from(communityPosts)
    .orderBy(desc(communityPosts.createdAt))
    .limit(60);

  const reactions = await db.select().from(communityPostReactions);
  const joinedGroups = viewerUserId
    ? await db
        .select({ groupId: communityGroupMembers.groupId })
        .from(communityGroupMembers)
        .where(eq(communityGroupMembers.userId, viewerUserId))
    : [];

  return {
    joinedGroupIds: joinedGroups.map((g) => g.groupId),
    posts: posts.map((p) => {
      const postReacts = reactions.filter((r) => r.postId === p.id);
      return {
        id: p.id,
        promptId: p.promptId,
        groupId: p.groupId,
        authorDisplayName: p.authorDisplayName,
        authorCity: p.authorCity,
        isCurrentUser: Boolean(viewerUserId && p.authorId === viewerUserId),
        content: p.content,
        createdAt: p.createdAt,
        reactions: {
          helpful: postReacts.filter((r) => r.reaction === "helpful").length,
          inspiring: postReacts.filter((r) => r.reaction === "inspiring").length,
          clear: postReacts.filter((r) => r.reaction === "clear").length,
        },
        userReacted: viewerUserId
          ? postReacts
              .filter((r) => r.userId === viewerUserId)
              .map((r) => r.reaction)
          : [],
      };
    }),
  };
}

export async function toggleCommunityGroupMembership(
  userId: string,
  groupId: string
) {
  const db = await bootstrapDatabase();
  const [existing] = await db
    .select()
    .from(communityGroupMembers)
    .where(
      and(
        eq(communityGroupMembers.groupId, groupId),
        eq(communityGroupMembers.userId, userId)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .delete(communityGroupMembers)
      .where(eq(communityGroupMembers.id, existing.id));
    return { joined: false };
  }

  await db.insert(communityGroupMembers).values({
    id: `cgm-${crypto.randomUUID()}`,
    groupId,
    userId,
  });
  return { joined: true };
}

export async function createCommunitySubmission(
  session: AuthenticatedSession,
  input: { promptId: string; groupId: string; content: string }
) {
  const text = input.content.trim();
  if (text.length < 20 || text.length > 1500) {
    throw new ServiceValidationError(
      "Share a response between 20 and 1500 characters.",
      400
    );
  }
  const db = await bootstrapDatabase();
  const [created] = await db
    .insert(communityPosts)
    .values({
      id: `cpost-${crypto.randomUUID()}`,
      promptId: input.promptId,
      groupId: input.groupId,
      authorId: session.userId,
      authorDisplayName: session.displayName,
      authorCity: session.city,
      content: text,
    })
    .returning();

  return created;
}

export async function toggleCommunityPostReaction(
  userId: string,
  postId: string,
  reaction: "helpful" | "inspiring" | "clear"
) {
  const db = await bootstrapDatabase();
  const [existing] = await db
    .select()
    .from(communityPostReactions)
    .where(
      and(
        eq(communityPostReactions.postId, postId),
        eq(communityPostReactions.userId, userId),
        eq(communityPostReactions.reaction, reaction)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .delete(communityPostReactions)
      .where(eq(communityPostReactions.id, existing.id));
    return { reacted: false };
  }

  await db.insert(communityPostReactions).values({
    id: `cpr-${crypto.randomUUID()}`,
    postId,
    userId,
    reaction,
  });
  return { reacted: true };
}

export async function listMeetupProposalsWithVotes(viewerUserId?: string | null) {
  const db = await bootstrapDatabase();
  const proposals = await db
    .select()
    .from(meetupProposals)
    .orderBy(desc(meetupProposals.createdAt));

  const votes = await db.select().from(meetupProposalVotes);
  return proposals.map((prop) => {
    const propVotes = votes.filter((v) => v.proposalId === prop.id);
    return {
      ...prop,
      voteCount: propVotes.length,
      hasVoted: Boolean(
        viewerUserId && propVotes.some((v) => v.userId === viewerUserId)
      ),
      thresholdReached: propVotes.length >= prop.threshold,
    };
  });
}

export async function toggleMeetupProposalVote(
  userId: string,
  proposalId: string
) {
  const db = await bootstrapDatabase();
  const [prop] = await db
    .select()
    .from(meetupProposals)
    .where(eq(meetupProposals.id, proposalId))
    .limit(1);
  if (!prop) throw new ServiceValidationError("Meetup proposal not found.", 404);

  const [existing] = await db
    .select()
    .from(meetupProposalVotes)
    .where(
      and(
        eq(meetupProposalVotes.proposalId, proposalId),
        eq(meetupProposalVotes.userId, userId)
      )
    )
    .limit(1);

  if (existing) {
    await db
      .delete(meetupProposalVotes)
      .where(eq(meetupProposalVotes.id, existing.id));
    return { voted: false };
  }

  await db.insert(meetupProposalVotes).values({
    id: `mv-${crypto.randomUUID()}`,
    proposalId,
    userId,
  });
  return { voted: true };
}

export async function suggestNewMeetupProposal(
  session: AuthenticatedSession,
  input: {
    city: string;
    locality: string;
    category: string;
    title: string;
    description: string;
    preferredDateRange: string;
    threshold: number;
  }
) {
  const db = await bootstrapDatabase();
  const id = `meetup-${crypto.randomUUID().slice(0, 8)}`;
  const [created] = await db
    .insert(meetupProposals)
    .values({
      id,
      city: input.city.trim(),
      locality: input.locality.trim(),
      category: input.category.trim(),
      title: input.title.trim(),
      description: input.description.trim(),
      preferredDateRange: input.preferredDateRange.trim(),
      threshold: Math.min(Math.max(input.threshold, 10), 100),
      createdBy: session.userId,
    })
    .returning();

  // Auto-cast proposer's initial vote
  await db.insert(meetupProposalVotes).values({
    id: `mv-${crypto.randomUUID()}`,
    proposalId: id,
    userId: session.userId,
  });

  return created;
}

export async function createCollegePartnershipEnquiry(input: {
  institutionName: string;
  contactPerson: string;
  workEmail: string;
  studentCountBand: string;
  city: string;
  programme: string;
  message: string;
}) {
  const db = await bootstrapDatabase();
  const id = `col-${crypto.randomUUID().slice(0, 10)}`;
  const [created] = await db
    .insert(collegeEnquiries)
    .values({
      id,
      institutionName: input.institutionName.trim(),
      contactPerson: input.contactPerson.trim(),
      workEmail: input.workEmail.trim().toLowerCase(),
      studentCountBand: input.studentCountBand.trim(),
      city: input.city.trim(),
      programme: input.programme.trim(),
      message: input.message.trim(),
      status: "received",
    })
    .returning();

  await notifyPlatformOwner({
    category: "system",
    title: `College enquiry: ${created.institutionName}`,
    body: `${created.contactPerson} (${created.city}, ${created.studentCountBand}) enquired about ${created.programme}.`,
    linkHref: "/admin?tab=enquiries",
  });

  return created;
}
