import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "City Meetups & Voting",
  description: "Vote on local speaking circles and propose meetups in Bengaluru and Indian cities.",
};

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
