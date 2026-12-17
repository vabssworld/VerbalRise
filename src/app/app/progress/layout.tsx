import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Progress & Insights",
  description: "Track practice history, mission reflections, skill breakdowns, and consistency.",
};

export default function ProgressLayout({ children }: { children: React.ReactNode }) {
  return children;
}
