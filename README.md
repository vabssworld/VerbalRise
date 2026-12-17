# VerbalRise — From practice to presence.

VerbalRise is a personalised confidence, communication, and real-world personal growth web application designed for college students (18–24), fresh graduates, early-career professionals, and institutional campus partners.

Instead of passive speaking tips, VerbalRise connects a continuous loop:
**Discover → Practise → Improve → Apply → Connect**.

---

## Key Features

- **Public Editorial Landing Page (`/`)**: Interactive Hero Journey preview (`Practice → Feedback → Real-world Action → Growth`), problem scenarios, 5-step VerbalRise method, live interface previews, featured practice scenarios, missions, city meetups, workshops, college partnerships, pilot pricing, and FAQ.
- **Local Profile & Demo Entry (`/auth`)**: Create local browser profiles, switch between saved profiles without insecure password storage, or jump straight into a pre-seeded sample workspace (`Aarav Verma — Sample Profile`).
- **5-Step Personalised Onboarding (`/onboarding`)**: Collects learner profile, multi-select growth goals, friction areas, baseline comfort slider (1–10), daily time budget, learning style, and commitment duration (`7`, `10`, or `30` days) to dynamically generate a distinct personalised roadmap.
- **User Dashboard (`/app/dashboard`)**: Collapsible desktop sidebar, mobile drawer, today's recommended simulation + mission, multi-day roadmap progress, weekly consistency, streak calculation, practice history, upcoming workshop bookings, local meetup progress, and community activity.
- **Interactive Practice Arena (`/app/practice`)**:
  - 12 multi-turn scenarios spanning all 9 core communication categories (`Interviews`, `Public Speaking`, `Everyday Conversations`, `Classroom and Group Discussions`, `Assertiveness`, `Leadership`, `Networking`, `Negotiation and Conflict Resolution`, `Spontaneous Questions`) across Beginner / Intermediate / Advanced levels.
  - Adaptive partner responses that react directly to the length, vagueness, questions, and concrete specifics in what the user writes.
  - Optional browser speech-to-text (`Web Speech API`) activated strictly on user action, with editable transcript and seamless manual fallback.
  - Deterministic rule-based coaching breakdown (`Demo Rule-Based Coach`) scoring Clarity, Structure, Relevance, and Specificity via `/api/coach`.
- **Personal Growth Missions (`/app/missions`)**: 10 real-world missions with daily & weekly adaptive challenges, completion criteria checkboxes, and mandatory reflection entries (>=20 characters) before XP is awarded.
- **Community & Peer Challenges (`/app/community`)**: Weekly prompt submissions, 4 sample peer cohorts, constructive reaction tags (`Helpful`, `Clear structure`, `Relatable`), and clearly tagged sample cohort leaderboard.
- **City Meetups & Demand Voting (`/app/events`)**: Multi-city discovery starting with Bengaluru, duplicate-safe vote/unvote toggles, progress bars toward interest thresholds, status shifts when thresholds are met, and a custom meetup proposal form.
- **Workshops, Simulated Bookings & VR Pilot Preview (`/app/workshops`)**: 6 curated workshops, capacity-enforced session selection, 3-step simulated booking modal, `My Activities` tab, and an honest preview of planned partner-enabled campus VR sessions.
- **Progress & Insights (`/app/progress`)**: Metrics derived exclusively from stored session logs and reflections, 7-day activity chart, skill-wise breakdowns, and explicit separation of self-reported confidence from measured text signals.
- **Pricing (`/pricing`) & Institutional Partnerships (`/for-colleges`)**: Editable single-source pilot pricing (`Free`, `₹99`, `₹149`, `₹249`) and validated college enquiry submission stored locally.
- **Settings & Portability (`/app/settings`)**: Editable profile and goals (regenerating the roadmap), notification/privacy toggles, JSON progress export, and demo data reset.

---

## Technology Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS v4 + locally bundled `@fontsource-variable` typography (`Plus Jakarta Sans`, `Inter`, `JetBrains Mono`)
- **UI Primitives & Icons:** Radix UI (`Dialog`, `Tabs`, `Slider`), `lucide-react`
- **Validation:** `zod`
- **Testing:** `vitest`

---

## Setup Instructions

```bash
# 1. Navigate into the project directory
cd verbalrise

# 2. Install dependencies
npm install

# 3. Optional: copy environment template if adding server credentials later
cp .env.example .env.local
```

### Commands

- **Run development server:**
  ```bash
  npm run dev
  ```
- **Run unit tests:**
  ```bash
  npm run test
  ```
- **Run TypeScript & lint checks:**
  ```bash
  npm run typecheck
  npm run lint
  ```
- **Build for production:**
  ```bash
  npm run build
  ```
- **Start production server:**
  ```bash
  npm run start
  ```

*(Note: `scripts/run-next.mjs` automatically checks whether native `@next/swc` bindings are allowed by Windows Application Control and seamlessly switches to `--webpack` with `@next/swc-wasm-nodejs` if native `.node` binaries are blocked.)*

---

## Demo-Mode Limitations

- **Local Persistence Only:** Profiles, plans, practice transcripts, mission reflections, meetup votes, simulated workshop bookings, and college enquiries are persisted in `localStorage` (`verbalrise_state_v1`). Clearing browser site data resets them.
- **Deterministic Rule-Based Coach:** Without a server-side `OPENAI_API_KEY` or `GEMINI_API_KEY`, coaching scores evaluate observable textual signals only (word count, transitions, fillers, specificity/examples, scenario keywords) and never claim to read vocal pitch, eye contact, or body language.
- **Simulated Bookings, Pricing & Meetups:** Workshop checkouts and pilot passes (`₹99` / `₹149` / `₹249`) do not process real payments. Reaching a city meetup vote threshold signals learner interest only, not a confirmed venue booking.
- **VR Experiences:** Highlighted purely as a planned, partner-enabled future feature for campus/workshop settings.

---

## Optional Future Integrations

See `.env.example` and `src/lib/integrations/providers.ts` for modular adapter boundaries:
- Real authentication (`AUTH_SECRET`, `AUTH_URL`)
- Database persistence (`DATABASE_URL`)
- Server-side AI coaching (`OPENAI_API_KEY` or `GEMINI_API_KEY`, consumed strictly inside `src/app/api/coach/route.ts`)
- Live payment checkout (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, or `STRIPE_SECRET_KEY`)
- Email & calendar notifications (`RESEND_API_KEY`, `CALENDAR_PROVIDER_TOKEN`)
