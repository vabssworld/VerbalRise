import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pilot Pricing",
  description: "Explore VerbalRise starter access and proposed pilot sprint passes.",
};

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
