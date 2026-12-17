import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Practice Arena",
  description: "Interactive multi-turn conversation simulator and rule-based coaching feedback.",
};

export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
