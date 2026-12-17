"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowRight } from "lucide-react";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/app/practice", label: "Practice" },
  { href: "/app/community", label: "Community" },
  { href: "/app/workshops", label: "Workshops" },
  { href: "/for-colleges", label: "For Colleges" },
  { href: "/pricing", label: "Pricing" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const { hydrated, activeWorkspace } = useApp();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E0D4] bg-[#FAF8F4]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <VerbalRiseLogo />

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4B5A70]"
        >
          {NAV_LINKS.map((item) => {
            const active =
              item.href !== "/#how-it-works" && pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "transition-colors hover:text-[#122138]",
                  active && "text-[#122138] font-semibold"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-3">
          {hydrated && activeWorkspace ? (
            <>
              <Link
                href="/auth"
                className="text-sm font-medium text-[#4B5A70] hover:text-[#122138] px-2 py-1"
              >
                Switch Profile
              </Link>
              <Link href="/app/dashboard">
                <Button variant="primary" size="md">
                  Open Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/auth"
                className="text-sm font-medium text-[#122138] hover:text-[#1C6E7D] px-3 py-2 rounded-xl"
              >
                Sign In
              </Link>
              <Link href="/onboarding">
                <Button variant="primary" size="md">
                  Start Growing
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D3CAB9] bg-white text-[#122138] cursor-pointer"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="lg:hidden border-t border-[#E6E0D4] bg-white px-4 py-4 space-y-3">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium text-[#122138] hover:bg-[#FAF8F4]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="pt-2 border-t border-[#E6E0D4] flex flex-col gap-2">
            <Link href="/auth" onClick={() => setMobileOpen(false)}>
              <Button variant="outline" className="w-full">
                {hydrated && activeWorkspace ? "Switch Local Profile" : "Sign In / Try Demo"}
              </Button>
            </Link>
            <Link
              href={hydrated && activeWorkspace ? "/app/dashboard" : "/onboarding"}
              onClick={() => setMobileOpen(false)}
            >
              <Button variant="primary" className="w-full">
                {hydrated && activeWorkspace ? "Open Dashboard" : "Start Growing"}
              </Button>
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
