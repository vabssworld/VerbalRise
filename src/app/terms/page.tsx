import type { Metadata } from "next";
import Link from "next/link";
import { PublicFooter } from "@/components/layout/public-footer";
import { PublicHeader } from "@/components/layout/public-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms of Service — VerbalRise",
  description:
    "Terms of Service governing VerbalRise accounts, subscriptions, UPI verification, cohort participation, and AI coaching tools.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
      <PublicHeader />
      <main className="flex-1 mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="space-y-2">
          <Badge variant="coral">Platform Terms</Badge>
          <h1 className="font-display text-3xl font-bold text-[#122138]">
            VerbalRise Terms of Service
          </h1>
          <p className="text-sm text-[#4B5A70]">
            Last updated: December 2026
          </p>
        </div>

        <Card>
          <CardContent className="p-6 sm:p-8 space-y-6 text-sm text-[#4B5A70] leading-relaxed">
            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                1. Account Eligibility &amp; Verification
              </h2>
              <p>
                You must register with accurate full name, email address, and mobile contact number, and accept these Terms and our{" "}
                <Link href="/privacy" className="text-[#1C6E7D] font-medium hover:underline">
                  Privacy Policy
                </Link>
                . Accounts must verify email ownership before accessing personalized practice, voice analysis, or event bookings. Sharing accounts or impersonating another individual is strictly prohibited.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                2. Coaching Disclaimer
              </h2>
              <p>
                VerbalRise provides structured communication scenarios, real-world exercises, and observable speaking-delivery indicators for educational skill-building. Feedback is not clinical therapy, medical guidance, or scientific personality evaluation.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                3. Subscriptions, Payments &amp; UPI Verification
              </h2>
              <p>
                Premium tiers (Student Premium ₹199/month and Professional Premium ₹399/month) unlock extended limits upon verified payment confirmation. When paying via UPI QR, submitting a UTR / transaction reference places your order into a verification queue until reconciled against received funds; benefits activate immediately upon confirmation. Submitting false or duplicate transaction references may lead to account suspension.
              </p>
            </section>

            <section className="space-y-2">
              <h2 className="font-display text-lg font-bold text-[#122138]">
                4. Meetups, Workshops &amp; Cohort Chat Conduct
              </h2>
              <p>
                Confirmed bookings grant entry to that event&apos;s cohort group chat. Participants must keep cohort discussions respectful and constructive. Harassment, spam, unsolicited promotions, or sharing others&apos; private information results in immediate removal from the cohort chat and potential account suspension. Cancelling a booking closes access to the associated event chat.
              </p>
            </section>
          </CardContent>
        </Card>
      </main>
      <PublicFooter />
    </div>
  );
}
