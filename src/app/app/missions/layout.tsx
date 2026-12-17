import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Personal Growth Missions",
  description: "Real-world confidence missions paired with reflection verification.",
};

export default function MissionsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
