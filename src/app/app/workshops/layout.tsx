import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Workshops & Simulated Bookings",
  description: "Reserve demo seats in live facilitated workshops and preview planned VR pilots.",
};

export default function WorkshopsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
