import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import * as OTPAuth from "otpauth";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppDatabase, setTestDb } from "@/db";
import { bootstrapDatabase, resetBootstrapCache } from "@/db/bootstrap";
import * as schema from "@/db/schema";

import { POST as registerRoute } from "@/app/api/auth/register/route";
import { POST as verifyRoute } from "@/app/api/auth/verify/route";
import { POST as loginRoute } from "@/app/api/auth/login/route";
import { POST as logoutRoute } from "@/app/api/auth/logout/route";
import { GET as sessionRoute } from "@/app/api/auth/session/route";
import { GET as settingsGetRoute, PATCH as settingsPatchRoute } from "@/app/api/settings/route";
import { POST as checkoutPostRoute, PATCH as checkoutPatchRoute } from "@/app/api/payments/checkout/route";
import { POST as voiceAnalyzeRoute } from "@/app/api/voice/analyze/route";
import { GET as communityGetRoute, POST as communityPostRoute } from "@/app/api/community/route";
import { GET as eventsGetRoute, POST as eventsPostRoute } from "@/app/api/events/route";
import { GET as chatGetRoute, POST as chatPostRoute } from "@/app/api/events/[eventId]/chat/route";
import { POST as adminSetupRoute } from "@/app/api/admin/setup/route";
import { POST as admin2faRoute } from "@/app/api/admin/2fa/route";
import { GET as adminOverviewRoute } from "@/app/api/admin/overview/route";
import { POST as adminPaymentsRoute } from "@/app/api/admin/payments/route";
import { POST as adminEventsRoute } from "@/app/api/admin/events/route";

function extractSetCookie(res: Response): string {
  const raw = res.headers.get("set-cookie");
  if (!raw) return "";
  return raw.split(";")[0] ?? "";
}

function makeJsonReq(
  url: string,
  method: string,
  body?: unknown,
  cookie?: string
): Request {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-forwarded-for": "203.0.113.10",
  };
  if (cookie) headers.cookie = cookie;
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("VerbalRise Full-Stack Security, Privacy, Billing & Event Chat Integration", () => {
  let pg: PGlite;
  let db: AppDatabase;

  let userACookie = "";
  let userBCookie = "";
  let userCCookie = "";
  let ownerCookie = "";
  let ownerBase32 = "";
  let userATxId = "";

  beforeAll(async () => {
    process.env.VITEST = "true";
    process.env.AUTH_SECRET = "test-suite-auth-secret-minimum-32-chars!!";
    process.env.OWNER_EMAIL = "vabssworld@gmail.com";
    process.env.OWNER_PHONE = "8424965552";
    process.env.OWNER_BOOTSTRAP_TOKEN = "bootstrap-token-for-automated-tests-only";

    pg = new PGlite();
    db = drizzle(pg, { schema }) as unknown as AppDatabase;
    resetBootstrapCache();
    setTestDb(db);
    await bootstrapDatabase(db);
  });

  afterAll(async () => {
    setTestDb(null);
    resetBootstrapCache();
    await pg.close();
  });

  it("registers users, enforces T&C, prevents duplicates, requires verification before login, and supports phone login", async () => {
    // Reject duplicate / missing T&C
    const badReg = await registerRoute(
      makeJsonReq("http://localhost/api/auth/register", "POST", {
        fullName: "Aarav Mehta",
        email: "aarav@example.com",
        phone: "9876543210",
        password: "Password123",
        confirmPassword: "Password123",
        acceptTerms: false,
        acceptPrivacy: true,
      })
    );
    expect(badReg.status).toBe(400);

    // Valid registration A
    const regA = await registerRoute(
      makeJsonReq("http://localhost/api/auth/register", "POST", {
        fullName: "Aarav Mehta",
        email: "aarav@example.com",
        phone: "9876543210",
        password: "Password123",
        confirmPassword: "Password123",
        acceptTerms: true,
        acceptPrivacy: true,
        city: "Bengaluru",
        roleStatus: "student",
      })
    );
    expect(regA.status).toBe(201);
    const regAJson = await regA.json();
    expect(regAJson.devEmailOtp).toMatch(/^\d{6}$/);
    expect(regAJson.devPhoneOtp).toMatch(/^\d{6}$/);

    // Unverified login blocked cleanly
    const unverifiedLogin = await loginRoute(
      makeJsonReq("http://localhost/api/auth/login", "POST", {
        identifier: "aarav@example.com",
        password: "Password123",
      })
    );
    expect(unverifiedLogin.status).toBe(403);

    // Verify email + phone OTPs
    const verifyEmailRes = await verifyRoute(
      makeJsonReq("http://localhost/api/auth/verify", "POST", {
        purpose: "email_verify",
        target: "aarav@example.com",
        otp: regAJson.devEmailOtp,
      })
    );
    expect(verifyEmailRes.status).toBe(200);
    userACookie = extractSetCookie(verifyEmailRes);
    expect(userACookie).toContain("vr_session=");

    const verifyPhoneRes = await verifyRoute(
      makeJsonReq("http://localhost/api/auth/verify", "POST", {
        purpose: "phone_verify",
        target: "+919876543210",
        otp: regAJson.devPhoneOtp,
      })
    );
    expect(verifyPhoneRes.status).toBe(200);

    // Duplicate registration rejected on verified email or mobile
    const dupRes = await registerRoute(
      makeJsonReq("http://localhost/api/auth/register", "POST", {
        fullName: "Imposter Account",
        email: "different@example.com",
        phone: "+91 98765 43210",
        password: "Password123",
        confirmPassword: "Password123",
        acceptTerms: true,
        acceptPrivacy: true,
      })
    );
    expect(dupRes.status).toBe(409);

    // Login using verified phone number works cleanly
    const phoneLogin = await loginRoute(
      makeJsonReq("http://localhost/api/auth/login", "POST", {
        identifier: "9876543210",
        password: "Password123",
      })
    );
    expect(phoneLogin.status).toBe(200);
    userACookie = extractSetCookie(phoneLogin);

    // Register & verify User B and User C
    for (const u of [
      {
        fullName: "Diya Nair",
        email: "diya@example.com",
        phone: "9820011223",
        assign: (c: string) => {
          userBCookie = c;
        },
      },
      {
        fullName: "Rohan Sharma",
        email: "rohan@example.com",
        phone: "9811122334",
        assign: (c: string) => {
          userCCookie = c;
        },
      },
    ]) {
      const reg = await registerRoute(
        makeJsonReq("http://localhost/api/auth/register", "POST", {
          fullName: u.fullName,
          email: u.email,
          phone: u.phone,
          password: "Password123",
          confirmPassword: "Password123",
          acceptTerms: true,
          acceptPrivacy: true,
        })
      );
      const rj = await reg.json();
      const ver = await verifyRoute(
        makeJsonReq("http://localhost/api/auth/verify", "POST", {
          purpose: "email_verify",
          target: u.email,
          otp: rj.devEmailOtp,
        })
      );
      u.assign(extractSetCookie(ver));
    }
  });

  it("bootstraps single private owner account, enforces TOTP 2FA & blocks non-owners from /api/admin", async () => {
    // Non-owner rejected with 403
    const nonOwnerRes = await adminOverviewRoute(
      makeJsonReq("http://localhost/api/admin/overview", "GET", undefined, userACookie)
    );
    expect(nonOwnerRes.status).toBe(403);

    // Anonymous rejected with 401
    const anonRes = await adminOverviewRoute(
      makeJsonReq("http://localhost/api/admin/overview", "GET")
    );
    expect(anonRes.status).toBe(401);

    // Owner setup succeeds once
    const setupRes = await adminSetupRoute(
      makeJsonReq("http://localhost/api/admin/setup", "POST", {
        bootstrapToken: "bootstrap-token-for-automated-tests-only",
        email: "vabssworld@gmail.com",
        phone: "8424965552",
        fullName: "Vaibhaavi Bhanuse",
        password: "OwnerStrongPassword!99",
        confirmPassword: "OwnerStrongPassword!99",
      })
    );
    expect(setupRes.status).toBe(201);
    ownerCookie = extractSetCookie(setupRes);
    const setupJson = await setupRes.json();
    ownerBase32 = setupJson.base32Secret;
    expect(setupJson.recoveryCodes).toHaveLength(8);

    // Second setup attempt blocked forever
    const secondSetup = await adminSetupRoute(
      makeJsonReq("http://localhost/api/admin/setup", "POST", {
        bootstrapToken: "bootstrap-token-for-automated-tests-only",
        email: "vabssworld@gmail.com",
        phone: "8424965552",
        password: "OwnerStrongPassword!99",
        confirmPassword: "OwnerStrongPassword!99",
      })
    );
    expect(secondSetup.status).toBe(409);

    // Before 2FA verification, owner portal overview rejects with 403 OWNER_2FA_REQUIRED
    const pre2fa = await adminOverviewRoute(
      makeJsonReq("http://localhost/api/admin/overview", "GET", undefined, ownerCookie)
    );
    expect(pre2fa.status).toBe(403);

    // Verify real RFC 6238 TOTP code
    const totp = new OTPAuth.TOTP({
      issuer: "VerbalRise Admin",
      algorithm: "SHA1",
      digits: 6,
      period: 30,
      secret: OTPAuth.Secret.fromBase32(ownerBase32),
    });
    const verify2fa = await admin2faRoute(
      makeJsonReq(
        "http://localhost/api/admin/2fa",
        "POST",
        { action: "verify", code: totp.generate() },
        ownerCookie
      )
    );
    expect(verify2fa.status).toBe(200);

    // Now owner overview succeeds and receives new-registration alerts + full user list
    const okOverview = await adminOverviewRoute(
      makeJsonReq("http://localhost/api/admin/overview", "GET", undefined, ownerCookie)
    );
    expect(okOverview.status).toBe(200);
    const overviewJson = await okOverview.json();
    expect(overviewJson.metrics.totalUsers).toBe(3);
    expect(overviewJson.notifications.length).toBeGreaterThanOrEqual(1);
  });

  it("enforces privacy isolation, prevents payment IDOR & spoofing, reconciles UPI cleanly, and enforces Free vs Premium voice limits", async () => {
    // User A creates community post; verify public feed hides email/phone completely
    const postRes = await communityPostRoute(
      makeJsonReq(
        "http://localhost/api/community",
        "POST",
        {
          action: "create-post",
          promptId: "prompt-weekly-1",
          groupId: "group-interviews",
          content:
            "Practising crisp two-sentence project summaries really cut down my interview nervousness this week.",
        },
        userACookie
      )
    );
    expect(postRes.status).toBe(201);

    const feedRes = await communityGetRoute(
      makeJsonReq("http://localhost/api/community", "GET", undefined, userBCookie)
    );
    const feedText = await feedRes.text();
    expect(feedText).not.toContain("aarav@example.com");
    expect(feedText).not.toContain("9876543210");
    expect(feedText).toContain("Aarav M.");

    // User A updates own settings; User B only ever reads User B settings
    const patchA = await settingsPatchRoute(
      makeJsonReq(
        "http://localhost/api/settings",
        "PATCH",
        { city: "Mumbai", fieldOrOccupation: "Computer Engineering" },
        userACookie
      )
    );
    expect(patchA.status).toBe(200);
    const getB = await settingsGetRoute(
      makeJsonReq("http://localhost/api/settings", "GET", undefined, userBCookie)
    );
    const bJson = await getB.json();
    expect(bJson.profile.email).toBe("diya@example.com");
    expect(bJson.profile.city).not.toBe("Mumbai");

    // User A initiates Student Premium UPI checkout
    const initRes = await checkoutPostRoute(
      makeJsonReq(
        "http://localhost/api/payments/checkout",
        "POST",
        { planId: "student-premium", paymentMethod: "upi_qr" },
        userACookie
      )
    );
    expect(initRes.status).toBe(201);
    const initJson = await initRes.json();
    expect(initJson.upiId).toBe("vaibhaavibhanuse14@oksbi");
    expect(initJson.qrImagePath).toBe("/images/upi-qr.jpg");
    expect(initJson.plan.priceInr).toBe(199);
    userATxId = initJson.transactionId;

    // IDOR check: User B cannot submit UTR on User A's transaction
    const idorPay = await checkoutPatchRoute(
      makeJsonReq(
        "http://localhost/api/payments/checkout",
        "PATCH",
        { transactionId: userATxId, upiTransactionRef: "UTR9988776655" },
        userBCookie
      )
    );
    expect(idorPay.status).toBe(404);

    // User A submits UTR -> stays pending_verification (NOT active premium yet!)
    const submitUtr = await checkoutPatchRoute(
      makeJsonReq(
        "http://localhost/api/payments/checkout",
        "PATCH",
        { transactionId: userATxId, upiTransactionRef: "UTR1234567890" },
        userACookie
      )
    );
    expect(submitUtr.status).toBe(200);
    const submitJson = await submitUtr.json();
    expect(submitJson.status).toBe("pending_verification");

    // Confirm plan is STILL Free before owner verification
    const sessBefore = await sessionRoute(
      makeJsonReq("http://localhost/api/auth/session", "GET", undefined, userACookie)
    );
    const sessBeforeJson = await sessBefore.json();
    expect(sessBeforeJson.session.planId).toBe("free");

    // Voice limit check: Free user gets 2/month; 3rd hits backend 402
    for (let i = 1; i <= 2; i++) {
      const vRes = await voiceAnalyzeRoute(
        makeJsonReq(
          "http://localhost/api/voice/analyze",
          "POST",
          {
            scenarioId: "scenario-professor-feasibility",
            transcript:
              "For example, in our campus prototype we measured baseline API latency and lowered response time because users dropped off.",
            confirmVoiceConsent: true,
            telemetry: {
              durationSeconds: 18,
              rmsMeanDb: -18.2,
              rmsStdDevDb: 3.8,
              pitchMeanHz: 145,
              pitchRangeHz: 52,
              voicedFrameRatio: 0.72,
              pauseCount: 2,
              avgPauseMs: 520,
              longestPauseMs: 780,
              measurementSource: "web-audio+transcript",
            },
          },
          userACookie
        )
      );
      expect(vRes.status).toBe(200);
      const vj = await vRes.json();
      expect(vj.analysis.analysisTier).toBe("basic");
      expect(vj.analysis.overallScore).toBeGreaterThan(30);
    }

    const thirdFreeVoice = await voiceAnalyzeRoute(
      makeJsonReq(
        "http://localhost/api/voice/analyze",
        "POST",
        {
          scenarioId: "scenario-professor-feasibility",
          transcript: "Another spoken attempt that exceeds free monthly quota.",
          confirmVoiceConsent: true,
          telemetry: { durationSeconds: 15 },
        },
        userACookie
      )
    );
    expect(thirdFreeVoice.status).toBe(402);

    // Non-owner cannot self-verify payment
    const spoofVerify = await adminPaymentsRoute(
      makeJsonReq(
        "http://localhost/api/admin/payments",
        "POST",
        { transactionId: userATxId, decision: "verify" },
        userACookie
      )
    );
    expect(spoofVerify.status).toBe(403);

    // Owner reconciles payment -> activates Student Premium & advanced voice comparison
    const ownerVerify = await adminPaymentsRoute(
      makeJsonReq(
        "http://localhost/api/admin/payments",
        "POST",
        { transactionId: userATxId, decision: "verify", note: "Bank credit matched" },
        ownerCookie
      )
    );
    expect(ownerVerify.status).toBe(200);

    const thirdPremiumVoice = await voiceAnalyzeRoute(
      makeJsonReq(
        "http://localhost/api/voice/analyze",
        "POST",
        {
          scenarioId: "scenario-professor-feasibility",
          transcript:
            "First, the technical core works smoothly. For example, our benchmark halved onboarding wait time, so we recommend a staged rollout.",
          confirmVoiceConsent: true,
          telemetry: {
            durationSeconds: 14,
            rmsStdDevDb: 3.1,
            pitchRangeHz: 60,
            voicedFrameRatio: 0.78,
            pauseCount: 2,
            avgPauseMs: 480,
            longestPauseMs: 690,
            measurementSource: "web-audio+transcript",
          },
        },
        userACookie
      )
    );
    expect(thirdPremiumVoice.status).toBe(200);
    const premJson = await thirdPremiumVoice.json();
    expect(premJson.analysis.analysisTier).toBe("advanced");
    expect(premJson.analysis.attemptNumber).toBe(3);
    expect(premJson.analysis.comparison?.previousAttemptNumber).toBe(2);
  });

  it("enforces atomic seat capacity, automatic waitlist promotion, and strict single-room cohort chat permissions", async () => {
    const createEvt = await adminEventsRoute(
      makeJsonReq(
        "http://localhost/api/admin/events",
        "POST",
        {
          title: "Bengaluru Tight Cohort Cap Test",
          description: "Focused 2-seat confidence sprint to test capacity & group chat sync.",
          category: "Confidence meetups",
          eventType: "cohort",
          format: "in_person",
          city: "Bengaluru",
          locality: "Koramangala",
          venueAddress: "Koramangala Learning Loft",
          latitude: 12.9352,
          longitude: 77.6245,
          hostName: "VerbalRise",
          skillFocus: "Assertiveness",
          startAt: new Date(Date.now() + 7 * 86400 * 1000).toISOString(),
          endAt: new Date(Date.now() + 7 * 86400 * 1000 + 3600 * 1000).toISOString(),
          dateLabel: "Sat, 2 Jan 2027",
          timeLabel: "11:00 AM IST",
          capacity: 2,
          priceInr: 0,
        },
        ownerCookie
      )
    );
    expect(createEvt.status).toBe(201);
    const { event: createdEvt } = await createEvt.json();

    // User A books -> confirmed (#1)
    const bookA = await eventsPostRoute(
      makeJsonReq(
        "http://localhost/api/events",
        "POST",
        { action: "book", eventId: createdEvt.id },
        userACookie
      )
    );
    expect(bookA.status).toBe(201);
    const bookAJson = await bookA.json();
    expect(bookAJson.status).toBe("confirmed");

    // User B books -> confirmed (#2) -> joins SAME room
    const bookB = await eventsPostRoute(
      makeJsonReq(
        "http://localhost/api/events",
        "POST",
        { action: "book", eventId: createdEvt.id },
        userBCookie
      )
    );
    const bookBJson = await bookB.json();
    expect(bookBJson.status).toBe("confirmed");
    expect(bookBJson.roomId).toBe(bookAJson.roomId);

    // User C tries to book -> waitlisted (#1), capacity strictly capped at 2!
    const bookC = await eventsPostRoute(
      makeJsonReq(
        "http://localhost/api/events",
        "POST",
        { action: "book", eventId: createdEvt.id },
        userCCookie
      )
    );
    const bookCJson = await bookC.json();
    expect(bookCJson.status).toBe("waitlisted");
    expect(bookCJson.waitlistPosition).toBe(1);

    const listEvts = await eventsGetRoute(
      makeJsonReq("http://localhost/api/events", "GET", undefined, userCCookie)
    );
    const listJson = await listEvts.json();
    const targetEvt = listJson.events.find((e: { id: string }) => e.id === createdEvt.id);
    expect(targetEvt.bookedCount).toBe(2);
    expect(targetEvt.seatsRemaining).toBe(0);

    // Unauthorized User C (waitlisted, not confirmed) CANNOT read or post in group chat
    const unauthChatGet = await chatGetRoute(
      makeJsonReq(`http://localhost/api/events/${createdEvt.id}/chat`, "GET", undefined, userCCookie),
      { params: Promise.resolve({ eventId: createdEvt.id }) }
    );
    expect(unauthChatGet.status).toBe(403);

    // User A posts inside shared cohort chat -> User B sees it, ZERO private emails/phones exposed!
    const sendChatA = await chatPostRoute(
      makeJsonReq(
        `http://localhost/api/events/${createdEvt.id}/chat`,
        "POST",
        { action: "message", body: "Looking forward to practising Saturday morning!" },
        userACookie
      ),
      { params: Promise.resolve({ eventId: createdEvt.id }) }
    );
    expect(sendChatA.status).toBe(201);

    const chatB = await chatGetRoute(
      makeJsonReq(`http://localhost/api/events/${createdEvt.id}/chat`, "GET", undefined, userBCookie),
      { params: Promise.resolve({ eventId: createdEvt.id }) }
    );
    expect(chatB.status).toBe(200);
    const chatBText = await chatB.text();
    expect(chatBText).toContain("Looking forward to practising Saturday morning!");
    expect(chatBText).not.toContain("aarav@example.com");
    expect(chatBText).not.toContain("9876543210");

    // User A cancels -> User C automatically promoted from waitlist & enters SAME chat; User A loses access!
    const cancelA = await eventsPostRoute(
      makeJsonReq(
        "http://localhost/api/events",
        "POST",
        { action: "cancel", eventId: createdEvt.id },
        userACookie
      )
    );
    expect(cancelA.status).toBe(200);

    const revokedChatA = await chatGetRoute(
      makeJsonReq(`http://localhost/api/events/${createdEvt.id}/chat`, "GET", undefined, userACookie),
      { params: Promise.resolve({ eventId: createdEvt.id }) }
    );
    expect(revokedChatA.status).toBe(403);

    const promotedChatC = await chatGetRoute(
      makeJsonReq(`http://localhost/api/events/${createdEvt.id}/chat`, "GET", undefined, userCCookie),
      { params: Promise.resolve({ eventId: createdEvt.id }) }
    );
    expect(promotedChatC.status).toBe(200);

    // Logout revokes session cleanly
    await logoutRoute(
      makeJsonReq("http://localhost/api/auth/logout", "POST", { allSessions: true }, userBCookie)
    );
    const postLogoutGet = await settingsGetRoute(
      makeJsonReq("http://localhost/api/settings", "GET", undefined, userBCookie)
    );
    expect(postLogoutGet.status).toBe(401);
  });
});
