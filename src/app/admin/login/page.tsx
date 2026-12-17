"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { KeyRound, ShieldCheck } from "lucide-react";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

function AdminLoginInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { refreshWorkspace } = useApp();
  const { pushToast } = useToast();

  const [step, setStep] = React.useState<"password" | "enroll" | "verify-2fa">(
    params.get("step") === "2fa" ? "verify-2fa" : "password"
  );
  const [needsSetup, setNeedsSetup] = React.useState(false);

  const [identifier, setIdentifier] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [totpCode, setTotpCode] = React.useState("");
  const [enrollData, setEnrollData] = React.useState<{
    qrDataUrl: string;
    base32Secret: string;
    recoveryCodes: string[];
  } | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/admin/setup", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => setNeedsSetup(Boolean(json.needsSetup)))
      .catch(() => undefined);
  }, []);

  async function handleBeginEnroll() {
    const res = await fetch("/api/admin/2fa", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "begin-enroll" }),
    });
    if (res.ok) {
      setEnrollData(await res.json());
      setStep("enroll");
    }
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Sign in failed.");
        return;
      }
      if (json.user?.role !== "owner") {
        setError("Access denied: this login route is restricted to the VerbalRise platform owner.");
        return;
      }
      await refreshWorkspace();
      if (json.mustEnrollTwoFactor) {
        await handleBeginEnroll();
      } else {
        setStep("verify-2fa");
      }
    } catch {
      setError("Network error.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerify2fa(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", code: totpCode }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Invalid 2FA code.");
        return;
      }
      await refreshWorkspace();
      pushToast({ tone: "success", title: "Owner session verified" });
      router.push("/admin");
    } catch {
      setError("Network error verifying 2FA.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] px-4 py-12">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <VerbalRiseLogo />
          <Badge variant="coral">Owner Access Only</Badge>
        </div>

        {needsSetup && (
          <div className="rounded-xl border border-[#C6E2E6] bg-[#EAF4F5] p-3.5 text-xs text-[#145460] flex items-center justify-between gap-2">
            <span>Owner account is not initialized yet.</span>
            <Link href="/admin/setup">
              <Button size="sm" variant="teal">
                Run One-Time Setup
              </Button>
            </Link>
          </div>
        )}

        {step === "password" && (
          <Card>
            <CardHeader>
              <CardTitle>Private Owner Sign In</CardTitle>
              <CardDescription>
                Step 1 of 2: Authenticate with your owner credentials before two-factor challenge.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <Input
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Owner email or contact number"
                  required
                />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Owner password"
                  required
                />
                {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                  <KeyRound className="h-4 w-4" />
                  {submitting ? "Checking..." : "Continue to 2FA Verification"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === "enroll" && enrollData && (
          <Card>
            <CardHeader>
              <CardTitle>Enroll Owner Authenticator 2FA</CardTitle>
              <CardDescription>
                Scan QR code cleanly and store recovery codes before accessing admin operations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={enrollData.qrDataUrl}
                alt="2FA QR Code"
                className="h-44 w-44 mx-auto border border-[#E6E0D4] rounded-xl p-2 bg-white"
              />
              <p className="text-[11px] text-center text-[#69778B]">
                Manual secret: <code>{enrollData.base32Secret}</code>
              </p>
              <div className="grid grid-cols-2 gap-1 font-mono text-[11px] bg-[#FDF5E9] p-3 rounded-xl">
                {enrollData.recoveryCodes.map((c) => (
                  <code key={c}>{c}</code>
                ))}
              </div>
              <form onSubmit={handleVerify2fa} className="space-y-3">
                <Input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="6-digit Authenticator code"
                  required
                />
                {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                <Button type="submit" variant="primary" className="w-full">
                  Verify &amp; Enter Dashboard
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === "verify-2fa" && (
          <Card>
            <CardHeader>
              <CardTitle>Two-Factor Authentication</CardTitle>
              <CardDescription>
                Step 2 of 2: Enter your 6-digit Authenticator TOTP code (or one-time recovery code).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleVerify2fa} className="space-y-4">
                <Input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="6-digit code or XXXX-XXXX recovery code"
                  required
                />
                {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                  <ShieldCheck className="h-4 w-4" />
                  {submitting ? "Verifying 2FA..." : "Unlock Owner Dashboard"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-sm">Loading...</div>}>
      <AdminLoginInner />
    </React.Suspense>
  );
}
