"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, ShieldAlert, ShieldCheck } from "lucide-react";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function OwnerSetupPage() {
  const router = useRouter();
  const { pushToast } = useToast();

  const [checking, setChecking] = React.useState(true);
  const [needsSetup, setNeedsSetup] = React.useState(false);
  const [bootstrapConfigured, setBootstrapConfigured] = React.useState(false);

  const [bootstrapToken, setBootstrapToken] = React.useState("");
  const [fullName, setFullName] = React.useState("Vaibhaavi Bhanuse");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");

  // Step 2: TOTP enrollment state
  const [qrDataUrl, setQrDataUrl] = React.useState<string | null>(null);
  const [base32Secret, setBase32Secret] = React.useState<string | null>(null);
  const [recoveryCodes, setRecoveryCodes] = React.useState<string[]>([]);
  const [totpCode, setTotpCode] = React.useState("");

  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetch("/api/admin/setup", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!json.needsSetup && json.databaseConfigured) {
          router.replace("/admin/login");
          return;
        }
        setNeedsSetup(Boolean(json.needsSetup));
        setBootstrapConfigured(Boolean(json.bootstrapTokenConfigured));
      })
      .finally(() => setChecking(false));
  }, [router]);

  async function handleInitialize(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bootstrapToken,
          fullName,
          email,
          phone,
          password,
          confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Owner setup failed.");
        return;
      }

      setQrDataUrl(json.qrDataUrl);
      setBase32Secret(json.base32Secret);
      setRecoveryCodes(json.recoveryCodes ?? []);
      pushToast({
        tone: "success",
        title: "Owner credentials saved — scan 2FA QR code to activate portal",
      });
    } catch {
      setError("Network error during owner setup.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleVerifyTotp(e: React.FormEvent) {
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
        setError(json.error || "Invalid authenticator code.");
        return;
      }
      pushToast({ tone: "success", title: "Owner 2FA verified!" });
      router.push("/admin");
    } catch {
      setError("Verification error.");
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF8F4] text-sm text-[#4B5A70]">
        Checking owner setup state...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] px-4 py-12">
      <div className="mx-auto max-w-xl space-y-6">
        <div className="flex items-center justify-between">
          <VerbalRiseLogo />
          <Badge variant="coral">Private Owner Bootstrap</Badge>
        </div>

        {!needsSetup ? (
          <Card>
            <CardContent className="p-8 text-center space-y-3 text-sm text-[#4B5A70]">
              <ShieldAlert className="h-8 w-8 text-[#E46036] mx-auto" />
              <p className="font-semibold text-[#122138]">
                Database configuration or setup state unavailable.
              </p>
              <p>Ensure DATABASE_URL is connected before running one-time owner initialization.</p>
            </CardContent>
          </Card>
        ) : !qrDataUrl ? (
          <Card>
            <CardHeader>
              <CardTitle>One-Time Private Owner Initialization</CardTitle>
              <CardDescription>
                This endpoint locks permanently once the owner account is initialized. Supply your private <code className="text-xs bg-[#F3EFE7] px-1 py-0.5 rounded">OWNER_BOOTSTRAP_TOKEN</code> from server environment variables.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!bootstrapConfigured && (
                <div className="mb-4 rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-3 text-xs text-[#9A5810]">
                  <strong>Server env required:</strong> Set <code>OWNER_BOOTSTRAP_TOKEN</code> (minimum 16 chars), <code>OWNER_EMAIL</code>, and <code>OWNER_PHONE</code> in your Vercel Project Environment Variables before submitting.
                </div>
              )}

              <form onSubmit={handleInitialize} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#122138] block mb-1">
                    Owner Bootstrap Token *
                  </label>
                  <Input
                    type="password"
                    value={bootstrapToken}
                    onChange={(e) => setBootstrapToken(e.target.value)}
                    placeholder="Private OWNER_BOOTSTRAP_TOKEN"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#122138] block mb-1">
                    Owner Full Name
                  </label>
                  <Input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#122138] block mb-1">
                      Authorised Owner Email *
                    </label>
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Authorised owner email"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#122138] block mb-1">
                      Authorised Owner Mobile *
                    </label>
                    <Input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit owner contact"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#122138] block mb-1">
                    Owner Password * (12+ chars, upper, lower, digit, symbol)
                  </label>
                  <Input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#122138] block mb-1">
                    Confirm Owner Password *
                  </label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                </div>
                {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                  <KeyRound className="h-4 w-4" />
                  {submitting ? "Initializing..." : "Initialize Owner & Generate 2FA"}
                </Button>
              </form>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <Badge variant="teal">Mandatory Step 2 · Enable 2FA</Badge>
              <CardTitle className="mt-2">Scan Two-Factor Authenticator QR</CardTitle>
              <CardDescription>
                Scan this QR in Google Authenticator / 1Password / Authy and save your recovery codes offline before continuing.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-col items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={qrDataUrl}
                  alt="Owner TOTP 2FA QR Code"
                  className="h-48 w-48 rounded-xl border border-[#E6E0D4] bg-white p-2"
                />
                {base32Secret && (
                  <p className="text-xs text-[#69778B] text-center">
                    Manual Key: <code className="font-mono text-[#122138]">{base32Secret}</code>
                  </p>
                )}
              </div>

              {recoveryCodes.length > 0 && (
                <div className="rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#9A5810]">
                    Save these 8 one-time emergency recovery codes securely (shown once):
                  </p>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-xs text-[#122138]">
                    {recoveryCodes.map((c) => (
                      <code key={c} className="rounded bg-white px-2 py-1 border border-[#E6E0D4]">
                        {c}
                      </code>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleVerifyTotp} className="space-y-3">
                <Input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value)}
                  placeholder="Enter 6-digit code from Authenticator app"
                  required
                />
                {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}
                <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting ? "Verifying..." : "Verify 2FA & Enter Owner Portal"}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        <p className="text-center text-xs text-[#69778B] flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-[#1C6E7D]" />
          Owner administration portal is hidden from regular users and requires password + TOTP 2FA.
        </p>
      </div>
    </div>
  );
}
