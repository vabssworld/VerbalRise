import Link from "next/link";
import { cn } from "@/lib/utils";

export function VerbalRiseLogo({
  href = "/",
  showTagline = false,
  className,
}: {
  href?: string;
  showTagline?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 group focus:outline-none",
        className
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#122138] text-white shadow-xs transition-transform group-hover:scale-[1.03]">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 17C5 13 8 10 12 10C16 10 19 7 19 4"
            stroke="#FAF8F4"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M5 20H19"
            stroke="#E46036"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="19" cy="4" r="2.2" fill="#E46036" />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold tracking-tight text-[#122138]">
          Verbal<span className="text-[#E46036]">Rise</span>
        </span>
        {showTagline ? (
          <span className="text-[11px] font-medium text-[#69778B] mt-0.5">
            From practice to presence.
          </span>
        ) : null}
      </span>
    </Link>
  );
}
