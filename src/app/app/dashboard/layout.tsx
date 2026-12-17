import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your personalised VerbalRise growth plan, daily practice, missions, and streak.",
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
