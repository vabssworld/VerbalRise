import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Community & Peer Challenges",
  description: "Peer speaking challenges, cohort groups, and constructive feedback.",
};

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return children;
}
