import Link from "next/link";
import { VerbalRiseLogo } from "@/components/brand/verbalrise-logo";

export function PublicFooter() {
  return (
    <footer className="mt-auto border-t border-[#E6E0D4] bg-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-1">
            <VerbalRiseLogo showTagline />
            <p className="text-xs text-[#4B5A70] leading-relaxed max-w-xs">
              Personalised communication practice, real-world confidence missions,
              and local peer circles for college students and early-career builders.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#69778B]">
              Product
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B5A70]">
              <li>
                <Link href="/onboarding" className="hover:text-[#122138]">
                  Build Growth Plan
                </Link>
              </li>
              <li>
                <Link href="/app/practice" className="hover:text-[#122138]">
                  Practice Arena
                </Link>
              </li>
              <li>
                <Link href="/app/missions" className="hover:text-[#122138]">
                  Growth Missions
                </Link>
              </li>
              <li>
                <Link href="/app/progress" className="hover:text-[#122138]">
                  Personal Insights
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#69778B]">
              Real-World Connection
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B5A70]">
              <li>
                <Link href="/app/community" className="hover:text-[#122138]">
                  Peer Challenges
                </Link>
              </li>
              <li>
                <Link href="/app/events" className="hover:text-[#122138]">
                  City Meetups & Voting
                </Link>
              </li>
              <li>
                <Link href="/app/workshops" className="hover:text-[#122138]">
                  Workshops & Pilot VR
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#69778B]">
              Partners & Access
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-[#4B5A70]">
              <li>
                <Link href="/for-colleges" className="hover:text-[#122138]">
                  For Colleges & Campuses
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="hover:text-[#122138]">
                  Plans &amp; Pricing
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-[#122138]">
                  Sign In / Register
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-[#122138]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-[#122138]">
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-t border-[#E6E0D4] pt-6 text-xs text-[#69778B]">
          <p>
            VerbalRise • Personalised communication development, AI voice delivery coaching, and local cohort meetups.
          </p>
          <p>Built for real practice, honest feedback, and human connection.</p>
        </div>
      </div>
    </footer>
  );
}
