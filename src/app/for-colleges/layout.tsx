import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "For Colleges & Institutions",
  description: "Bring structured student communication programmes, workshops, and peer circles to campus.",
};

export default function ForCollegesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
