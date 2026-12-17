import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "neutral" | "teal" | "coral" | "success" | "warning" | "outline";
}

const badgeStyles: Record<NonNullable<BadgeProps["variant"]>, string> = {
  neutral: "bg-[#F3EFE7] text-[#4B5A70] border border-[#E6E0D4]",
  teal: "bg-[#EAF4F5] text-[#145460] border border-[#C6E2E6]",
  coral: "bg-[#FDF0EB] text-[#B8431D] border border-[#F6D3C6]",
  success: "bg-[#ECF6F1] text-[#1E5C44] border border-[#C4E3D4]",
  warning: "bg-[#FDF5E9] text-[#9A5810] border border-[#F3DCBA]",
  outline: "bg-white text-[#122138] border border-[#D3CAB9]",
};

export function Badge({ className, variant = "neutral", ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium leading-5 whitespace-nowrap",
        badgeStyles[variant],
        className
      )}
      {...props}
    />
  );
}
