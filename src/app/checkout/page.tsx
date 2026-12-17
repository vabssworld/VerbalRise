"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Clock,
  Copy,
  Info,
  QrCode,
  ShieldCheck,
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { formatCurrencyINR, formatShortDate } from "@/lib/utils";

interface InitiatedCheckout {
  transactionId: string;
  plan: {
    id: string;
    name: string;
    priceInr: number;
    durationDays: number;
  };
  upiId: string;
  qrImagePath: string;
  upiDeepLink: string;
}

interface PaymentHistoryItem {
  id: string;
  planId: string;
  amountInr: number;
  upiTransactionRef: string | null;
  status: string;
  createdAt: string;
  notes: string | null;
}

function CheckoutInner() {
  const searchParams = useSearchParams();
  const planIdParam = searchParams.get("plan") || "student-premium";
  const { hydrated, session, refreshWorkspace } = useApp();
  const { pushToast } = useToast();

  const [checkout, setCheckout] = React.useState<InitiatedCheckout | null>(null);
  const [utrRef, setUtrRef] = React.useState("");
  const [payerNote, setPayerNote] = React.useState("");
  const [submittedState, setSubmittedState] = React.useState<{
    transactionId: string;
    utr: string;
  } | null>(null);
  const [history, setHistory] = React.useState<PaymentHistoryItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadHistory = React.useCallback(async () => {
    const res = await fetch("/api/payments/checkout", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      setHistory(json.transactions ?? []);
    }
  }, []);

  React.useEffect(() => {
    if (!session) return;
    let active = true;
    fetch("/api/payments/checkout", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json) setHistory(json.transactions ?? []);
      });
    return () => {
      active = false;
    };
  }, [session]);

  async function handleStartUpiOrder() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: planIdParam,
          paymentMethod: "upi_qr",
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not start payment session.");
        return;
      }
      setCheckout(json);
      await loadHistory();
    } catch {
      setError("Network error starting checkout.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmitUtr(e: React.FormEvent) {
    e.preventDefault();
    if (!checkout) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          transactionId: checkout.transactionId,
          upiTransactionRef: utrRef,
          payerNote,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not submit UPI reference.");
        return;
      }

      setSubmittedState({
        transactionId: checkout.transactionId,
        utr: json.upiTransactionRef,
      });
      await loadHistory();
      await refreshWorkspace();
      pushToast({
        tone: "info",
        title: "Reference queued for verification",
        description: "Your subscription unlocks immediately once payment is verified.",
      });
    } catch {
      setError("Network error submitting payment reference.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopyUpi(upi: string) {
    await navigator.clipboard?.writeText(upi);
    pushToast({ tone: "success", title: "UPI ID copied" });
  }

  if (!hydrated) {
    return (
      <div className="p-8 text-center text-sm text-[#4B5A70]">
        Loading checkout...
      </div>
    );
  }

  if (!session) {
    return (
      <Card className="max-w-lg mx-auto my-12">
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-[#122138]">
            Sign in before checkout
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Payments and subscriptions are tied strictly to your verified VerbalRise account.
          </p>
          <Link href={`/auth?mode=login&next=${encodeURIComponent(`/checkout?plan=${planIdParam}`)}`}>
            <Button variant="primary">Sign In / Register</Button>
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="space-y-2">
        <Badge variant="coral">Subscription Checkout</Badge>
        <h1 className="font-display text-3xl font-bold text-[#122138]">
          Complete UPI payment &amp; reference verification
        </h1>
        <p className="text-sm text-[#4B5A70]">
          Selecting <strong>{planIdParam}</strong> for account{" "}
          <span className="font-medium text-[#122138]">{session.displayName}</span>.
        </p>
      </div>

      {!checkout && !submittedState && (
        <Card>
          <CardHeader>
            <CardTitle>Generate Official UPI Payment Order</CardTitle>
            <CardDescription>
              Create a trackable order tied to your account before scanning the VerbalRise UPI QR code.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-[#C6E2E6] bg-[#EAF4F5] p-3.5 text-xs text-[#145460] flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Note: Your UPI app displays the official payee name during confirmation. Membership activates only after UTR reconciliation or verified gateway settlement — we never claim instant fake verification.
              </span>
            </div>

            {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}

            <Button
              type="button"
              variant="primary"
              disabled={loading}
              onClick={handleStartUpiOrder}
            >
              <QrCode className="h-4 w-4" />
              {loading ? "Preparing Checkout..." : "Continue to UPI QR Checkout"}
            </Button>
          </CardContent>
        </Card>
      )}

      {checkout && !submittedState && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Left: Preserved Official QR */}
          <Card className="md:col-span-5">
            <CardHeader>
              <Badge variant="teal">Step 1 · Scan &amp; Pay</Badge>
              <CardTitle className="mt-2">
                {checkout.plan.name} · {formatCurrencyINR(checkout.plan.priceInr)}
              </CardTitle>
              <CardDescription>Order ID: {checkout.transactionId}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-center">
              <div className="mx-auto max-w-[260px] rounded-2xl border border-[#E6E0D4] bg-white p-3 shadow-xs">
                {/* Preserve exact uploaded UPI QR asset verbatim */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={checkout.qrImagePath}
                  alt="Scan to pay VerbalRise via any UPI app"
                  className="w-full h-auto rounded-xl"
                />
              </div>

              <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3 flex items-center justify-between gap-2 text-xs">
                <div className="text-left">
                  <p className="text-[#69778B]">Official UPI ID</p>
                  <p className="font-mono font-semibold text-[#122138]">
                    {checkout.upiId}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handleCopyUpi(checkout.upiId)}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </div>

              <a
                href={checkout.upiDeepLink}
                className="inline-flex w-full items-center justify-center rounded-xl border border-[#1C6E7D] bg-[#EAF4F5] px-4 py-2 text-xs font-semibold text-[#145460] hover:bg-[#d8ecee]"
              >
                Open in Installed UPI App (Mobile)
              </a>
            </CardContent>
          </Card>

          {/* Right: Submit UTR for Verification */}
          <Card className="md:col-span-7">
            <CardHeader>
              <Badge variant="coral">Step 2 · Submit UTR Reference</Badge>
              <CardTitle className="mt-2">Confirm your payment reference</CardTitle>
              <CardDescription>
                After transferring {formatCurrencyINR(checkout.plan.priceInr)} via GPay / PhonePe / Paytm / BHIM, paste the exact 12-digit UTR / UPI Reference ID below.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitUtr} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-[#122138] block mb-1">
                    UPI UTR / Transaction Reference Number *
                  </label>
                  <Input
                    value={utrRef}
                    onChange={(e) => setUtrRef(e.target.value)}
                    placeholder="e.g., 635198204412"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#122138] block mb-1">
                    Optional Payer Handle / Note
                  </label>
                  <Input
                    value={payerNote}
                    onChange={(e) => setPayerNote(e.target.value)}
                    placeholder="e.g., Paid via GPay"
                  />
                </div>

                {error && <p className="text-xs font-medium text-[#C0362C]">{error}</p>}

                <div className="rounded-xl border border-[#F3DCBA] bg-[#FDF5E9] p-3 text-xs text-[#9A5810] flex items-start gap-2">
                  <Clock className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Submitting marks your payment as <strong>Pending Verification</strong>. Premium access activates once the transaction reference is verified against incoming UPI settlement.
                  </span>
                </div>

                <Button type="submit" variant="primary" disabled={loading} className="w-full">
                  <ShieldCheck className="h-4 w-4" />
                  {loading ? "Submitting Reference..." : "Submit UPI Reference for Verification"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {submittedState && (
        <Card className="border-[#C6E2E6]">
          <CardContent className="p-8 text-center space-y-4">
            <Clock className="h-10 w-10 text-[#E46036] mx-auto" />
            <h2 className="font-display text-2xl font-bold text-[#122138]">
              Payment Reference Received — Pending Verification
            </h2>
            <p className="text-sm text-[#4B5A70] max-w-lg mx-auto">
              Reference <code className="font-mono font-semibold text-[#122138]">{submittedState.utr}</code> (Order {submittedState.transactionId}) is queued for reconciliation. You will receive an in-app and email confirmation the moment your plan is activated.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link href="/app/dashboard">
                <Button variant="primary">Return to Dashboard</Button>
              </Link>
              <Link href="/app/settings">
                <Button variant="outline">View Billing History</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* User's Recent Payment History */}
      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your Payment &amp; Verification History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E0D4] p-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#122138]">
                    Plan: {item.planId} · {formatCurrencyINR(item.amountInr)}
                  </p>
                  <p className="text-[#69778B]">
                    {formatShortDate(item.createdAt)}
                    {item.upiTransactionRef ? ` · UTR: ${item.upiTransactionRef}` : ""}
                  </p>
                </div>
                <Badge
                  variant={
                    item.status === "verified"
                      ? "success"
                      : item.status === "pending_verification"
                      ? "warning"
                      : item.status === "failed" || item.status === "rejected"
                      ? "coral"
                      : "neutral"
                  }
                >
                  {item.status === "verified" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                  {item.status.replace("_", " ")}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <main className="flex-1">
        <React.Suspense fallback={null}>
          <CheckoutInner />
        </React.Suspense>
      </main>
      <PublicFooter />
    </div>
  );
}
