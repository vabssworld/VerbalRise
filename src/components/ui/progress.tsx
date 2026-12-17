import * as React from "react";
import { cn } from "@/lib/utils";

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  max?: number;
  tone?: "teal" | "coral" | "success";
  label?: string;
}

const toneClasses: Record<NonNullable<ProgressProps["tone"]>, string> = {
  teal: "bg-[#1C6E7D]",
  coral: "bg-[#E46036]",
  success: "bg-[#267355]",
};

export function Progress({
  value,
  max = 100,
  tone = "teal",
  label,
  className,
  ...props
}: ProgressProps) {
  const safeMax = max <= 0 ? 100 : max;
  const pct = Math.min(100, Math.max(0, Math.round((value / safeMax) * 100)));

  return (
    <div
      role="progressbar"
      aria-label={label ?? "Progress"}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.min(safeMax, Math.max(0, value))}
      className={cn(
        "h-2.5 w-full overflow-hidden rounded-full bg-[#EBE5DA]",
        className
      )}
      {...props}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-300 ease-out",
          toneClasses[tone]
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
