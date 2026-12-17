import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Settings & Data Export",
  description: "Manage local profile settings, growth goals, JSON export, and demo reset.",
};

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
