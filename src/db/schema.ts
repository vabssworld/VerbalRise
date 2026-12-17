import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export interface PlanLimitsConfig {
  dailyTextSessions: number;
  monthlyVoiceAnalyses: number;
  advancedVoiceAnalysis: boolean;
  proScenarios: boolean;
  proAnalytics: boolean;
  priorityEvents: boolean;
}

export interface VoiceParameterScores {
  speakingPace: number;
  pauseControl: number;
  fillerControl: number;
  clarity: number;
  pronunciationIntelligibility: number;
  volumeConsistency: number;
  pitchVariation: number;
  fluency: number;
  answerStructure: number;
  relevance: number;
  hesitationControl: number;
}

export interface VoiceAcousticTelemetry {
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
}

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    role: text("role", { enum: ["user", "owner"] }).notNull().default("user"),
    fullName: text("full_name").notNull(),
    displayName: text("display_name").notNull(),
    email: text("email").notNull(),
    emailVerifiedAt: timestamp("email_verified_at", { withTimezone: true }),
    phone: text("phone").notNull(),
    phoneVerifiedAt: timestamp("phone_verified_at", { withTimezone: true }),
    passwordHash: text("password_hash").notNull(),
    termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }).notNull(),
    privacyAcceptedAt: timestamp("privacy_accepted_at", { withTimezone: true }).notNull(),
    avatarUrl: text("avatar_url"),
    city: text("city").notNull().default("Bengaluru"),
    ageRange: text("age_range").notNull().default("18-24"),
    roleStatus: text("role_status", { enum: ["student", "graduate", "professional"] })
      .notNull()
      .default("student"),
    fieldOrOccupation: text("field_or_occupation"),
    twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
    twoFactorSecretEnc: text("two_factor_secret_enc"),
    twoFactorRecoveryHashes: jsonb("two_factor_recovery_hashes")
      .$type<string[]>()
      .notNull()
      .default([]),
    tokenVersion: integer("token_version").notNull().default(1),
    deletionRequestedAt: timestamp("deletion_requested_at", { withTimezone: true }),
    deletionReason: text("deletion_reason"),
    status: text("status", { enum: ["active", "suspended", "pending_deletion"] })
      .notNull()
      .default("active"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    uniqueIndex("users_phone_unique").on(table.phone),
    index("users_role_idx").on(table.role),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    twoFactorVerified: boolean("two_factor_verified").notNull().default(false),
    userAgent: text("user_agent"),
    ipAddress: text("ip_address"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_unique").on(table.tokenHash),
    index("sessions_user_idx").on(table.userId),
  ]
);

export const verificationTokens = pgTable(
  "verification_tokens",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    purpose: text("purpose", {
      enum: [
        "email_verify",
        "phone_verify",
        "password_reset",
        "email_change",
        "phone_change",
        "owner_2fa_backup",
      ],
    }).notNull(),
    target: text("target").notNull(),
    codeHash: text("code_hash").notNull(),
    linkTokenHash: text("link_token_hash"),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("verif_target_purpose_idx").on(table.target, table.purpose),
    index("verif_link_hash_idx").on(table.linkTokenHash),
  ]
);

export const userPreferences = pgTable("user_preferences", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  dailyMinutesTarget: integer("daily_minutes_target").notNull().default(15),
  dailyReminderEnabled: boolean("daily_reminder_enabled").notNull().default(true),
  emailNotificationsEnabled: boolean("email_notifications_enabled").notNull().default(true),
  eventRemindersEnabled: boolean("event_reminders_enabled").notNull().default(true),
  chatNotificationsEnabled: boolean("chat_notifications_enabled").notNull().default(true),
  marketingEmailsEnabled: boolean("marketing_emails_enabled").notNull().default(false),
  voiceConsentGranted: boolean("voice_consent_granted").notNull().default(false),
  voiceConsentAt: timestamp("voice_consent_at", { withTimezone: true }),
  voiceRetentionDays: integer("voice_retention_days").notNull().default(30),
  shareDisplayNameInCohorts: boolean("share_display_name_in_cohorts").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const onboardingPlans = pgTable("onboarding_plans", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  onboardingAnswers: jsonb("onboarding_answers").$type<Record<string, unknown>>().notNull(),
  growthPlan: jsonb("growth_plan").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const practiceSessions = pgTable(
  "practice_sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    scenarioId: text("scenario_id").notNull(),
    scenarioTitle: text("scenario_title").notNull(),
    category: text("category").notNull(),
    difficulty: text("difficulty").notNull(),
    turns: jsonb("turns").$type<unknown[]>().notNull(),
    feedback: jsonb("feedback").$type<Record<string, unknown> | null>(),
    durationMinutes: integer("duration_minutes").notNull().default(4),
    status: text("status", { enum: ["in-progress", "completed"] })
      .notNull()
      .default("in-progress"),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [index("practice_user_idx").on(table.userId, table.startedAt)]
);

export const voiceAnalyses = pgTable(
  "voice_analyses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    practiceSessionId: text("practice_session_id").references(() => practiceSessions.id, {
      onDelete: "set null",
    }),
    scenarioId: text("scenario_id").notNull(),
    attemptNumber: integer("attempt_number").notNull().default(1),
    transcript: text("transcript").notNull(),
    audioBlobPathname: text("audio_blob_pathname"),
    audioMimeType: text("audio_mime_type"),
    audioDeletedAt: timestamp("audio_deleted_at", { withTimezone: true }),
    durationSeconds: integer("duration_seconds").notNull().default(0),
    overallScore: integer("overall_score").notNull(),
    parameterScores: jsonb("parameter_scores").$type<VoiceParameterScores>().notNull(),
    acousticTelemetry: jsonb("acoustic_telemetry").$type<VoiceAcousticTelemetry>().notNull(),
    strengths: jsonb("strengths").$type<string[]>().notNull(),
    improvements: jsonb("improvements").$type<string[]>().notNull(),
    recommendations: jsonb("recommendations").$type<string[]>().notNull(),
    suggestedExercises: jsonb("suggested_exercises").$type<string[]>().notNull(),
    analysisTier: text("analysis_tier", { enum: ["basic", "advanced"] }).notNull(),
    providerMode: text("provider_mode").notNull(),
    consentConfirmedAt: timestamp("consent_confirmed_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("voice_user_scenario_idx").on(table.userId, table.scenarioId, table.createdAt)]
);

export const missionCompletions = pgTable(
  "mission_completions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    missionId: text("mission_id").notNull(),
    missionTitle: text("mission_title").notNull(),
    skillFocus: text("skill_focus").notNull(),
    xpEarned: integer("xp_earned").notNull(),
    reflection: text("reflection").notNull(),
    criteriaChecked: jsonb("criteria_checked").$type<string[]>().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("mission_user_unique").on(table.userId, table.missionId),
    index("mission_user_idx").on(table.userId),
  ]
);

export const subscriptionPlans = pgTable("subscription_plans", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  tier: text("tier", { enum: ["free", "student_premium", "professional_premium"] }).notNull(),
  priceInr: integer("price_inr").notNull(),
  durationDays: integer("duration_days").notNull().default(30),
  summary: text("summary").notNull(),
  features: jsonb("features").$type<string[]>().notNull(),
  limits: jsonb("limits").$type<PlanLimitsConfig>().notNull(),
  highlighted: boolean("highlighted").notNull().default(false),
  active: boolean("active").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const subscriptions = pgTable(
  "subscriptions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: text("plan_id")
      .notNull()
      .references(() => subscriptionPlans.id),
    status: text("status", { enum: ["active", "expired", "cancelled", "pending"] }).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelReason: text("cancel_reason"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("subs_user_status_idx").on(table.userId, table.status)]
);

export const paymentTransactions = pgTable(
  "payment_transactions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    planId: text("plan_id")
      .notNull()
      .references(() => subscriptionPlans.id),
    subscriptionId: text("subscription_id").references(() => subscriptions.id, {
      onDelete: "set null",
    }),
    amountInr: integer("amount_inr").notNull(),
    currency: text("currency").notNull().default("INR"),
    paymentMethod: text("payment_method", { enum: ["upi_qr", "razorpay", "stripe"] })
      .notNull()
      .default("upi_qr"),
    upiId: text("upi_id").notNull().default("vaibhaavibhanuse14@oksbi"),
    upiTransactionRef: text("upi_transaction_ref"),
    gatewayOrderId: text("gateway_order_id"),
    gatewayPaymentId: text("gateway_payment_id"),
    status: text("status", {
      enum: [
        "initiated",
        "pending_verification",
        "verified",
        "failed",
        "refunded",
        "rejected",
      ],
    })
      .notNull()
      .default("initiated"),
    refundStatus: text("refund_status", { enum: ["none", "requested", "refunded"] })
      .notNull()
      .default("none"),
    notes: text("notes"),
    verifiedByOwnerId: text("verified_by_owner_id"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("payments_user_idx").on(table.userId, table.createdAt),
    index("payments_status_idx").on(table.status, table.createdAt),
  ]
);

export const events = pgTable(
  "events",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    category: text("category").notNull(),
    eventType: text("event_type", { enum: ["meetup", "workshop", "cohort"] }).notNull(),
    format: text("format", { enum: ["in_person", "online", "hybrid"] }).notNull(),
    city: text("city").notNull(),
    locality: text("locality").notNull(),
    venueAddress: text("venue_address").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    hostName: text("host_name").notNull(),
    skillFocus: text("skill_focus").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    dateLabel: text("date_label").notNull(),
    timeLabel: text("time_label").notNull(),
    capacity: integer("capacity").notNull(),
    bookedCount: integer("booked_count").notNull().default(0),
    priceInr: integer("price_inr").notNull().default(0),
    status: text("status", { enum: ["upcoming", "cancelled", "completed"] })
      .notNull()
      .default("upcoming"),
    vrNote: text("vr_note"),
    announcement: text("announcement"),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("events_city_status_idx").on(table.city, table.status, table.startAt)]
);

export const eventBookings = pgTable(
  "event_bookings",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["confirmed", "waitlisted", "cancelled"] }).notNull(),
    paymentTransactionId: text("payment_transaction_id"),
    waitlistPosition: integer("waitlist_position"),
    bookedAt: timestamp("booked_at", { withTimezone: true }).notNull().defaultNow(),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("booking_event_user_unique").on(table.eventId, table.userId),
    index("booking_user_idx").on(table.userId),
  ]
);

export const eventChatRooms = pgTable(
  "event_chat_rooms",
  {
    id: text("id").primaryKey(),
    eventId: text("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("chat_room_event_unique").on(table.eventId)]
);

export const eventChatMembers = pgTable(
  "event_chat_members",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id")
      .notNull()
      .references(() => eventChatRooms.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["participant", "organizer"] })
      .notNull()
      .default("participant"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    removedAt: timestamp("removed_at", { withTimezone: true }),
    mutedUntil: timestamp("muted_until", { withTimezone: true }),
  },
  (table) => [uniqueIndex("chat_member_room_user_unique").on(table.roomId, table.userId)]
);

export const eventChatMessages = pgTable(
  "event_chat_messages",
  {
    id: text("id").primaryKey(),
    roomId: text("room_id")
      .notNull()
      .references(() => eventChatRooms.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    senderDisplayName: text("sender_display_name").notNull(),
    messageType: text("message_type", { enum: ["text", "announcement", "system"] })
      .notNull()
      .default("text"),
    body: text("body").notNull(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: text("deleted_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("chat_msg_room_created_idx").on(table.roomId, table.createdAt)]
);

export const eventChatReports = pgTable("event_chat_reports", {
  id: text("id").primaryKey(),
  messageId: text("message_id")
    .notNull()
    .references(() => eventChatMessages.id, { onDelete: "cascade" }),
  roomId: text("room_id")
    .notNull()
    .references(() => eventChatRooms.id, { onDelete: "cascade" }),
  reporterId: text("reporter_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  status: text("status", { enum: ["open", "resolved", "dismissed"] })
    .notNull()
    .default("open"),
  resolvedBy: text("resolved_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const userChatBlocks = pgTable(
  "user_chat_blocks",
  {
    id: text("id").primaryKey(),
    blockerId: text("blocker_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    blockedUserId: text("blocked_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("chat_block_pair_unique").on(table.blockerId, table.blockedUserId)]
);

export const communityGroupMembers = pgTable(
  "community_group_members",
  {
    id: text("id").primaryKey(),
    groupId: text("group_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("comm_group_member_unique").on(table.groupId, table.userId)]
);

export const communityPosts = pgTable(
  "community_posts",
  {
    id: text("id").primaryKey(),
    promptId: text("prompt_id").notNull(),
    groupId: text("group_id").notNull(),
    authorId: text("author_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    authorDisplayName: text("author_display_name").notNull(),
    authorCity: text("author_city").notNull(),
    content: text("content").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("comm_posts_group_idx").on(table.groupId, table.createdAt)]
);

export const communityPostReactions = pgTable(
  "community_post_reactions",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => communityPosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    reaction: text("reaction", { enum: ["helpful", "inspiring", "clear"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("comm_reaction_unique").on(table.postId, table.userId, table.reaction),
  ]
);

export const meetupProposals = pgTable("meetup_proposals", {
  id: text("id").primaryKey(),
  city: text("city").notNull(),
  locality: text("locality").notNull(),
  category: text("category").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  preferredDateRange: text("preferred_date_range").notNull(),
  threshold: integer("threshold").notNull().default(25),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const meetupProposalVotes = pgTable(
  "meetup_proposal_votes",
  {
    id: text("id").primaryKey(),
    proposalId: text("proposal_id")
      .notNull()
      .references(() => meetupProposals.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("meetup_vote_unique").on(table.proposalId, table.userId)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }),
    audience: text("audience", { enum: ["user", "owner"] }).notNull().default("user"),
    category: text("category", {
      enum: ["security", "verification", "payment", "subscription", "event", "chat", "system"],
    }).notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    linkHref: text("link_href"),
    emailStatus: text("email_status", {
      enum: ["not_applicable", "sent", "skipped_unconfigured", "failed"],
    })
      .notNull()
      .default("not_applicable"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("notif_user_created_idx").on(table.userId, table.audience, table.createdAt)]
);

export const collegeEnquiries = pgTable("college_enquiries", {
  id: text("id").primaryKey(),
  institutionName: text("institution_name").notNull(),
  contactPerson: text("contact_person").notNull(),
  workEmail: text("work_email").notNull(),
  studentCountBand: text("student_count_band").notNull(),
  city: text("city").notNull(),
  programme: text("programme").notNull(),
  message: text("message").notNull(),
  status: text("status", { enum: ["received", "contacted", "archived"] })
    .notNull()
    .default("received"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimitBuckets = pgTable(
  "rate_limit_buckets",
  {
    key: text("key").primaryKey(),
    hits: integer("hits").notNull().default(1),
    resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("rate_limit_reset_idx").on(table.resetAt)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: text("id").primaryKey(),
    actorUserId: text("actor_user_id"),
    actorRole: text("actor_role"),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    ipAddress: text("ip_address"),
    metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("audit_created_idx").on(table.createdAt)]
);
