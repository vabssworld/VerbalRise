import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy — VerbalRise",
  description:
    "How VerbalRise protects your account, voice recordings, payments, location permissions, and cohort chat privacy.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="space-y-2">
          <Badge variant="teal">Privacy &amp; Data Protection</Badge>
          <h1 className="font-display text-3xl font-bold text-[#122138]">
            VerbalRise Privacy Policy
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Last updated: December 2026
          </p>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8 space-y-6 text-sm text-[#4B5A70] leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                1. Information We Collect &amp; Strict Isolation
              </h2>
              <p>
                When you register on VerbalRise, we collect your name, email address, mobile number, city, onboarding preferences, practice transcripts, mission reflections, and workshop or meetup registrations. Passwords are always salted and hashed using cryptographic scrypt — plaintext passwords are never stored or accessible.
              </p>
              <p>
                Every user can view only their own private account details, AI coaching feedback, voice recordings, payments, and personal insights. Your personal email address and mobile number are never displayed on community feeds, peer challenges, or event cohort group chats (only your short display name and voluntary messages are visible to confirmed cohort members).
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                2. Voice Recordings &amp; AI Delivery Coaching
              </h2>
              <p>
                Voice recording and microphone access occur strictly when you grant browser permission and press Start Recording. Before processing any audio clip, VerbalRise requires your explicit consent. Uploaded audio recordings are stored in private encrypted object storage accessible only to your authenticated account. You can stream or permanently delete any stored recording anytime from Practice or Settings, and configure retention preferences.
              </p>
              <p>
                VerbalRise analyses observable speaking delivery metrics (pace, pauses, volume consistency, pitch variation, fillers, structure, relevance) to help you practise. We do not create biometric voiceprints, use your voice for authentication, or claim scientific psychological/personality diagnosis.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                3. Location Permission &amp; Events
              </h2>
              <p>
                Location permission is completely optional and only requested if you click &ldquo;Use Near Me&rdquo; to sort nearby meetups and workshops. VerbalRise never tracks your background location continuously; you can manually choose your city at any time.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                4. Payment &amp; Transaction Privacy
              </h2>
              <p>
                UPI transaction references and payment status history are retained for billing reconciliation and audit integrity. VerbalRise does not store full credit/debit card numbers or UPI PINs.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                5. Export &amp; Account Deletion Rights
              </h2>
              <p>
                Inside <Link href="/app/settings" className="text-[#1C6E7D] font-medium hover:underline">Account Settings</Link>, you can export your complete personal growth records as JSON, log out of all active devices, or submit an account deletion request.
              </p>
            </section>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
