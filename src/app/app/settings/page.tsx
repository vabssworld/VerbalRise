"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Download,
  KeyRound,
  LogOut,
  Mic,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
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
import { DAILY_MINUTES_OPTIONS, GOAL_OPTIONS, POPULAR_CITIES } from "@/data/onboarding";
import { cn, formatCurrencyINR, formatShortDate } from "@/lib/utils";
import { GoalOptionId, RoleStatus } from "@/types/verbalrise";

interface SettingsSnapshot {
  profile: {
    id: string;
    fullName: string;
    displayName: string;
    email: string;
    emailVerifiedAt: string | null;
    phone: string;
    phoneVerifiedAt: string | null;
    city: string;
    ageRange: string;
    roleStatus: RoleStatus;
    fieldOrOccupation: string | null;
    status: string;
    deletionRequestedAt: string | null;
  };
  preferences: {
    dailyMinutesTarget: number;
    dailyReminderEnabled: boolean;
    emailNotificationsEnabled: boolean;
    eventRemindersEnabled: boolean;
    chatNotificationsEnabled: boolean;
    marketingEmailsEnabled: boolean;
    voiceConsentGranted: boolean;
    voiceRetentionDays: number;
    shareDisplayNameInCohorts: boolean;
  } | null;
  onboarding: { onboardingAnswers: { goals?: GoalOptionId[] } } | null;
  payments: Array<{
    id: string;
    planId: string;
    amountInr: number;
    upiTransactionRef: string | null;
    status: string;
    createdAt: string;
  }>;
}

export default function SettingsPage() {
  const router = useRouter();
  const { session, signOut, refreshWorkspace } = useApp();
  const { pushToast } = useToast();

  const [snapshot, setSnapshot] = React.useState<SettingsSnapshot | null>(null);
  const [fullName, setFullName] = React.useState("");
  const [city, setCity] = React.useState("Bengaluru");
  const [fieldOrOccupation, setFieldOrOccupation] = React.useState("");
  const [goals, setGoals] = React.useState<GoalOptionId[]>(["interview-prep"]);
  const [dailyMinutesTarget, setDailyMinutesTarget] = React.useState(15);
  const [dailyReminderEnabled, setDailyReminderEnabled] = React.useState(true);
  const [emailNotificationsEnabled, setEmailNotificationsEnabled] = React.useState(true);
  const [eventRemindersEnabled, setEventRemindersEnabled] = React.useState(true);
  const [chatNotificationsEnabled, setChatNotificationsEnabled] = React.useState(true);
  const [voiceConsentGranted, setVoiceConsentGranted] = React.useState(false);
  const [voiceRetentionDays, setVoiceRetentionDays] = React.useState(30);
  const [shareDisplayNameInCohorts, setShareDisplayNameInCohorts] = React.useState(true);

  // Contact change states
  const [newEmail, setNewEmail] = React.useState("");
  const [emailPassword, setEmailPassword] = React.useState("");
  const [emailChangeOtp, setEmailChangeOtp] = React.useState("");
  const [emailChangePending, setEmailChangePending] = React.useState(false);

  const [newPhone, setNewPhone] = React.useState("");
  const [phonePassword, setPhonePassword] = React.useState("");
  const [phoneChangeOtp, setPhoneChangeOtp] = React.useState("");
  const [phoneChangePending, setPhoneChangePending] = React.useState(false);

  // Password change states
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");

  // Mic status check
  const [micPermissionStatus, setMicPermissionStatus] = React.useState<string>("unknown");

  // Account deletion
  const [deletePassword, setDeletePassword] = React.useState("");
  const [deleteReason, setDeleteReason] = React.useState("");

  const [saving, setSaving] = React.useState(false);

  const applySettingsData = React.useCallback((data: SettingsSnapshot) => {
    setSnapshot(data);
    setFullName(data.profile.fullName);
    setCity(data.profile.city);
    setFieldOrOccupation(data.profile.fieldOrOccupation ?? "");
    if (data.onboarding?.onboardingAnswers?.goals?.length) {
      setGoals(data.onboarding.onboardingAnswers.goals);
    }
    if (data.preferences) {
      setDailyMinutesTarget(data.preferences.dailyMinutesTarget);
      setDailyReminderEnabled(data.preferences.dailyReminderEnabled);
      setEmailNotificationsEnabled(data.preferences.emailNotificationsEnabled);
      setEventRemindersEnabled(data.preferences.eventRemindersEnabled);
      setChatNotificationsEnabled(data.preferences.chatNotificationsEnabled);
      setVoiceConsentGranted(data.preferences.voiceConsentGranted);
      setVoiceRetentionDays(data.preferences.voiceRetentionDays);
      setShareDisplayNameInCohorts(data.preferences.shareDisplayNameInCohorts);
    }
  }, []);

  const loadSettings = React.useCallback(async () => {
    const res = await fetch("/api/settings", { cache: "no-store" });
    if (!res.ok) return;
    applySettingsData((await res.json()) as SettingsSnapshot);
  }, [applySettingsData]);

  React.useEffect(() => {
    if (!session) return;
    let active = true;
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SettingsSnapshot | null) => {
        if (active && data) applySettingsData(data);
      });
    return () => {
      active = false;
    };
  }, [session, applySettingsData]);

  React.useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((res) => setMicPermissionStatus(res.state))
        .catch(() => setMicPermissionStatus("prompt"));
    }
  }, []);

  async function handleTestMicrophonePermission() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());
      setMicPermissionStatus("granted");
      pushToast({ tone: "success", title: "Microphone permission is granted" });
    } catch {
      setMicPermissionStatus("denied");
      pushToast({
        tone: "error",
        title: "Microphone access denied",
        description: "Click your browser's address-bar mic lock icon to re-enable it.",
      });
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          city,
          fieldOrOccupation,
          goals,
          preferences: {
            dailyMinutesTarget,
            dailyReminderEnabled,
            emailNotificationsEnabled,
            eventRemindersEnabled,
            chatNotificationsEnabled,
            voiceConsentGranted,
            voiceRetentionDays,
            shareDisplayNameInCohorts,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        pushToast({ tone: "error", title: json.error || "Save failed" });
        return;
      }
      await loadSettings();
      await refreshWorkspace();
      pushToast({ tone: "success", title: "Settings updated" });
    } finally {
      setSaving(false);
    }
  }

  async function handleRequestContactChange(type: "email" | "phone") {
    const newValue = type === "email" ? newEmail : newPhone;
    const pw = type === "email" ? emailPassword : phonePassword;
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "request-contact-change",
        type,
        newValue,
        currentPassword: pw,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Could not send verification OTP" });
      return;
    }
    if (type === "email") setEmailChangePending(true);
    else setPhoneChangePending(true);
    pushToast({
      tone: "info",
      title: `Verification OTP dispatched (${json.deliveryStatus})`,
      description: json.devPreviewCode ? `Dev Preview Code: ${json.devPreviewCode}` : undefined,
    });
  }

  async function handleConfirmContactChange(type: "email" | "phone") {
    const newValue = type === "email" ? newEmail : newPhone;
    const otp = type === "email" ? emailChangeOtp : phoneChangeOtp;
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "confirm-contact-change",
        type,
        newValue,
        otp,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "OTP verification failed" });
      return;
    }
    if (type === "email") {
      setEmailChangePending(false);
      setNewEmail("");
      setEmailPassword("");
      setEmailChangeOtp("");
    } else {
      setPhoneChangePending(false);
      setNewPhone("");
      setPhonePassword("");
      setPhoneChangeOtp("");
    }
    await loadSettings();
    await refreshWorkspace();
    pushToast({ tone: "success", title: `${type === "email" ? "Email" : "Mobile"} updated!` });
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "change-password",
        currentPassword,
        newPassword,
        confirmPassword,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Password update failed" });
      return;
    }
    pushToast({
      tone: "success",
      title: "Password updated — please sign back in with your new password",
    });
    await signOut(true);
    router.push("/auth?mode=login");
  }

  async function handleExportData() {
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "export-data" }),
    });
    if (!res.ok) return;
    const { exportPayload } = await res.json();
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `verbalrise-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast({ tone: "success", title: "Personal data exported" });
  }

  async function handleDeletionRequest(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "request-deletion",
        currentPassword: deletePassword,
        reason: deleteReason,
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      pushToast({ tone: "error", title: json.error || "Deletion request failed" });
      return;
    }
    await loadSettings();
    pushToast({ tone: "info", title: "Account deletion request logged" });
  }

  function toggleGoal(id: GoalOptionId) {
    setGoals((prev) =>
      prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]
    );
  }

  if (!snapshot) {
    return <p className="text-sm text-[#4B5A70]">Loading account settings...</p>;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <Badge variant="teal">Account Settings &amp; Privacy</Badge>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#122138] mt-2">
          Manage profile, security, voice privacy &amp; billing
        </h1>
      </div>

      {/* Profile, Goals & Notification Preferences */}
      <form onSubmit={handleSaveProfile} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Profile, Goals &amp; Learning Schedule</CardTitle>
            <CardDescription>
              Updates persist to your VerbalRise account across all devices.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#122138] block mb-1">
                  Full Name
                </label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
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
                  Field or Role
                </label>
                <Input
                  value={fieldOrOccupation}
                  onChange={(e) => setFieldOrOccupation(e.target.value)}
                  placeholder="e.g., B.Tech CS, Product Analyst"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#122138] block mb-1">
                  Daily Practice Target
                </label>
                <Select
                  value={String(dailyMinutesTarget)}
                  onChange={(e) => setDailyMinutesTarget(Number(e.target.value))}
                >
                  {DAILY_MINUTES_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#122138] block mb-2">
                Active Growth Goals
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GOAL_OPTIONS.map((goal) => {
                  const selected = goals.includes(goal.id);
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => toggleGoal(goal.id)}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-left text-xs flex items-center justify-between gap-2 cursor-pointer",
                        selected
                          ? "border-[#1C6E7D] bg-[#EAF4F5] font-semibold text-[#145460]"
                          : "border-[#E6E0D4] bg-white text-[#4B5A70]"
                      )}
                    >
                      <span>{goal.label}</span>
                      {selected && <Check className="h-3.5 w-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Microphone Permissions, Voice Privacy & Notification Preferences */}
        <Card>
          <CardHeader>
            <CardTitle>Voice Privacy, Permissions &amp; Notifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] p-3">
              <div>
                <p className="font-semibold text-[#122138] flex items-center gap-1.5">
                  <Mic className="h-4 w-4 text-[#1C6E7D]" />
                  Browser Microphone Status: <span className="uppercase">{micPermissionStatus}</span>
                </p>
                <p className="text-[#4B5A70] mt-0.5">
                  Voice recording never begins automatically. Manage browser audio access cleanly.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleTestMicrophonePermission}
              >
                Check / Request Mic Permission
              </Button>
            </div>

            <div className="space-y-2.5">
              {[
                {
                  checked: voiceConsentGranted,
                  set: setVoiceConsentGranted,
                  label: "Allow encrypted private voice recording & AI delivery scoring",
                },
                {
                  checked: dailyReminderEnabled,
                  set: setDailyReminderEnabled,
                  label: "Daily practice streak reminders",
                },
                {
                  checked: emailNotificationsEnabled,
                  set: setEmailNotificationsEnabled,
                  label: "Important billing, verification & progress emails",
                },
                {
                  checked: eventRemindersEnabled,
                  set: setEventRemindersEnabled,
                  label: "Event booking confirmations & schedule updates",
                },
                {
                  checked: chatNotificationsEnabled,
                  set: setChatNotificationsEnabled,
                  label: "Cohort group chat organizer announcements",
                },
                {
                  checked: shareDisplayNameInCohorts,
                  set: setShareDisplayNameInCohorts,
                  label: "Show my first name display badge in joined cohorts (email/phone always stay hidden)",
                },
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center gap-2.5 text-[#122138] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.set(e.target.checked)}
                    className="h-4 w-4 accent-[#1C6E7D]"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>

            <div className="flex justify-end pt-2">
              <Button type="submit" variant="primary" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Profile & Preferences"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>

      {/* Change Verified Email & Mobile */}
      <Card>
        <CardHeader>
          <CardTitle>Verified Contact Details</CardTitle>
          <CardDescription>
            Email and mobile updates require your current password and a fresh OTP confirmation.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="space-y-3 rounded-xl border border-[#E6E0D4] p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#122138]">Email Address</span>
              <Badge variant={snapshot.profile.emailVerifiedAt ? "success" : "warning"}>
                {snapshot.profile.emailVerifiedAt ? "Verified" : "Pending"}
              </Badge>
            </div>
            <p className="font-mono text-[#4B5A70]">{snapshot.profile.email}</p>
            <Input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="New email address"
            />
            <Input
              type="password"
              value={emailPassword}
              onChange={(e) => setEmailPassword(e.target.value)}
              placeholder="Current password to confirm"
            />
            {!emailChangePending ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleRequestContactChange("email")}
              >
                Send Email Change OTP
              </Button>
            ) : (
              <div className="flex gap-2">
                <Input
                  value={emailChangeOtp}
                  onChange={(e) => setEmailChangeOtp(e.target.value)}
                  placeholder="6-digit OTP"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => handleConfirmContactChange("email")}
                >
                  Confirm
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-[#E6E0D4] p-4">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-[#122138]">Mobile Number</span>
              <Badge variant={snapshot.profile.phoneVerifiedAt ? "success" : "neutral"}>
                {snapshot.profile.phoneVerifiedAt ? "Verified" : "Unverified"}
              </Badge>
            </div>
            <p className="font-mono text-[#4B5A70]">{snapshot.profile.phone}</p>
            <Input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="New 10-digit or +91 number"
            />
            <Input
              type="password"
              value={phonePassword}
              onChange={(e) => setPhonePassword(e.target.value)}
              placeholder="Current password to confirm"
            />
            {!phoneChangePending ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleRequestContactChange("phone")}
              >
                Send Mobile Change OTP
              </Button>
            ) : (
              <div className="flex gap-2">
                <Input
                  value={phoneChangeOtp}
                  onChange={(e) => setPhoneChangeOtp(e.target.value)}
                  placeholder="6-digit OTP"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  onClick={() => handleConfirmContactChange("phone")}
                >
                  Confirm
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Security: Password Change + Active Sessions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1C6E7D]" />
            Password &amp; Session Security
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              required
            />
            <Input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password"
              required
            />
            <Input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              required
            />
            <div className="sm:col-span-3 flex flex-wrap justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  await signOut(true);
                  router.push("/auth?mode=login");
                }}
              >
                <LogOut className="h-4 w-4" />
                Log Out of All Active Sessions
              </Button>
              <Button type="submit" variant="primary">
                <KeyRound className="h-4 w-4" />
                Change Password
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Subscription & Payment History */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Membership &amp; Payment History</CardTitle>
              <CardDescription>
                Active Plan: <strong>{session?.planName}</strong>
                {session?.planExpiresAt && ` (Valid until ${formatShortDate(session.planExpiresAt)})`}
              </CardDescription>
            </div>
            <Link href="/pricing">
              <Button size="sm" variant="outline">
                Compare Plans
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          {snapshot.payments.length === 0 ? (
            <p className="text-[#4B5A70]">No payment transactions recorded yet.</p>
          ) : (
            snapshot.payments.map((pay) => (
              <div
                key={pay.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E6E0D4] p-3"
              >
                <div>
                  <p className="font-semibold text-[#122138]">
                    {pay.planId} · {formatCurrencyINR(pay.amountInr)}
                  </p>
                  <p className="text-[#69778B]">
                    {formatShortDate(pay.createdAt)}
                    {pay.upiTransactionRef ? ` · UTR ${pay.upiTransactionRef}` : ""}
                  </p>
                </div>
                <Badge
                  variant={
                    pay.status === "verified"
                      ? "success"
                      : pay.status === "pending_verification"
                      ? "warning"
                      : "neutral"
                  }
                >
                  {pay.status.replace("_", " ")}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Data Export & Account Deletion */}
      <Card className="border-[#F3B7B2]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#9C281E]">
            <AlertTriangle className="h-5 w-5" />
            Export &amp; Account Deletion
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#4B5A70]">
              Download a full JSON copy of your profile, plans, transcripts, missions, bookings, and billing history.
            </p>
            <Button type="button" variant="outline" size="sm" onClick={handleExportData}>
              <Download className="h-4 w-4" />
              Export Personal JSON
            </Button>
          </div>

          {snapshot.profile.deletionRequestedAt ? (
            <p className="text-xs font-medium text-[#9A5810] bg-[#FDF5E9] p-3 rounded-xl">
              Account deletion was requested on {formatShortDate(snapshot.profile.deletionRequestedAt)}.
            </p>
          ) : (
            <form
              onSubmit={handleDeletionRequest}
              className="border-t border-[#E6E0D4] pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3"
            >
              <Input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Confirm password"
                required
              />
              <Input
                value={deleteReason}
                onChange={(e) => setDeleteReason(e.target.value)}
                placeholder="Optional reason"
              />
              <Button type="submit" variant="danger">
                <Trash2 className="h-4 w-4" />
                Request Account Deletion
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
