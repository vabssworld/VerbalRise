"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";
import { useApp } from "@/components/providers/app-provider";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#practice-preview", label: "Practice" },
  { href: "/app/community", label: "Community" },
  { href: "/app/workshops", label: "Workshops" },
  { href: "/for-colleges", label: "For Colleges" },
  { href: "/pricing", label: "Pricing" },
];

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const { hydrated, session } = useApp();

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E0D4] bg-[#FAF8F4]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <VerbalRiseLogo href="/" className="shrink-0" />

        <nav
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#4B5A70]"
          aria-label="Public navigation"
        >
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:text-[#122138] transition-colors whitespace-nowrap"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {hydrated && session ? (
            <>
              <Link
                href="/app/settings"
                className="text-xs font-medium text-[#4B5A70] hover:text-[#122138] px-2"
              >
                {session.displayName} ({session.planName})
              </Link>
              <Link href="/app/dashboard">
                <Button variant="primary" size="sm">
                  Open Dashboard
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/auth?mode=login">
                <Button variant="ghost" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/auth?mode=register">
                <Button variant="primary" size="sm">
                  Start Growing
                </Button>
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden rounded-lg p-2 text-[#122138] hover:bg-[#EFECE5]"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((v) => !v)}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E6E0D4] bg-[#FAF8F4] px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block rounded-xl px-3 py-2 text-sm font-medium text-[#122138] hover:bg-[#EFECE5]"
            >
              {item.label}
            </Link>
          ))}
          <div className="pt-2 border-t border-[#E6E0D4] flex flex-col gap-2">
            {hydrated && session ? (
              <Link href="/app/dashboard" onClick={() => setMobileOpen(false)}>
                <Button variant="primary" className="w-full">
                  Open Dashboard ({session.displayName})
                </Button>
              </Link>
            ) : (
              <>
                <Link href="/auth?mode=login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" className="w-full">
                    Sign In
                  </Button>
                </Link>
                <Link href="/auth?mode=register" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Start Growing
                  </Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
