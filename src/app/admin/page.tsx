"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Bell,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  LogOut,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { formatCurrencyINR, formatShortDate } from "@/lib/utils";

interface AdminOverviewPayload {
  owner: { userId: string; email: string; phone: string; fullName: string };
  metrics: {
    totalUsers: number;
    dailyRegistrations: number;
    weeklyRegistrations: number;
    monthlyRegistrations: number;
    activeUsers7d: number;
    premiumSubscribers: number;
    freeUsers: number;
    mrrInr: number;
    totalRevenueInr: number;
    successfulPayments: number;
    pendingVerificationPayments: number;
    failedPayments: number;
    confirmedEventBookings: number;
    waitlistedBookings: number;
    subscriptionCancellations: number;
    totalPracticeSessions: number;
    totalVoiceAnalyses: number;
  };
  users: Array<{
    id: string;
    fullName: string;
    email: string;
    emailVerifiedAt: string | null;
    phone: string;
    phoneVerifiedAt: string | null;
    city: string;
    membershipTier: string;
    status: string;
    eventBookingsCount: number;
    createdAt: string;
  }>;
  payments: Array<{
    id: string;
    userId: string;
    userName: string;
    userEmail: string | null;
    planId: string;
    planName: string;
    amountInr: number;
    paymentMethod: string;
    upiTransactionRef: string | null;
    status: string;
    refundStatus: string;
    notes: string | null;
    createdAt: string;
  }>;
  plans: Array<{
    id: string;
    name: string;
    priceInr: number;
    durationDays: number;
    summary: string;
    limits: {
      dailyTextSessions: number;
      monthlyVoiceAnalyses: number;
      advancedVoiceAnalysis: boolean;
      proScenarios: boolean;
      proAnalytics: boolean;
      priorityEvents: boolean;
    };
  }>;
  events: Array<{
    id: string;
    title: string;
    city: string;
    locality: string;
    dateLabel: string;
    timeLabel: string;
    capacity: number;
    bookedCount: number;
    priceInr: number;
    status: string;
    venueAddress: string;
  }>;
  eventBookings: Array<{
    id: string;
    eventId: string;
    userName: string;
    userEmail: string;
    userPhone: string;
    status: string;
  }>;
  notifications: Array<{
    id: string;
    title: string;
    body: string;
    readAt: string | null;
    createdAt: string;
  }>;
  reports: Array<{
    id: string;
    messageId: string;
    roomId: string;
    reason: string;
    status: string;
    messageBody: string;
    messageSenderId: string;
    messageSenderDisplayName: string;
  }>;
  auditLogs: Array<{
    id: string;
    action: string;
    actorUserId: string | null;
    actorRole: string | null;
    targetId: string | null;
    createdAt: string;
  }>;
  collegeEnquiries: Array<{
    id: string;
    institutionName: string;
    contactPerson: string;
    workEmail: string;
    city: string;
    studentCountBand: string;
    programme: string;
    message: string;
    createdAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { pushToast } = useToast();
  const [data, setData] = React.useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [tab, setTab] = React.useState("overview");

  // Create event form state
  const [evTitle, setEvTitle] = React.useState("");
  const [evDesc, setEvDesc] = React.useState("");
  const [evCategory, setEvCategory] = React.useState("Public speaking");
  const [evType, setEvType] = React.useState<"meetup" | "workshop" | "cohort">("workshop");
  const [evFormat, setEvFormat] = React.useState<"in_person" | "online" | "hybrid">("in_person");
  const [evCity, setEvCity] = React.useState("Bengaluru");
  const [evLocality, setEvLocality] = React.useState("Indiranagar");
  const [evVenue, setEvVenue] = React.useState("");
  const [evDateLabel, setEvDateLabel] = React.useState("Sat, 6 Feb 2027");
  const [evTimeLabel, setEvTimeLabel] = React.useState("10:30 AM – 12:30 PM IST");
  const [evCap, setEvCap] = React.useState("20");
  const [evPrice, setEvPrice] = React.useState("0");

  // Owner credentials update
  const [credPw, setCredPw] = React.useState("");
  const [cred2fa, setCred2fa] = React.useState("");
  const [credEmail, setCredEmail] = React.useState("");
  const [credPhone, setCredPhone] = React.useState("");
  const [credNewPw, setCredNewPw] = React.useState("");
  const [credConfirmPw, setCredConfirmPw] = React.useState("");

  const fetchOverviewData = React.useCallback(async () => {
    const res = await fetch("/api/admin/overview", { cache: "no-store" });
    if (res.status === 401 || res.status === 403) {
      return { unauthorized: true as const, data: null };
    }
    if (res.ok) {
      return {
        unauthorized: false as const,
        data: (await res.json()) as AdminOverviewPayload,
      };
    }
    return { unauthorized: false as const, data: null };
  }, []);

  const loadOverview = React.useCallback(async () => {
    try {
      const result = await fetchOverviewData();
      if (result.unauthorized) {
        router.replace("/admin/login");
        return;
      }
      if (result.data) setData(result.data);
    } finally {
      setLoading(false);
    }
  }, [fetchOverviewData, router]);

  React.useEffect(() => {
    let active = true;
    fetchOverviewData().then((result) => {
      if (!active) return;
      if (result.unauthorized) {
        router.replace("/admin/login");
      } else if (result.data) {
        setData(result.data);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchOverviewData, router]);

  async function handlePaymentDecision(
    transactionId: string,
    decision: "verify" | "reject" | "mark_failed" | "refund"
  ) {
    const res = await fetch("/api/admin/payments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ transactionId, decision }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Action failed" });
      return;
    }
    pushToast({ tone: "success", title: `Payment updated (${decision})` });
    await loadOverview();
  }

  async function handlePlanUpdate(
    plan: AdminOverviewPayload["plans"][number],
    priceInr: number
  ) {
    const res = await fetch("/api/admin/plans", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planId: plan.id,
        priceInr,
      }),
    });
    if (res.ok) {
      pushToast({ tone: "success", title: `Updated ${plan.name} price to ₹${priceInr}` });
      await loadOverview();
    }
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    const start = new Date(Date.now() + 14 * 86400 * 1000).toISOString();
    const end = new Date(Date.now() + 14 * 86400 * 1000 + 5400 * 1000).toISOString();
    const res = await fetch("/api/admin/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: evTitle,
        description: evDesc,
        category: evCategory,
        eventType: evType,
        format: evFormat,
        city: evCity,
        locality: evLocality,
        venueAddress: evVenue,
        latitude: 12.9716,
        longitude: 77.5946,
        hostName: "VerbalRise Facilitation Team",
        skillFocus: evCategory,
        startAt: start,
        endAt: end,
        dateLabel: evDateLabel,
        timeLabel: evTimeLabel,
        capacity: Number(evCap),
        priceInr: Number(evPrice),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Could not create event" });
      return;
    }
    setEvTitle("");
    setEvDesc("");
    setEvVenue("");
    pushToast({ tone: "success", title: "Event & cohort chat room created" });
    await loadOverview();
  }

  async function handleCancelEvent(eventId: string) {
    const res = await fetch("/api/admin/events", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId, reason: "Cancelled by organiser" }),
    });
    if (res.ok) {
      pushToast({ tone: "info", title: "Event cancelled & participants notified" });
      await loadOverview();
    }
  }

  async function handleModeration(
    payload: Record<string, unknown>
  ) {
    const res = await fetch("/api/admin/moderation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      pushToast({ tone: "success", title: "Moderation action applied" });
      await loadOverview();
    }
  }

  async function handleOwnerCredentialsUpdate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/credentials", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        currentPassword: credPw,
        twoFactorCode: cred2fa,
        newEmail: credEmail || undefined,
        newPhone: credPhone || undefined,
        newPassword: credNewPw || undefined,
        confirmPassword: credConfirmPw || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Update failed" });
      return;
    }
    setCredPw("");
    setCred2fa("");
    setCredNewPw("");
    setCredConfirmPw("");
    pushToast({ tone: "success", title: "Owner credentials updated cleanly" });
    await loadOverview();
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/admin/login");
  }

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center text-sm text-[#4B5A70]">
        Verifying owner session...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#122138]">
      <header className="sticky top-0 z-30 border-b border-[#E6E0D4] bg-white px-4 sm:px-8 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <VerbalRiseLogo />
          <Badge variant="coral">Private Owner Admin</Badge>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="hidden md:inline text-[#4B5A70]">
            Signed in as <strong>{data.owner.email}</strong>
          </span>
          <Button size="sm" variant="outline" onClick={handleSignOut}>
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 sm:px-8 py-8 space-y-6">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex-wrap">
            <TabsTrigger value="overview">Business Analytics</TabsTrigger>
            <TabsTrigger value="payments">
              Payments &amp; UPI ({data.metrics.pendingVerificationPayments} pending)
            </TabsTrigger>
            <TabsTrigger value="users">Users ({data.metrics.totalUsers})</TabsTrigger>
            <TabsTrigger value="plans">Plans</TabsTrigger>
            <TabsTrigger value="events">Events &amp; Chats ({data.events.length})</TabsTrigger>
            <TabsTrigger value="moderation">
              Alerts &amp; Audit ({data.reports.filter((r) => r.status === "open").length})
            </TabsTrigger>
            <TabsTrigger value="security">Owner Security</TabsTrigger>
          </TabsList>

          {/* OVERVIEW */}
          <TabsContent value="overview" className="space-y-6 mt-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Total Registered Users", value: data.metrics.totalUsers },
                {
                  label: "Reg (Day / Wk / Mo)",
                  value: `${data.metrics.dailyRegistrations} / ${data.metrics.weeklyRegistrations} / ${data.metrics.monthlyRegistrations}`,
                },
                { label: "Active Users (7d)", value: data.metrics.activeUsers7d },
                {
                  label: "Premium / Free",
                  value: `${data.metrics.premiumSubscribers} / ${data.metrics.freeUsers}`,
                },
                {
                  label: "Monthly Recurring Rev",
                  value: formatCurrencyINR(data.metrics.mrrInr),
                },
                {
                  label: "Total Verified Revenue",
                  value: formatCurrencyINR(data.metrics.totalRevenueInr),
                },
                {
                  label: "Success / Failed Pay",
                  value: `${data.metrics.successfulPayments} / ${data.metrics.failedPayments}`,
                },
                {
                  label: "Event Bookings / Cancels",
                  value: `${data.metrics.confirmedEventBookings} / ${data.metrics.subscriptionCancellations}`,
                },
              ].map((stat) => (
                <Card key={stat.label}>
                  <CardContent className="p-4">
                    <p className="text-xs text-[#69778B]">{stat.label}</p>
                    <p className="font-mono-num text-xl font-bold text-[#122138] mt-1">
                      {stat.value}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Bell className="h-4 w-4 text-[#E46036]" />
                    Owner Notifications Feed
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await fetch("/api/admin/overview", { method: "POST" });
                      await loadOverview();
                    }}
                  >
                    Mark All Read
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {data.notifications.length === 0 ? (
                  <p className="text-[#69778B]">No owner notifications yet.</p>
                ) : (
                  data.notifications.slice(0, 10).map((n) => (
                    <div
                      key={n.id}
                      className="rounded-xl border border-[#E6E0D4] bg-white p-3 flex items-start justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-[#122138]">{n.title}</p>
                        <p className="text-[#4B5A70] mt-0.5">{n.body}</p>
                      </div>
                      <span className="text-[11px] text-[#69778B] shrink-0">
                        {formatShortDate(n.createdAt)}
                      </span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* PAYMENTS & UPI RECONCILIATION */}
          <TabsContent value="payments" className="space-y-4 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#1C6E7D]" />
                  Payments &amp; Manual UPI Reconciliation
                </CardTitle>
                <CardDescription>
                  Verify submitted UTR numbers against your UPI app before unlocking premium subscriptions.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {data.payments.length === 0 ? (
                  <p className="text-[#4B5A70]">No payment transactions recorded yet.</p>
                ) : (
                  data.payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-4 flex flex-wrap items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-[#122138]">
                            {pay.userName} ({pay.userEmail})
                          </span>
                          <Badge
                            variant={
                              pay.status === "verified"
                                ? "success"
                                : pay.status === "pending_verification"
                                ? "warning"
                                : pay.status === "refunded" || pay.status === "failed"
                                ? "coral"
                                : "neutral"
                            }
                          >
                            {pay.status}
                          </Badge>
                        </div>
                        <p className="text-[#4B5A70]">
                          Tx ID: <code>{pay.id}</code> · {pay.planName} ·{" "}
                          <strong>{formatCurrencyINR(pay.amountInr)}</strong> · Method:{" "}
                          {pay.paymentMethod}
                        </p>
                        <p className="text-[#122138]">
                          UTR Ref:{" "}
                          <code className="font-mono font-bold">
                            {pay.upiTransactionRef || "Not submitted yet"}
                          </code>{" "}
                          · {formatShortDate(pay.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {(pay.status === "pending_verification" ||
                          pay.status === "initiated") && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handlePaymentDecision(pay.id, "verify")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Verify &amp; Activate
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePaymentDecision(pay.id, "reject")}
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </>
                        )}
                        {pay.status === "verified" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handlePaymentDecision(pay.id, "refund")}
                          >
                            Mark Refunded &amp; Cancel Plan
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* USERS */}
          <TabsContent value="users" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-[#1C6E7D]" />
                  Registered Users &amp; Membership Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {data.users.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-xl border border-[#E6E0D4] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-semibold text-[#122138]">
                        {u.fullName} · {u.city}
                      </p>
                      <p className="text-[#4B5A70]">
                        {u.email} ({u.emailVerifiedAt ? "Verified" : "Unverified"}) ·{" "}
                        {u.phone} ({u.phoneVerifiedAt ? "Verified" : "Unverified"})
                      </p>
                      <p className="text-[#69778B]">
                        Joined {formatShortDate(u.createdAt)} · Events booked:{" "}
                        {u.eventBookingsCount}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={u.membershipTier === "Free" ? "neutral" : "coral"}>
                        {u.membershipTier}
                      </Badge>
                      <Badge variant={u.status === "active" ? "success" : "warning"}>
                        {u.status}
                      </Badge>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handleModeration({
                            action: "set_user_status",
                            targetUserId: u.id,
                            status: u.status === "active" ? "suspended" : "active",
                          })
                        }
                      >
                        {u.status === "active" ? "Suspend" : "Restore"}
                      </Button>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* PLANS */}
          <TabsContent value="plans" className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
            {data.plans.map((p) => (
              <Card key={p.id}>
                <CardHeader>
                  <CardTitle>{p.name}</CardTitle>
                  <CardDescription>{p.summary}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <p className="font-mono-num text-xl font-bold">
                    {formatCurrencyINR(p.priceInr)} / {p.durationDays}d
                  </p>
                  <p className="text-[#4B5A70]">
                    Limits: {p.limits.dailyTextSessions} text/day ·{" "}
                    {p.limits.monthlyVoiceAnalyses} voice/mo
                  </p>
                  {p.id !== "free" && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handlePlanUpdate(p, p.priceInr + 50)}
                      >
                        +₹50
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          handlePlanUpdate(p, Math.max(49, p.priceInr - 50))
                        }
                      >
                        -₹50
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          {/* EVENTS & COHORTS */}
          <TabsContent value="events" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarPlus className="h-5 w-5 text-[#E46036]" />
                  Create New Event / Workshop / Cohort
                </CardTitle>
                <CardDescription>
                  Automatically creates its single shared group chat room upon creation.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateEvent} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <Input
                    value={evTitle}
                    onChange={(e) => setEvTitle(e.target.value)}
                    placeholder="Event title"
                    required
                  />
                  <Input
                    value={evCategory}
                    onChange={(e) => setEvCategory(e.target.value)}
                    placeholder="Category"
                    required
                  />
                  <Select
                    value={evType}
                    onChange={(e) => setEvType(e.target.value as "meetup" | "workshop" | "cohort")}
                  >
                    <option value="workshop">Workshop</option>
                    <option value="meetup">Physical Meetup</option>
                    <option value="cohort">Cohort</option>
                  </Select>
                  <Select
                    value={evFormat}
                    onChange={(e) => setEvFormat(e.target.value as "in_person" | "online" | "hybrid")}
                  >
                    <option value="in_person">In-Person</option>
                    <option value="online">Online</option>
                    <option value="hybrid">Hybrid</option>
                  </Select>
                  <Input
                    value={evCity}
                    onChange={(e) => setEvCity(e.target.value)}
                    placeholder="City"
                    required
                  />
                  <Input
                    value={evLocality}
                    onChange={(e) => setEvLocality(e.target.value)}
                    placeholder="Locality"
                    required
                  />
                  <Input
                    className="sm:col-span-2"
                    value={evVenue}
                    onChange={(e) => setEvVenue(e.target.value)}
                    placeholder="Full Venue Address or Online Link"
                    required
                  />
                  <Input
                    value={evDateLabel}
                    onChange={(e) => setEvDateLabel(e.target.value)}
                    placeholder="Date label"
                    required
                  />
                  <Input
                    value={evTimeLabel}
                    onChange={(e) => setEvTimeLabel(e.target.value)}
                    placeholder="Time label"
                    required
                  />
                  <Input
                    type="number"
                    value={evCap}
                    onChange={(e) => setEvCap(e.target.value)}
                    placeholder="Capacity"
                    required
                  />
                  <Input
                    type="number"
                    value={evPrice}
                    onChange={(e) => setEvPrice(e.target.value)}
                    placeholder="Fee (INR)"
                    required
                  />
                  <Textarea
                    className="sm:col-span-2"
                    rows={2}
                    value={evDesc}
                    onChange={(e) => setEvDesc(e.target.value)}
                    placeholder="Event description..."
                    required
                  />
                  <div className="sm:col-span-2 flex justify-end">
                    <Button type="submit" variant="primary">
                      Publish Event &amp; Cohort Chat
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            <div className="space-y-3">
              {data.events.map((evt) => {
                const participants = data.eventBookings.filter(
                  (b) => b.eventId === evt.id && b.status === "confirmed"
                );
                return (
                  <Card key={evt.id}>
                    <CardContent className="p-4 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm text-[#122138]">
                            {evt.title} ({evt.city})
                          </p>
                          <p className="text-[#4B5A70]">
                            {evt.dateLabel} · {evt.bookedCount}/{evt.capacity} seats ·{" "}
                            {evt.status}
                          </p>
                        </div>
                        {evt.status === "upcoming" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCancelEvent(evt.id)}
                          >
                            Cancel Event
                          </Button>
                        )}
                      </div>
                      {participants.length > 0 && (
                        <div className="rounded-lg bg-[#FAF8F4] p-2.5 space-y-1">
                          <p className="font-semibold text-[#122138]">
                            Confirmed Participants ({participants.length}):
                          </p>
                          {participants.map((p) => (
                            <p key={p.id} className="text-[#4B5A70]">
                              {p.userName} · {p.userEmail} · {p.userPhone}
                            </p>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* MODERATION & AUDIT LOGS */}
          <TabsContent value="moderation" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-[#E46036]" />
                  Reported Cohort Messages
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                {data.reports.length === 0 ? (
                  <p className="text-[#4B5A70]">No chat reports filed.</p>
                ) : (
                  data.reports.map((rep) => (
                    <div
                      key={rep.id}
                      className="rounded-xl border border-[#E6E0D4] p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold">
                          Sender: {rep.messageSenderDisplayName} · Status: {rep.status}
                        </p>
                        <p className="text-[#4B5A70]">Message: &ldquo;{rep.messageBody}&rdquo;</p>
                        <p className="text-[#9A5810]">Reason: {rep.reason}</p>
                      </div>
                      {rep.status === "open" && (
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() =>
                              handleModeration({
                                action: "delete_message",
                                messageId: rep.messageId,
                                reportId: rep.id,
                              })
                            }
                          >
                            Delete Message
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handleModeration({
                                action: "dismiss_report",
                                reportId: rep.id,
                              })
                            }
                          >
                            Dismiss
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>College Partnership Enquiries ({data.collegeEnquiries.length})</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                {data.collegeEnquiries.map((c) => (
                  <div key={c.id} className="rounded-xl border border-[#E6E0D4] p-3">
                    <p className="font-semibold">
                      {c.institutionName} ({c.city}, {c.studentCountBand})
                    </p>
                    <p className="text-[#4B5A70]">
                      {c.contactPerson} · {c.workEmail} · {c.programme}
                    </p>
                    <p className="text-[#69778B] mt-1">{c.message}</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Administrative &amp; Security Audit Trail</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs font-mono">
                {data.auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap justify-between border-b border-[#E6E0D4] py-1.5"
                  >
                    <span>
                      {log.action} (actor: {log.actorUserId ?? "anon"} / target:{" "}
                      {log.targetId ?? "—"})
                    </span>
                    <span className="text-[#69778B]">
                      {formatShortDate(log.createdAt)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>

          {/* OWNER SECURITY */}
          <TabsContent value="security" className="mt-6">
            <Card className="max-w-xl">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#1C6E7D]" />
                  Change Owner Email, Contact Number or Password
                </CardTitle>
                <CardDescription>
                  Requires both your active owner password AND a live 6-digit TOTP authenticator code.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleOwnerCredentialsUpdate} className="space-y-3 text-xs">
                  <Input
                    type="password"
                    value={credPw}
                    onChange={(e) => setCredPw(e.target.value)}
                    placeholder="Current owner password *"
                    required
                  />
                  <Input
                    value={cred2fa}
                    onChange={(e) => setCred2fa(e.target.value)}
                    placeholder="6-digit Authenticator 2FA code *"
                    required
                  />
                  <Input
                    type="email"
                    value={credEmail}
                    onChange={(e) => setCredEmail(e.target.value)}
                    placeholder={`New email (current: ${data.owner.email})`}
                  />
                  <Input
                    type="tel"
                    value={credPhone}
                    onChange={(e) => setCredPhone(e.target.value)}
                    placeholder={`New contact number (current: ${data.owner.phone})`}
                  />
                  <Input
                    type="password"
                    value={credNewPw}
                    onChange={(e) => setCredNewPw(e.target.value)}
                    placeholder="New strong password (optional)"
                  />
                  <Input
                    type="password"
                    value={credConfirmPw}
                    onChange={(e) => setCredConfirmPw(e.target.value)}
                    placeholder="Confirm new password"
                  />
                  <Button type="submit" variant="primary">
                    Confirm &amp; Update Owner Credentials
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
