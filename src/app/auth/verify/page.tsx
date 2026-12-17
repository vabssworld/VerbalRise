"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

function VerifyLinkInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const purpose = (params.get("purpose") ?? "email_verify") as
    | "email_verify"
    | "phone_verify";
  const { refreshWorkspace } = useApp();

  const [state, setState] = React.useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = React.useState(
    token ? "Verifying link..." : "Missing verification token in link."
  );

  React.useEffect(() => {
    if (!token) {
      return;
    }

    fetch("/api/auth/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ purpose, linkToken: token }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) {
          setState("error");
          setMessage(json.error || "Invalid or expired verification link.");
          return;
        }
        await refreshWorkspace();
        setState("success");
        setMessage("Your email address is verified! Redirecting you now...");
        setTimeout(() => router.push("/onboarding"), 1200);
      })
      .catch(() => {
        setState("error");
        setMessage("Network error verifying link.");
      });
  }, [token, purpose, refreshWorkspace, router]);

  return (
    <Card className="max-w-lg mx-auto my-14">
      <CardContent className="p-8 text-center space-y-4">
        {state === "loading" && (
          <p className="text-sm text-[#4B5A70]">Completing verification...</p>
        )}
        {state === "success" && (
          <>
            <CheckCircle2 className="h-12 w-12 text-[#267355] mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#122138]">
              Email Verified
            </h1>
            <p className="text-sm text-[#4B5A70]">{message}</p>
            <Link href="/onboarding">
              <Button variant="primary">Continue to Onboarding</Button>
            </Link>
          </>
        )}
        {state === "error" && (
          <>
            <XCircle className="h-12 w-12 text-[#C0362C] mx-auto" />
            <h1 className="font-display text-2xl font-bold text-[#122138]">
              Verification Issue
            </h1>
            <p className="text-sm text-[#4B5A70]">{message}</p>
            <Link href="/auth?mode=verify">
              <Button variant="outline">Enter OTP Manually</Button>
            </Link>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function VerifyLinkPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <main className="flex-1 px-4">
        <React.Suspense fallback={null}>
          <VerifyLinkInner />
        </React.Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
