# VerbalRise — From Practice to Presence

Production-ready personalised communication, voice delivery coaching, real-world mission, and cohort community platform built for college students and early-career professionals.

## Core Capabilities

- **Verified User Authentication & Security**: Full name, email, and mobile registration with Terms/Privacy acceptance, cryptographic scrypt password hashing, HMAC-signed HTTP-only sessions, email/mobile OTP & link verification, duplicate verified-account blocking, email or verified-mobile login, password reset, per-IP and per-account rate limiting, and session revocation ("Log out all active sessions").
- **Private Owner Admin Portal (`/admin`)**: Separate TOTP 2FA-protected administration console isolated from regular user navigation (`role === "owner"` + RFC 6238 Authenticator verification). Initialized securely once at `/admin/setup` using server-side `OWNER_BOOTSTRAP_TOKEN` (no hardcoded passwords). Includes User Management, Payment & Manual UPI Reconciliation, MRR & Registration Analytics, Dynamic Plan Price/Quota Editor, Event & Cohort Creation, Chat Moderation Queue, Owner Notification Inbox, and Security Audit Logs.
- **Subscriptions & Honest UPI + Webhook Payments (`/pricing`, `/checkout`)**:
  - **Free (₹0)**, **Student Premium (₹199/month)**, and **Professional Premium (₹399/month)** enforced strictly server-side with side-by-side comparison table.
  - Uses official UPI ID (`vaibhaavibhanuse14@oksbi`) and preserved QR asset (`public/images/upi-qr.jpg`) during checkout only (owner contact details never appear on public user pages).
  - Submitting a UTR reference transitions orders to `pending_verification` — premium unlocks strictly upon owner verification or signed Razorpay webhook confirmation.
- **AI Voice Delivery Studio (`/app/practice`)**: Explicit user-triggered microphone permission flow with blocked-permission recovery guidance and seamless text-practice fallback. Captures Web Audio API telemetry (pace WPM, pauses, RMS volume consistency, pitch contour range, filler control) + AI Gateway/Gemini delivery feedback across 11 parameters, attempt-over-attempt progress comparison, private Vercel Blob storage, and permanent audio deletion controls.
- **Location-Based Events, Workshops & Automatic Group Chats (`/app/events`, `/app/workshops`)**: Searchable India city directory + interactive coordinate map view + optional near-me geolocation sorting, atomic PostgreSQL capacity enforcement, automatic waiting list promotion, and **single-room automatic event group chat** (SSE realtime updates, display-name-only participant privacy, organizer announcements, report & block controls).
- **Personal Growth & Insights (`/onboarding`, `/app/dashboard`, `/app/missions`, `/app/progress`, `/app/settings`)**: Multi-step onboarding generating tailored 7/10/30-day plans, interactive multi-turn simulations across 9 categories, 10 adaptive real-world missions, evidence-backed progress charts, JSON export, notification preferences, and account deletion requests.

## Tech Stack

- **Framework**: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4
- **Database**: PostgreSQL with Drizzle ORM (`drizzle-orm/node-postgres` + `pg`) and `@electric-sql/pglite` for real-SQL automated integration testing
- **Storage**: Vercel Blob (`access: "private"`) for consented voice recordings
- **AI**: Vercel AI SDK (`ai`) + Vercel AI Gateway (`google/gemini-2.5-flash`) with Gemini direct & deterministic rule-based acoustic fallback
- **Security & Infra**: Upstash Redis rate limiting (with Postgres sliding-window fallback), `otpauth` RFC 6238 TOTP 2FA, Resend email notifications

## Environment Variables

Configure these privately in `.env.local` for local development or Vercel Project Settings → Environment Variables:

- `DATABASE_URL` — PostgreSQL connection string (e.g., Neon Postgres from Vercel Marketplace)
- `AUTH_SECRET` — Minimum 16+ random characters for HMAC session signing & TOTP encryption
- `APP_URL` — Canonical deployment URL (`https://verbalrise.vercel.app`)
- `OWNER_EMAIL` — Owner admin account email
- `OWNER_PHONE` — Owner admin contact number
- `OWNER_BOOTSTRAP_TOKEN` — Private one-time token required at `/admin/setup` (or `OWNER_INITIAL_PASSWORD`)
- `BLOB_READ_WRITE_TOKEN` — Private Vercel Blob storage token
- `AI_GATEWAY_API_KEY` or `VERCEL_OIDC_TOKEN` / `GEMINI_API_KEY` — AI coaching & voice delivery model access
- `RESEND_API_KEY` & `EMAIL_FROM` — Email verification OTPs, billing updates, and owner alerts
- `SMS_OTP_WEBHOOK_URL` or `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_FROM_NUMBER` — Optional SMS OTP delivery
- `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` — Optional distributed Redis rate limiting
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Optional live payment gateway alongside UPI QR

## Development & Verification Commands

```bash
npm run dev
npm run typecheck
npm run test
npm run lint
npm run build
```

Push Drizzle schema to Postgres:

```bash
npx drizzle-kit push
```
