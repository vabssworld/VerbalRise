"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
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
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";
import { EmptyStateArt } from "@/components/illustrations/editorial-art";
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
  { href: "/app/events", label: "City Meetups", icon: MapPin },
  { href: "/app/workshops", label: "Workshops", icon: CalendarDays },
  { href: "/app/progress", label: "Progress & Insights", icon: LineChart },
  { href: "/app/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, activeWorkspace, enterDemoMode, signOut } = useApp();

  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const notifRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!notifOpen && !mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setMobileMenuOpen(false);
      }
    }
    function onPointerDown(e: MouseEvent) {
      if (notifOpen && notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [notifOpen, mobileMenuOpen]);

  const notifications = React.useMemo(() => {
    if (!activeWorkspace) return [];
    const items: Array<{ id: string; title: string; detail: string; href: string }> = [];
    if (activeWorkspace.profile.isSampleDemo) {
      items.push({
        id: "n-sample",
        title: "Sample Demo Mode Active",
        detail: "Pre-seeded records are clearly marked as sample demonstration data.",
        href: "/auth",
      });
    }
    const activeBookings = activeWorkspace.workshopBookings.filter(
      (b) => b.status === "confirmed-demo"
    );
    if (activeBookings.length > 0) {
      items.push({
        id: "n-ws",
        title: `${activeBookings.length} demo workshop reservation(s)`,
        detail: activeBookings[0].workshopTitle,
        href: "/app/workshops?tab=activities",
      });
    }
    if (activeWorkspace.growthPlan) {
      items.push({
        id: "n-plan",
        title: activeWorkspace.growthPlan.headline,
        detail: `${activeWorkspace.growthPlan.dailyMinutes} min/day target`,
        href: "/app/practice",
      });
    }
    return items;
  }, [activeWorkspace]);

  return (
    <div className="min-h-screen flex bg-[#FAF8F4] text-[#122138]">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col border-r border-[#E6E0D4] bg-white transition-[width] duration-200 shrink-0 sticky top-0 h-screen",
          collapsed ? "w-[76px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between px-4 border-b border-[#E6E0D4]">
          {collapsed ? (
            <Link
              href="/"
              aria-label="VerbalRise home"
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-[#122138] text-white font-display font-bold text-sm"
            >
              VR
            </Link>
          ) : (
            <VerbalRiseLogo href="/" />
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={cn(
              "rounded-lg p-1.5 text-[#69778B] hover:bg-[#F3EFE7] hover:text-[#122138] cursor-pointer",
              collapsed && "hidden"
            )}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>

        {collapsed ? (
          <div className="p-2 flex justify-center border-b border-[#E6E0D4]">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              className="rounded-lg p-1.5 text-[#69778B] hover:bg-[#F3EFE7] hover:text-[#122138] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}

        <nav aria-label="Workspace navigation" className="flex-1 p-3 space-y-1 overflow-y-auto">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#122138] text-white"
                    : "text-[#4B5A70] hover:bg-[#F3EFE7] hover:text-[#122138]",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon className={cn("h-4 w-4 shrink-0", active && "text-[#E46036]")} />
                {!collapsed ? <span>{item.label}</span> : null}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E6E0D4] space-y-2">
          {!collapsed ? (
            <div className="rounded-xl bg-[#FAF8F4] border border-[#E6E0D4] p-3 text-xs space-y-1">
              <p className="font-semibold text-[#122138]">Local Demo Storage</p>
              <p className="text-[#69778B]">
                Data persists in your browser across refreshes.
              </p>
            </div>
          ) : null}
          {activeWorkspace ? (
            <button
              type="button"
              onClick={() => {
                signOut();
                router.push("/auth");
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#4B5A70] hover:bg-[#F3EFE7] hover:text-[#122138] cursor-pointer",
                collapsed && "justify-center"
              )}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {!collapsed ? <span>Sign out / Switch</span> : null}
            </button>
          ) : null}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top App Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-[#E6E0D4] bg-[#FAF8F4]/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open workspace navigation"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D3CAB9] bg-white text-[#122138] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="lg:hidden">
              <VerbalRiseLogo href="/" />
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-[#4B5A70]">
              <Link href="/" className="hover:text-[#122138]">
                Public Site
              </Link>
              <span>/</span>
              <span className="font-semibold text-[#122138]">
                {APP_NAV_ITEMS.find((i) => pathname.startsWith(i.href))?.label ?? "Workspace"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 relative">
            {activeWorkspace ? (
              <>
                {activeWorkspace.profile.isSampleDemo ? (
                  <Badge variant="warning" className="hidden sm:inline-flex">
                    Sample Demo Profile
                  </Badge>
                ) : null}

                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    aria-label="Notifications"
                    aria-expanded={notifOpen}
                    onClick={() => setNotifOpen((o) => !o)}
                    className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#D3CAB9] bg-white text-[#122138] hover:bg-[#F3EFE7] cursor-pointer"
                  >
                    <Bell className="h-4 w-4" />
                    {notifications.length > 0 ? (
                      <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E46036]" />
                    ) : null}
                  </button>

                  {notifOpen ? (
                    <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-[#E6E0D4] bg-white p-3 shadow-xl z-50 space-y-2">
                      <div className="flex items-center justify-between px-1">
                        <p className="text-xs font-semibold text-[#122138]">
                          Workspace Updates
                        </p>
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="text-xs text-[#69778B] hover:text-[#122138] cursor-pointer"
                        >
                          Close
                        </button>
                      </div>
                      {notifications.length === 0 ? (
                        <p className="text-xs text-[#4B5A70] px-1 py-2">
                          No new workspace alerts.
                        </p>
                      ) : (
                        notifications.map((n) => (
                          <Link
                            key={n.id}
                            href={n.href}
                            onClick={() => setNotifOpen(false)}
                            className="block rounded-xl bg-[#FAF8F4] hover:bg-[#F3EFE7] p-2.5 text-xs transition-colors"
                          >
                            <p className="font-semibold text-[#122138]">{n.title}</p>
                            <p className="text-[#4B5A70] mt-0.5">{n.detail}</p>
                          </Link>
                        ))
                      )}
                    </div>
                  ) : null}
                </div>

                <Link
                  href="/app/settings"
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D3CAB9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#122138] hover:bg-[#F3EFE7]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#1C6E7D] text-white font-semibold text-[11px]">
                    {activeWorkspace.profile.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="hidden sm:inline max-w-[140px] truncate">
                    {activeWorkspace.profile.name.replace(" (Sample Profile)", "")}
                  </span>
                </Link>
              </>
            ) : (
              <Link href="/auth">
                <Button variant="primary" size="sm">
                  Sign In / Demo
                </Button>
              </Link>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Workspace navigation menu"
            className="fixed inset-0 z-50 lg:hidden flex"
          >
            <div
              className="fixed inset-0 bg-[#122138]/40"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 w-72 max-w-[85vw] bg-white h-full flex flex-col border-r border-[#E6E0D4] p-4">
              <div className="flex items-center justify-between pb-4 border-b border-[#E6E0D4]">
                <VerbalRiseLogo href="/" />
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-lg p-1.5 text-[#69778B] hover:bg-[#F3EFE7] cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
                {APP_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium",
                        active
                          ? "bg-[#122138] text-white"
                          : "text-[#4B5A70] hover:bg-[#F3EFE7]"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
              {activeWorkspace ? (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    signOut();
                    setMobileMenuOpen(false);
                    router.push("/auth");
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  Sign out / Switch
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Workspace Body */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {!hydrated ? (
            <div className="space-y-4">
              <Skeleton className="h-24 w-full" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Skeleton className="h-36" />
                <Skeleton className="h-36" />
                <Skeleton className="h-36" />
              </div>
            </div>
          ) : !activeWorkspace ? (
            <Card className="max-w-xl mx-auto mt-6">
              <CardContent className="p-8 text-center space-y-5">
                <EmptyStateArt className="h-24 w-24 mx-auto" />
                <div className="space-y-2">
                  <Badge variant="teal">No Active Local Profile</Badge>
                  <h1 className="font-display text-2xl font-bold text-[#122138]">
                    Create your growth plan or try the interactive sample
                  </h1>
                  <p className="text-sm text-[#4B5A70]">
                    Your simulations, missions, meetup votes, and progress live locally on your chosen profile.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Link href="/onboarding">
                    <Button variant="primary">
                      Build My Growth Plan
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={enterDemoMode}>
                    Try Sample Demo Profile
                    <Sparkles className="h-4 w-4" />
                  </Button>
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
