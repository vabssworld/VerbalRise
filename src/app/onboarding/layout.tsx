import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Personalised Onboarding",
  description: "Build a personalised 7, 10, or 30-day confidence and communication growth plan.",
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
