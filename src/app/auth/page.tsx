"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  KeyRound,
  Mail,
  Phone,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { AGE_RANGES, POPULAR_CITIES, ROLE_STATUS_OPTIONS } from "@/data/onboarding";
import { RoleStatus } from "@/types/verbalrise";

type AuthTab = "register" | "login" | "verify" | "forgot";

function AuthPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialMode = searchParams.get("mode");
  const nextPath = searchParams.get("next") || "/app/dashboard";

  const { session, refreshWorkspace } = useApp();
  const { pushToast } = useToast();

  const [tab, setTab] = React.useState<AuthTab>(
    initialMode === "login"
      ? "login"
      : initialMode === "forgot"
      ? "forgot"
      : initialMode === "verify"
      ? "verify"
      : "register"
  );

  // Registration state
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [city, setCity] = React.useState("Bengaluru");
  const [ageRange, setAgeRange] = React.useState<string>(AGE_RANGES[1] ?? "21–23");
  const [roleStatus, setRoleStatus] = React.useState<RoleStatus>("student");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [acceptTerms, setAcceptTerms] = React.useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = React.useState(false);

  // Login state
  const [loginIdentifier, setLoginIdentifier] = React.useState("");
  const [loginPassword, setLoginPassword] = React.useState("");

  // Verification state
  const [verifyEmailTarget, setVerifyEmailTarget] = React.useState("");
  const [emailOtp, setEmailOtp] = React.useState("");
  const [verifyPhoneTarget, setVerifyPhoneTarget] = React.useState("");
  const [phoneOtp, setPhoneOtp] = React.useState("");
  const [emailDeliveryNotice, setEmailDeliveryNotice] = React.useState<string | null>(null);
  const [smsDeliveryNotice, setSmsDeliveryNotice] = React.useState<string | null>(null);
  const [devPreviewCodes, setDevPreviewCodes] = React.useState<{
    emailOtp?: string;
    phoneOtp?: string;
    resetOtp?: string;
  }>({});

  // Password reset state
  const [forgotEmail, setForgotEmail] = React.useState("");
  const [resetOtp, setResetOtp] = React.useState("");
  const [resetNewPw, setResetNewPw] = React.useState("");
  const [resetConfirmPw, setResetConfirmPw] = React.useState("");
  const [resetCodeSent, setResetCodeSent] = React.useState(false);

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (session && session.emailVerified) {
      if (session.role === "owner") {
        router.replace("/admin");
      } else {
        router.replace(nextPath);
      }
    }
  }, [session, router, nextPath]);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!acceptTerms || !acceptPrivacy) {
      setError("Please read and accept both the Terms of Service and Privacy Policy.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Password and Confirm Password must match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          password,
          confirmPassword,
          acceptTerms: true,
          acceptPrivacy: true,
          city,
          ageRange,
          roleStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Registration failed.");
        return;
      }

      setVerifyEmailTarget(json.email);
      setVerifyPhoneTarget(json.phone);
      setEmailDeliveryNotice(
        json.emailDelivery === "sent"
          ? `A 6-digit verification code and verification link were sent to ${json.email}.`
          : `Email OTP provider (RESEND_API_KEY / EMAIL_FROM) is not configured on this server yet, so no email was sent to your inbox. Use the temporary on-screen Email OTP shown below.`
      );
      setSmsDeliveryNotice(
        json.smsDelivery === "sent"
          ? `SMS OTP sent to ${json.phone}.`
          : `SMS OTP gateway (Twilio / SMS webhook) is not configured on this server yet, so no SMS was sent to your phone. Email verification alone unlocks sign-in, or use the on-screen Phone OTP below.`
      );
      setDevPreviewCodes({
        emailOtp: json.devEmailOtp,
        phoneOtp: json.devPhoneOtp,
      });
      setTab("verify");
      pushToast({
        tone: "success",
        title: "Account created — verify your email to continue",
      });
    } catch {
      setError("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyOtp(purpose: "email_verify" | "phone_verify") {
    setError(null);
    setSubmitting(true);
    try {
      const target = purpose === "email_verify" ? verifyEmailTarget : verifyPhoneTarget;
      const otp = purpose === "email_verify" ? emailOtp : phoneOtp;

      const res = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purpose, target, otp }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Verification failed.");
        return;
      }

      pushToast({
        tone: "success",
        title:
          purpose === "email_verify"
            ? "Email verified & signed in!"
            : "Mobile number verified!",
      });
      await refreshWorkspace();
      if (purpose === "email_verify") {
        router.push("/onboarding");
      }
    } catch {
      setError("Could not complete verification.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend(purpose: "email_verify" | "phone_verify") {
    setError(null);
    const target = purpose === "email_verify" ? verifyEmailTarget : verifyPhoneTarget;
    if (!target) {
      setError("Enter your email or mobile number first.");
      return;
    }

    const res = await fetch("/api/auth/verify", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose, target }),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Could not resend OTP.");
      return;
    }
    if (purpose === "email_verify") {
      setEmailDeliveryNotice(
        json.deliveryStatus === "sent"
          ? `A fresh 6-digit verification code and link were sent to ${target}.`
          : `Email OTP delivery (Resend) is not configured on this server yet — use the temporary on-screen verification code below.`
      );
    } else {
      setSmsDeliveryNotice(
        json.deliveryStatus === "sent"
          ? `Fresh SMS OTP sent to ${target}.`
          : `SMS OTP gateway is not configured on this server yet — use the temporary on-screen verification code below.`
      );
    }
    setDevPreviewCodes((prev) => ({
      ...prev,
      ...(purpose === "email_verify"
        ? { emailOtp: json.devPreviewCode }
        : { phoneOtp: json.devPreviewCode }),
    }));
    pushToast({ tone: "info", title: "Fresh verification OTP requested" });
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          identifier: loginIdentifier,
          password: loginPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.code === "EMAIL_UNVERIFIED") {
          setVerifyEmailTarget(loginIdentifier.includes("@") ? loginIdentifier : "");
          setTab("verify");
        }
        setError(json.error || "Sign in failed.");
        return;
      }

      await refreshWorkspace();
      if (json.requiresTwoFactor || json.user?.role === "owner") {
        router.push("/admin/login?step=2fa");
        return;
      }
      pushToast({ tone: "success", title: `Welcome back, ${json.user.displayName}` });
      router.push(nextPath);
    } catch {
      setError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not request password reset.");
        return;
      }
      setResetCodeSent(true);
      setDevPreviewCodes((p) => ({ ...p, resetOtp: json.devOtpCode }));
      pushToast({ tone: "info", title: "If registered, a reset code has been sent" });
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCompleteReset(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail,
          otp: resetOtp,
          newPassword: resetNewPw,
          confirmPassword: resetConfirmPw,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not reset password.");
        return;
      }
      pushToast({ tone: "success", title: "Password reset! Sign in cleanly now." });
      setLoginIdentifier(forgotEmail);
      setTab("login");
      setResetCodeSent(false);
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Security & Product Assurance */}
        <div className="lg:col-span-5 space-y-5">
          <Badge variant="teal">Verified VerbalRise Account</Badge>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#122138] leading-tight">
            Practice safely with private accounts &amp; real progression
          </h1>
          <p className="text-sm sm:text-base text-[#4B5A70] leading-relaxed">
            Create your account to unlock tailored practice roadmaps, observable voice-delivery feedback, real-world missions, verified subscriptions, and confirmed meetup cohort chats.
          </p>

          <Card className="bg-[#FAF8F4]">
            <CardContent className="p-5 space-y-3 text-xs text-[#4B5A70]">
              <p className="font-semibold text-[#122138] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#1C6E7D]" />
                Privacy &amp; Security Guarantees
              </p>
              <ul className="space-y-2 list-disc pl-4">
                <li>Cryptographically hashed passwords (scrypt) and signed HTTP-only sessions.</li>
                <li>Email and mobile numbers are strictly private and never exposed in public groups or cohort chats.</li>
                <li>Duplicate accounts on verified email or mobile numbers are blocked automatically.</li>
                <li>Login rate limiting protects accounts against automated credential stuffing.</li>
              </ul>
            </CardContent>
          </Card>

          <div className="flex flex-wrap gap-2">
            <Button
              variant={tab === "register" ? "primary" : "outline"}
              size="sm"
              onClick={() => {
                setError(null);
                setTab("register");
              }}
            >
              <UserPlus className="h-4 w-4" />
              Create Account
            </Button>
            <Button
              variant={tab === "login" ? "primary" : "outline"}
              size="sm"
              onClick={() => {
                setError(null);
                setTab("login");
              }}
            >
              <KeyRound className="h-4 w-4" />
              Sign In
            </Button>
            <Button
              variant={tab === "verify" ? "teal" : "outline"}
              size="sm"
              onClick={() => {
                setError(null);
                setTab("verify");
              }}
            >
              <Mail className="h-4 w-4" />
              Verify OTP
            </Button>
            <Button
              variant={tab === "forgot" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => {
                setError(null);
                setTab("forgot");
              }}
            >
              Forgot Password?
            </Button>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-7">
          {tab === "register" && (
            <Card>
              <CardHeader>
                <CardTitle>Create your VerbalRise account</CardTitle>
                <CardDescription>
                  Verify your email (and optional mobile OTP) immediately after registering to start your personal growth journey.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        Full Name *
                      </label>
                      <Input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g., Ananya Kulkarni"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        Email Address *
                      </label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        Mobile / Contact Number *
                      </label>
                      <Input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="10-digit mobile or +91..."
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        Age Range
                      </label>
                      <Select value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
                        {AGE_RANGES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        City
                      </label>
                      <Select value={city} onChange={(e) => setCity(e.target.value)}>
                        {POPULAR_CITIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        Current Stage
                      </label>
                      <Select
                        value={roleStatus}
                        onChange={(e) => setRoleStatus(e.target.value as RoleStatus)}
                      >
                        {ROLE_STATUS_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        Password * (min 8 chars, letters + digits)
                      </label>
                      <Input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create strong password"
                        required
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-[#122138] block mb-1">
                        Confirm Password *
                      </label>
                      <Input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 text-xs text-[#4B5A70]">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptTerms}
                        onChange={(e) => setAcceptTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#E46036]"
                      />
                      <span>
                        I agree to the{" "}
                        <Link href="/terms" className="text-[#1C6E7D] font-semibold hover:underline">
                          Terms of Service
                        </Link>
                        .
                      </span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptPrivacy}
                        onChange={(e) => setAcceptPrivacy(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#E46036]"
                      />
                      <span>
                        I acknowledge the{" "}
                        <Link href="/privacy" className="text-[#1C6E7D] font-semibold hover:underline">
                          Privacy Policy
                        </Link>
                        , including private voice-data handling rules.
                      </span>
                    </label>
                  </div>

                  {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}

                  <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                    {submitting ? "Creating Verified Account..." : "Register & Verify Account"}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}

          {tab === "login" && (
            <Card>
              <CardHeader>
                <CardTitle>Sign in to VerbalRise</CardTitle>
                <CardDescription>
                  Sign in using your verified email address or verified mobile number.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-[#122138] block mb-1">
                      Verified Email or Mobile Number
                    </label>
                    <Input
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="you@example.com or +919876543210"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#122138] block mb-1">
                      Password
                    </label>
                    <Input
                      type="password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      required
                    />
                  </div>
                  {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setTab("forgot")}
                      className="text-xs font-medium text-[#1C6E7D] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                    <Button type="submit" variant="primary" disabled={submitting}>
                      {submitting ? "Signing In..." : "Sign In"}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          )}

          {tab === "verify" && (
            <Card>
              <CardHeader>
                <CardTitle>Verify Email &amp; Mobile Number</CardTitle>
                <CardDescription>
                  Email verification unlocks login, practice workspaces, and checkout. Mobile OTP verification is also supported when SMS delivery is active.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {emailDeliveryNotice && (
                  <div className="rounded-xl border border-[#C6E2E6] bg-[#EAF4F5] p-3 text-xs text-[#145460]">
                    {emailDeliveryNotice}
                  </div>
                )}

                {(devPreviewCodes.emailOtp || devPreviewCodes.phoneOtp) && (
                  <div className="rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-3 text-xs text-[#9A5810] space-y-1">
                    <p className="font-semibold">
                      Temporary On-Screen Verification Code (Email/SMS provider not yet configured):
                    </p>
                    <p>
                      {devPreviewCodes.emailOtp && (
                        <>Email OTP: <code className="font-mono font-bold">{devPreviewCodes.emailOtp}</code></>
                      )}
                      {devPreviewCodes.emailOtp && devPreviewCodes.phoneOtp && " · "}
                      {devPreviewCodes.phoneOtp && (
                        <>Phone OTP: <code className="font-mono font-bold">{devPreviewCodes.phoneOtp}</code></>
                      )}
                    </p>
                  </div>
                )}

                {/* Email OTP Block */}
                <div className="rounded-2xl border border-[#E6E0D4] p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#122138] flex items-center gap-1.5">
                    <Mail className="h-4 w-4 text-[#1C6E7D]" />
                    Step 1: Verify Email OTP
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      type="email"
                      value={verifyEmailTarget}
                      onChange={(e) => setVerifyEmailTarget(e.target.value)}
                      placeholder="Registered email"
                    />
                    <Input
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value)}
                      placeholder="6-digit Email OTP"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      disabled={submitting}
                      onClick={() => handleVerifyOtp("email_verify")}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Verify Email &amp; Continue
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleResend("email_verify")}
                    >
                      Resend Email OTP
                    </Button>
                  </div>
                </div>

                {/* Mobile OTP Block */}
                <div className="rounded-2xl border border-[#E6E0D4] p-4 space-y-3">
                  <p className="text-xs font-semibold text-[#122138] flex items-center gap-1.5">
                    <Phone className="h-4 w-4 text-[#E46036]" />
                    Optional Mobile OTP Verification
                  </p>
                  {smsDeliveryNotice && (
                    <p className="text-[11px] text-[#69778B]">{smsDeliveryNotice}</p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      type="tel"
                      value={verifyPhoneTarget}
                      onChange={(e) => setVerifyPhoneTarget(e.target.value)}
                      placeholder="Mobile number (+91...)"
                    />
                    <Input
                      value={phoneOtp}
                      onChange={(e) => setPhoneOtp(e.target.value)}
                      placeholder="6-digit SMS OTP"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="teal"
                      size="sm"
                      disabled={submitting}
                      onClick={() => handleVerifyOtp("phone_verify")}
                    >
                      Verify Mobile OTP
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleResend("phone_verify")}
                    >
                      Resend SMS OTP
                    </Button>
                  </div>
                </div>

                {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
              </CardContent>
            </Card>
          )}

          {tab === "forgot" && (
            <Card>
              <CardHeader>
                <CardTitle>Reset your password</CardTitle>
                <CardDescription>
                  Request a password reset OTP/link for your registered email. Resetting invalidates all prior active sessions.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!resetCodeSent ? (
                  <form onSubmit={handleRequestReset} className="space-y-4">
                    <Input
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Enter your registered email"
                      required
                    />
                    {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                    <Button type="submit" variant="primary" disabled={submitting}>
                      Send Reset Code
                    </Button>
                  </form>
                ) : (
                  <form onSubmit={handleCompleteReset} className="space-y-4">
                    {devPreviewCodes.resetOtp && (
                      <p className="text-xs text-[#9A5810] bg-[#FDF5E9] p-2.5 rounded-lg">
                        Dev Reset Code: <code>{devPreviewCodes.resetOtp}</code>
                      </p>
                    )}
                    <Input
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value)}
                      placeholder="6-digit Reset OTP"
                      required
                    />
                    <Input
                      type="password"
                      value={resetNewPw}
                      onChange={(e) => setResetNewPw(e.target.value)}
                      placeholder="New password"
                      required
                    />
                    <Input
                      type="password"
                      value={resetConfirmPw}
                      onChange={(e) => setResetConfirmPw(e.target.value)}
                      placeholder="Confirm new password"
                      required
                    />
                    {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                    <Button type="submit" variant="primary" disabled={submitting}>
                      Update Password
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}

export default function AuthPage() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8F4] text-sm text-[#4B5A70]">
          Loading authentication...
        </div>
      }
    >
      <AuthPageInner />
    </React.Suspense>
  );
}
