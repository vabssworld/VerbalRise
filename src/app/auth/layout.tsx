import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In & Demo Entry",
  description: "Create a local profile, sign in, or launch the VerbalRise interactive sample workspace.",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
