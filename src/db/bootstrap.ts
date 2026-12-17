import { eq, sql } from "drizzle-orm";
import { CANONICAL_PLANS } from "@/data/pricing";
import { AppDatabase, getDb } from "@/db";
import {
  eventChatRooms,
  events,
  meetupProposals,
  subscriptionPlans,
  users,
} from "@/db/schema";
import { hashPassword, normalizePhoneNumber } from "@/lib/security/crypto";

let bootstrappedDatabases = new WeakSet<object>();
const inFlightBootstraps = new WeakMap<object, Promise<void>>();

export { CANONICAL_PLANS } from "@/data/pricing";

export const INITIAL_EVENTS = [
  {
    id: "evt-blr-speak-without-fear",
    title: "Speak Without Fear — Bengaluru Circle",
    description:
      "Hands-on 90-minute in-person session focused on pacing, breathing before openings, and completing a structured 2-minute talk in a supportive cohort.",
    category: "Public speaking",
    eventType: "workshop" as const,
    format: "in_person" as const,
    city: "Bengaluru",
    locality: "Indiranagar",
    venueAddress: "Indiranagar Community Learning Studio, 12th Main Rd, HAL 2nd Stage, Bengaluru 560038",
    latitude: 12.9718,
    longitude: 77.6412,
    hostName: "VerbalRise Bengaluru Facilitation Team",
    skillFocus: "Presentation Practice",
    startAt: new Date("2027-01-10T05:00:00.000Z"),
    endAt: new Date("2027-01-10T06:30:00.000Z"),
    dateLabel: "Sun, 10 Jan 2027",
    timeLabel: "10:30 AM – 12:00 PM IST",
    capacity: 20,
    bookedCount: 0,
    priceInr: 199,
    status: "upcoming" as const,
    vrNote: "Planned optional VR room-simulation warm-up at partner campus labs.",
    announcement: "Welcome to the Indiranagar cohort! Bring a 90-second topic you care about explaining.",
  },
  {
    id: "evt-blr-interview-lab",
    title: "Master the Interview — Koramangala Lab",
    description:
      "Live peer-and-mentor mock interview workshop covering crisp introductions, structured STAR accountability answers, and handling tough follow-up probes.",
    category: "Interview preparation",
    eventType: "cohort" as const,
    format: "in_person" as const,
    city: "Bengaluru",
    locality: "Koramangala",
    venueAddress: "Koramangala 4th Block Civic Learning Hub, 80 Feet Rd, Bengaluru 560034",
    latitude: 12.9352,
    longitude: 77.6245,
    hostName: "Placement & Career Mentors Cohort",
    skillFocus: "Response Structure",
    startAt: new Date("2027-01-17T05:30:00.000Z"),
    endAt: new Date("2027-01-17T07:30:00.000Z"),
    dateLabel: "Sun, 17 Jan 2027",
    timeLabel: "11:00 AM – 1:00 PM IST",
    capacity: 16,
    bookedCount: 0,
    priceInr: 249,
    status: "upcoming" as const,
    vrNote: "Future partner-college VR interview room module planned for 2027 campus pilots.",
    announcement: "Cohort chat active — introduce yourself and share your upcoming target role.",
  },
  {
    id: "evt-mum-gd-circle",
    title: "Mumbai Weekend Speaking & GD Circle",
    description:
      "Small-group speaking circle and timed group discussion practice for college students and early-career professionals.",
    category: "Group discussion",
    eventType: "meetup" as const,
    format: "in_person" as const,
    city: "Mumbai",
    locality: "Bandra West",
    venueAddress: "Hill Road Creative Studio, Bandra West, Mumbai 400050",
    latitude: 19.0596,
    longitude: 72.8295,
    hostName: "Mumbai Peer Circle Chapter",
    skillFocus: "Listening and Questioning",
    startAt: new Date("2027-01-18T05:00:00.000Z"),
    endAt: new Date("2027-01-18T06:30:00.000Z"),
    dateLabel: "Mon, 18 Jan 2027",
    timeLabel: "10:30 AM – 12:00 PM IST",
    capacity: 18,
    bookedCount: 0,
    priceInr: 0,
    status: "upcoming" as const,
    vrNote: null,
    announcement: "Free community meetup. Please confirm only if you can attend in person.",
  },
  {
    id: "evt-del-think-on-feet",
    title: "Think on Your Feet — Delhi NCR & Live Online",
    description:
      "Practical drills for answering unexpected questions in vivas, interviews, and workplace standups using clean 3-step bridges.",
    category: "Presentation practice",
    eventType: "workshop" as const,
    format: "hybrid" as const,
    city: "Delhi NCR",
    locality: "Connaught Place",
    venueAddress: "Barakhamba Learning Loft, Connaught Place, New Delhi 110001 + Live Stream",
    latitude: 28.6315,
    longitude: 77.2167,
    hostName: "VerbalRise Facilitation Team",
    skillFocus: "Spontaneous Communication",
    startAt: new Date("2027-01-23T11:00:00.000Z"),
    endAt: new Date("2027-01-23T12:30:00.000Z"),
    dateLabel: "Sat, 23 Jan 2027",
    timeLabel: "4:30 PM – 6:00 PM IST",
    capacity: 24,
    bookedCount: 0,
    priceInr: 149,
    status: "upcoming" as const,
    vrNote: null,
    announcement: "Online attendees will receive the cohort room link inside this event chat 2 hours prior.",
  },
  {
    id: "evt-hyd-leadership-assert",
    title: "Leadership & Assertive Communication Lab",
    description:
      "Practise disagreeing respectfully, setting boundaries, and summarising group decisions concisely.",
    category: "Leadership and communication",
    eventType: "workshop" as const,
    format: "in_person" as const,
    city: "Hyderabad",
    locality: "Hitech City",
    venueAddress: "Madhapur Learning Co-Space, Hitech City, Hyderabad 500081",
    latitude: 17.4435,
    longitude: 78.3772,
    hostName: "Hyderabad Communication Guild",
    skillFocus: "Assertiveness",
    startAt: new Date("2027-01-24T05:30:00.000Z"),
    endAt: new Date("2027-01-24T07:30:00.000Z"),
    dateLabel: "Sun, 24 Jan 2027",
    timeLabel: "11:00 AM – 1:00 PM IST",
    capacity: 15,
    bookedCount: 0,
    priceInr: 199,
    status: "upcoming" as const,
    vrNote: null,
    announcement: null,
  },
  {
    id: "evt-pun-networking-circle",
    title: "Zero-Awkwardness Peer Networking Meetup",
    description:
      "Guided 5-minute pair rotations and crisp introduction practice for students, fresh grads, and builders.",
    category: "Networking and confidence-building",
    eventType: "meetup" as const,
    format: "in_person" as const,
    city: "Pune",
    locality: "Shivajinagar",
    venueAddress: "FC Road Student Commons, Shivajinagar, Pune 411004",
    latitude: 18.5284,
    longitude: 73.8414,
    hostName: "Pune Student Builders Circle",
    skillFocus: "Listening and Questioning",
    startAt: new Date("2027-01-30T11:30:00.000Z"),
    endAt: new Date("2027-01-30T13:00:00.000Z"),
    dateLabel: "Sat, 30 Jan 2027",
    timeLabel: "5:00 PM – 6:30 PM IST",
    capacity: 22,
    bookedCount: 0,
    priceInr: 0,
    status: "upcoming" as const,
    vrNote: null,
    announcement: null,
  },
];

export const INITIAL_MEETUP_SEEDS = [
  {
    id: "meetup-blr-confidence-circle",
    city: "Bengaluru",
    locality: "Indiranagar",
    category: "Confidence meetups",
    title: "Bengaluru Confidence Circle",
    description:
      "Small 60-minute Sunday morning peer circle: 60-second intros, structured impromptu rounds, and constructive two-point feedback.",
    preferredDateRange: "Jan 10–12 (Weekend Morning)",
    threshold: 25,
  },
  {
    id: "meetup-blr-spontaneous-koramangala",
    city: "Bengaluru",
    locality: "Koramangala",
    category: "Spontaneous speaking challenges",
    title: "Think-on-Your-Feet Campus & Grad Jam",
    description:
      "Structured 90-second impromptu prompts with a friendly timer and peer clarity scores—designed for people who freeze under sudden questions.",
    preferredDateRange: "Jan 17–19 (Saturday Afternoon)",
    threshold: 25,
  },
  {
    id: "meetup-mum-bandra-circle",
    city: "Mumbai",
    locality: "Bandra West",
    category: "Speaking circles",
    title: "Mumbai Weekend Speaking Circle",
    description:
      "Practise short 3-minute talks and Q&A handling in an encouraging group of college students and young professionals.",
    preferredDateRange: "Jan 18–20 (Morning)",
    threshold: 25,
  },
  {
    id: "meetup-del-cp-assertive",
    city: "Delhi NCR",
    locality: "Connaught Place",
    category: "Communication workshops",
    title: "Calm Disagree & Assertiveness Circle",
    description:
      "Scenario-based peer practice for voicing disagreement clearly in college clubs and early workplace teams.",
    preferredDateRange: "Jan 25–27 (Weekend Afternoon)",
    threshold: 20,
  },
];

export async function ensureSchemaStatements(db: AppDatabase): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS users (
      id text PRIMARY KEY,
      role text NOT NULL DEFAULT 'user',
      full_name text NOT NULL,
      display_name text NOT NULL,
      email text NOT NULL,
      email_verified_at timestamptz,
      phone text NOT NULL,
      phone_verified_at timestamptz,
      password_hash text NOT NULL,
      terms_accepted_at timestamptz NOT NULL,
      privacy_accepted_at timestamptz NOT NULL,
      avatar_url text,
      city text NOT NULL DEFAULT 'Bengaluru',
      age_range text NOT NULL DEFAULT '18-24',
      role_status text NOT NULL DEFAULT 'student',
      field_or_occupation text,
      two_factor_enabled boolean NOT NULL DEFAULT false,
      two_factor_secret_enc text,
      two_factor_recovery_hashes jsonb NOT NULL DEFAULT '[]'::jsonb,
      token_version integer NOT NULL DEFAULT 1,
      deletion_requested_at timestamptz,
      deletion_reason text,
      status text NOT NULL DEFAULT 'active',
      last_login_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS users_email_unique ON users (email);`);
  await db.execute(sql`CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique ON users (phone);`);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS sessions (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      token_hash text NOT NULL UNIQUE,
      two_factor_verified boolean NOT NULL DEFAULT false,
      user_agent text,
      ip_address text,
      expires_at timestamptz NOT NULL,
      last_seen_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS verification_tokens (
      id text PRIMARY KEY,
      user_id text REFERENCES users(id) ON DELETE CASCADE,
      purpose text NOT NULL,
      target text NOT NULL,
      code_hash text NOT NULL,
      link_token_hash text,
      attempts integer NOT NULL DEFAULT 0,
      max_attempts integer NOT NULL DEFAULT 5,
      expires_at timestamptz NOT NULL,
      consumed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      daily_minutes_target integer NOT NULL DEFAULT 15,
      daily_reminder_enabled boolean NOT NULL DEFAULT true,
      email_notifications_enabled boolean NOT NULL DEFAULT true,
      event_reminders_enabled boolean NOT NULL DEFAULT true,
      chat_notifications_enabled boolean NOT NULL DEFAULT true,
      marketing_emails_enabled boolean NOT NULL DEFAULT false,
      voice_consent_granted boolean NOT NULL DEFAULT false,
      voice_consent_at timestamptz,
      voice_retention_days integer NOT NULL DEFAULT 30,
      share_display_name_in_cohorts boolean NOT NULL DEFAULT true,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS onboarding_plans (
      user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      onboarding_answers jsonb NOT NULL,
      growth_plan jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS practice_sessions (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scenario_id text NOT NULL,
      scenario_title text NOT NULL,
      category text NOT NULL,
      difficulty text NOT NULL,
      turns jsonb NOT NULL,
      feedback jsonb,
      duration_minutes integer NOT NULL DEFAULT 4,
      status text NOT NULL DEFAULT 'in-progress',
      started_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS voice_analyses (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      practice_session_id text REFERENCES practice_sessions(id) ON DELETE SET NULL,
      scenario_id text NOT NULL,
      attempt_number integer NOT NULL DEFAULT 1,
      transcript text NOT NULL,
      audio_blob_pathname text,
      audio_mime_type text,
      audio_deleted_at timestamptz,
      duration_seconds integer NOT NULL DEFAULT 0,
      overall_score integer NOT NULL,
      parameter_scores jsonb NOT NULL,
      acoustic_telemetry jsonb NOT NULL,
      strengths jsonb NOT NULL,
      improvements jsonb NOT NULL,
      recommendations jsonb NOT NULL,
      suggested_exercises jsonb NOT NULL,
      analysis_tier text NOT NULL,
      provider_mode text NOT NULL,
      consent_confirmed_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS mission_completions (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      mission_id text NOT NULL,
      mission_title text NOT NULL,
      skill_focus text NOT NULL,
      xp_earned integer NOT NULL,
      reflection text NOT NULL,
      criteria_checked jsonb NOT NULL,
      completed_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS mission_user_unique ON mission_completions (user_id, mission_id);`
  );

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS subscription_plans (
      id text PRIMARY KEY,
      name text NOT NULL,
      tier text NOT NULL,
      price_inr integer NOT NULL,
      duration_days integer NOT NULL DEFAULT 30,
      summary text NOT NULL,
      features jsonb NOT NULL,
      limits jsonb NOT NULL,
      highlighted boolean NOT NULL DEFAULT false,
      active boolean NOT NULL DEFAULT true,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id text NOT NULL REFERENCES subscription_plans(id),
      status text NOT NULL,
      started_at timestamptz,
      expires_at timestamptz,
      cancelled_at timestamptz,
      cancel_reason text,
      updated_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS payment_transactions (
      id text PRIMARY KEY,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      plan_id text NOT NULL REFERENCES subscription_plans(id),
      subscription_id text REFERENCES subscriptions(id) ON DELETE SET NULL,
      amount_inr integer NOT NULL,
      currency text NOT NULL DEFAULT 'INR',
      payment_method text NOT NULL DEFAULT 'upi_qr',
      upi_id text NOT NULL DEFAULT 'vaibhaavibhanuse14@oksbi',
      upi_transaction_ref text,
      gateway_order_id text,
      gateway_payment_id text,
      status text NOT NULL DEFAULT 'initiated',
      refund_status text NOT NULL DEFAULT 'none',
      notes text,
      verified_by_owner_id text,
      verified_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS events (
      id text PRIMARY KEY,
      title text NOT NULL,
      description text NOT NULL,
      category text NOT NULL,
      event_type text NOT NULL,
      format text NOT NULL,
      city text NOT NULL,
      locality text NOT NULL,
      venue_address text NOT NULL,
      latitude double precision NOT NULL,
      longitude double precision NOT NULL,
      host_name text NOT NULL,
      skill_focus text NOT NULL,
      start_at timestamptz NOT NULL,
      end_at timestamptz NOT NULL,
      date_label text NOT NULL,
      time_label text NOT NULL,
      capacity integer NOT NULL,
      booked_count integer NOT NULL DEFAULT 0,
      price_inr integer NOT NULL DEFAULT 0,
      status text NOT NULL DEFAULT 'upcoming',
      vr_note text,
      announcement text,
      created_by text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS event_bookings (
      id text PRIMARY KEY,
      event_id text NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      status text NOT NULL,
      payment_transaction_id text,
      waitlist_position integer,
      booked_at timestamptz NOT NULL DEFAULT now(),
      cancelled_at timestamptz
    );
  `);
  await db.execute(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS booking_event_user_unique ON event_bookings (event_id, user_id);`
  );

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS event_chat_rooms (
      id text PRIMARY KEY,
      event_id text NOT NULL UNIQUE REFERENCES events(id) ON DELETE CASCADE,
      title text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS event_chat_members (
      id text PRIMARY KEY,
      room_id text NOT NULL REFERENCES event_chat_rooms(id) ON DELETE CASCADE,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role text NOT NULL DEFAULT 'participant',
      joined_at timestamptz NOT NULL DEFAULT now(),
      removed_at timestamptz,
      muted_until timestamptz
    );
  `);
  await db.execute(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS chat_member_room_user_unique ON event_chat_members (room_id, user_id);`
  );

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS event_chat_messages (
      id text PRIMARY KEY,
      room_id text NOT NULL REFERENCES event_chat_rooms(id) ON DELETE CASCADE,
      sender_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      sender_display_name text NOT NULL,
      message_type text NOT NULL DEFAULT 'text',
      body text NOT NULL,
      deleted_at timestamptz,
      deleted_by text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS event_chat_reports (
      id text PRIMARY KEY,
      message_id text NOT NULL REFERENCES event_chat_messages(id) ON DELETE CASCADE,
      room_id text NOT NULL REFERENCES event_chat_rooms(id) ON DELETE CASCADE,
      reporter_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reason text NOT NULL,
      status text NOT NULL DEFAULT 'open',
      resolved_by text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS user_chat_blocks (
      id text PRIMARY KEY,
      blocker_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      blocked_user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS chat_block_pair_unique ON user_chat_blocks (blocker_id, blocked_user_id);`
  );

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS community_group_members (
      id text PRIMARY KEY,
      group_id text NOT NULL,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS comm_group_member_unique ON community_group_members (group_id, user_id);`
  );

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS community_posts (
      id text PRIMARY KEY,
      prompt_id text NOT NULL,
      group_id text NOT NULL,
      author_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      author_display_name text NOT NULL,
      author_city text NOT NULL,
      content text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS community_post_reactions (
      id text PRIMARY KEY,
      post_id text NOT NULL REFERENCES community_posts(id) ON DELETE CASCADE,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      reaction text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS comm_reaction_unique ON community_post_reactions (post_id, user_id, reaction);`
  );

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS meetup_proposals (
      id text PRIMARY KEY,
      city text NOT NULL,
      locality text NOT NULL,
      category text NOT NULL,
      title text NOT NULL,
      description text NOT NULL,
      preferred_date_range text NOT NULL,
      threshold integer NOT NULL DEFAULT 25,
      created_by text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS meetup_proposal_votes (
      id text PRIMARY KEY,
      proposal_id text NOT NULL REFERENCES meetup_proposals(id) ON DELETE CASCADE,
      user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.execute(
    sql`CREATE UNIQUE INDEX IF NOT EXISTS meetup_vote_unique ON meetup_proposal_votes (proposal_id, user_id);`
  );

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS notifications (
      id text PRIMARY KEY,
      user_id text REFERENCES users(id) ON DELETE CASCADE,
      audience text NOT NULL DEFAULT 'user',
      category text NOT NULL,
      title text NOT NULL,
      body text NOT NULL,
      link_href text,
      email_status text NOT NULL DEFAULT 'not_applicable',
      read_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS college_enquiries (
      id text PRIMARY KEY,
      institution_name text NOT NULL,
      contact_person text NOT NULL,
      work_email text NOT NULL,
      student_count_band text NOT NULL,
      city text NOT NULL,
      programme text NOT NULL,
      message text NOT NULL,
      status text NOT NULL DEFAULT 'received',
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS rate_limit_buckets (
      key text PRIMARY KEY,
      hits integer NOT NULL DEFAULT 1,
      reset_at timestamptz NOT NULL
    );
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id text PRIMARY KEY,
      actor_user_id text,
      actor_role text,
      action text NOT NULL,
      target_type text,
      target_id text,
      ip_address text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

export async function bootstrapDatabase(customDb?: AppDatabase): Promise<AppDatabase> {
  const db = customDb ?? getDb();
  if (bootstrappedDatabases.has(db)) {
    return db;
  }

  let promise = inFlightBootstraps.get(db);
  if (!promise) {
    promise = (async () => {
      await ensureSchemaStatements(db);

      for (const plan of CANONICAL_PLANS) {
        await db
          .insert(subscriptionPlans)
          .values(plan)
          .onConflictDoNothing({ target: subscriptionPlans.id });
      }

      for (const evt of INITIAL_EVENTS) {
        await db.insert(events).values(evt).onConflictDoNothing({ target: events.id });
        await db
          .insert(eventChatRooms)
          .values({
            id: `room-${evt.id}`,
            eventId: evt.id,
            title: `${evt.title} (${evt.dateLabel})`,
          })
          .onConflictDoNothing({ target: eventChatRooms.eventId });
      }

      for (const prop of INITIAL_MEETUP_SEEDS) {
        await db
          .insert(meetupProposals)
          .values(prop)
          .onConflictDoNothing({ target: meetupProposals.id });
      }

      // Optional private env bootstrap if OWNER_INITIAL_PASSWORD is supplied at deploy time.
      const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
      const ownerPhoneRaw = process.env.OWNER_PHONE?.trim();
      const ownerInitPassword = process.env.OWNER_INITIAL_PASSWORD;
      if (ownerEmail && ownerPhoneRaw && ownerInitPassword) {
        const existingOwner = await db
          .select({ id: users.id })
          .from(users)
          .where(eq(users.role, "owner"))
          .limit(1);
        if (existingOwner.length === 0) {
          const normalizedPhone = normalizePhoneNumber(ownerPhoneRaw);
          const now = new Date();
          await db
            .insert(users)
            .values({
              id: "owner-primary",
              role: "owner",
              fullName: "Vaibhaavi Bhanuse (Owner)",
              displayName: "VerbalRise Owner",
              email: ownerEmail,
              emailVerifiedAt: now,
              phone: normalizedPhone,
              phoneVerifiedAt: now,
              passwordHash: await hashPassword(ownerInitPassword),
              termsAcceptedAt: now,
              privacyAcceptedAt: now,
              city: "Bengaluru",
              ageRange: "25-30",
              roleStatus: "professional",
              fieldOrOccupation: "Platform Founder",
              twoFactorEnabled: false,
              status: "active",
            })
            .onConflictDoNothing();
        }
      }

      bootstrappedDatabases.add(db);
    })().finally(() => {
      inFlightBootstraps.delete(db);
    });
    inFlightBootstraps.set(db, promise);
  }

  await promise;
  return db;
}

export function resetBootstrapCache(): void {
  bootstrappedDatabases = new WeakSet<object>();
}
