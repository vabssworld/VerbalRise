"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  LayoutDashboard,
  LineChart,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Settings,
  ShieldAlert,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";
import { useApp } from "@/components/providers/app-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const APP_NAV_ITEMS = [
  { href: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/app/practice", label: "Practice Arena", icon: MessageSquare },
  { href: "/app/missions", label: "Growth Missions", icon: Compass },
  { href: "/app/community", label: "Community", icon: Users },
  { href: "/app/events", label: "Events & Group Chat", icon: MapPin },
  { href: "/app/workshops", label: "Workshops", icon: CalendarDays },
  { href: "/app/progress", label: "Progress & Insights", icon: LineChart },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    hydrated,
    loading,
    databaseConfigured,
    session,
    activeWorkspace,
    notifications,
    unreadNotifications,
    markNotificationsRead,
    signOut,
  } = useApp();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);

  async function handleSignOut() {
    await signOut(false);
    router.push("/auth");
  }

  return (
    <div className="min-h-screen flex bg-[#FAF8F4] text-[#122138]">
      {/* Desktop Left Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-[#E6E0D4] bg-white transition-all duration-200 shrink-0",
          collapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-[#E6E0D4]">
          <VerbalRiseLogo href="/" />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg p-1.5 text-[#69778B] hover:bg-[#EFECE5] hover:text-[#122138]"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Workspace navigation">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#EAF4F5] text-[#145460] font-semibold"
                    : "text-[#4B5A70] hover:bg-[#F3EFE7] hover:text-[#122138]",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E6E0D4] space-y-2">
          {!collapsed && session && (
            <div className="rounded-xl border border-[#E6E0D4] bg-[#FAF8F4] px-3 py-2 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#122138] truncate">
                  {session.displayName}
                </span>
                <Badge variant={session.planTier === "free" ? "neutral" : "coral"}>
                  {session.planName}
                </Badge>
              </div>
              {session.planTier === "free" && (
                <Link
                  href="/pricing"
                  className="text-[11px] font-semibold text-[#1C6E7D] hover:underline inline-flex items-center gap-1"
                >
                  <Sparkles className="h-3 w-3" />
                  Upgrade to Premium
                </Link>
              )}
            </div>
          )}

          <Link
            href="/"
            className={cn(
              "flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#4B5A70] hover:bg-[#F3EFE7] hover:text-[#122138]",
              collapsed && "justify-center"
            )}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {!collapsed && <span>Back to Public Site</span>}
          </Link>

          {session && (
            <button
              type="button"
              onClick={handleSignOut}
              className={cn(
                "w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#C0362C] hover:bg-[#FDF2F2] cursor-pointer",
                collapsed && "justify-center"
              )}
            >
              <LogOut className="h-3.5 w-3.5" />
              {!collapsed && <span>Sign Out</span>}
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#E6E0D4] bg-[#FAF8F4]/92 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden rounded-lg p-2 text-[#122138] hover:bg-[#EFECE5]"
              aria-label="Open navigation menu"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-sm sm:text-base font-bold text-[#122138]">
              {APP_NAV_ITEMS.find((i) => pathname.startsWith(i.href))?.label ??
                "Workspace"}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {session ? (
              <>
                <Link href="/pricing" className="hidden sm:inline-block">
                  <Badge
                    variant={session.planTier === "free" ? "neutral" : "coral"}
                    className="cursor-pointer"
                  >
                    {session.planName}
                  </Badge>
                </Link>

                {/* Notifications Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    onClick={() => setNotifOpen((o) => !o)}
                    className="relative rounded-xl border border-[#E6E0D4] bg-white p-2 text-[#4B5A70] hover:text-[#122138] cursor-pointer"
                  >
                    <Bell className="h-4 w-4" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E46036] px-1 text-[10px] font-bold text-white">
                        {unreadNotifications > 9 ? "9+" : unreadNotifications}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-2xl border border-[#E6E0D4] bg-white p-3 shadow-lg z-50 space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <p className="text-xs font-semibold text-[#122138]">
                          Notifications
                        </p>
                        {unreadNotifications > 0 && (
                          <button
                            type="button"
                            onClick={() => markNotificationsRead()}
                            className="text-[11px] font-semibold text-[#1C6E7D] hover:underline cursor-pointer"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>

                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#69778B] px-1 py-2">
                          No notifications yet.
                        </p>
                      ) : (
                        <div className="max-h-72 overflow-y-auto space-y-1.5">
                          {notifications.map((n) => (
                            <Link
                              key={n.id}
                              href={n.linkHref || "/app/dashboard"}
                              onClick={() => setNotifOpen(false)}
                              className={cn(
                                "block rounded-xl p-2.5 transition-colors",
                                n.readAt ? "hover:bg-[#FAF8F4]" : "bg-[#EAF4F5]/60 hover:bg-[#EAF4F5]"
                              )}
                            >
                              <p className="text-xs font-semibold text-[#122138]">
                                {n.title}
                              </p>
                              <p className="text-[11px] text-[#4B5A70] mt-0.5 line-clamp-2">
                                {n.body}
                              </p>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <Link
                  href="/app/settings"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#E6E0D4] bg-white px-3 py-1.5 text-xs font-medium text-[#122138] hover:bg-[#FAF8F4]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#1C6E7D] text-white font-semibold text-[11px]">
                    {session.displayName.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline max-w-[130px] truncate">
                    {session.displayName}
                  </span>
                </Link>
              </>
            ) : (
              <Link href="/auth?mode=login">
                <Button variant="primary" size="sm">
                  Sign In / Register
                </Button>
              </Link>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-[#122138]/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E6E0D4] p-4">
              <div className="flex items-center justify-between pb-4 border-b border-[#E6E0D4]">
                <VerbalRiseLogo />
                <button
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg p-1.5 text-[#4B5A70]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 py-4 space-y-1">
                {APP_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-[#EAF4F5] text-[#145460] font-semibold"
                          : "text-[#4B5A70] hover:bg-[#F3EFE7]"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              {session && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    void handleSignOut();
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Workspace Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {!hydrated || loading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-64" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Skeleton className="h-36" />
                <Skeleton className="h-36" />
                <Skeleton className="h-36" />
              </div>
            </div>
          ) : !databaseConfigured ? (
            <Card className="max-w-xl mx-auto mt-8 border-[#F3DCBA]">
              <CardContent className="p-8 text-center space-y-4">
                <ShieldAlert className="h-10 w-10 text-[#E46036] mx-auto" />
                <h1 className="font-display text-2xl font-bold text-[#122138]">
                  Database Connection Required
                </h1>
                <p className="text-sm text-[#4B5A70]">
                  VerbalRise requires a PostgreSQL connection (<code className="text-xs bg-[#F3EFE7] px-1.5 py-0.5 rounded">DATABASE_URL</code>) for verified user accounts, AI coaching records, UPI billing, and event chats.
                </p>
              </CardContent>
            </Card>
          ) : !session || !activeWorkspace ? (
            <Card className="max-w-xl mx-auto mt-8">
              <CardContent className="p-8 text-center space-y-5">
                <div className="h-12 w-12 rounded-2xl bg-[#EAF4F5] text-[#1C6E7D] flex items-center justify-center mx-auto">
                  <Sparkles className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h1 className="font-display text-2xl font-bold text-[#122138]">
                    Sign in to your VerbalRise account
                  </h1>
                  <p className="text-sm text-[#4B5A70]">
                    Your practice sessions, voice delivery analyses, personal missions, subscriptions, and cohort chats are privately isolated to your verified account.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link href={`/auth?mode=register&next=${encodeURIComponent(pathname)}`}>
                    <Button variant="primary" className="w-full sm:w-auto">
                      Create Verified Account
                    </Button>
                  </Link>
                  <Link href={`/auth?mode=login&next=${encodeURIComponent(pathname)}`}>
                    <Button variant="outline" className="w-full sm:w-auto">
                      Sign In
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
