import * as React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "teal" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
}

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-[#E46036] text-white hover:bg-[#C94A22] active:bg-[#B23F1B] shadow-xs border border-transparent",
  secondary:
    "bg-[#122138] text-white hover:bg-[#1E3354] active:bg-[#0D182A] shadow-xs border border-transparent",
  teal: "bg-[#1C6E7D] text-white hover:bg-[#145460] active:bg-[#0F424B] shadow-xs border border-transparent",
  outline:
    "bg-white text-[#122138] border border-[#D3CAB9] hover:bg-[#F3EFE7] hover:border-[#B9AE9A] active:bg-[#EBE5DA]",
  ghost:
    "bg-transparent text-[#122138] hover:bg-[#F3EFE7] active:bg-[#EBE5DA] border border-transparent",
  danger:
    "bg-[#C23B3B] text-white hover:bg-[#A62E2E] active:bg-[#8E2525] border border-transparent",
};

const sizeClasses: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-8 px-3 text-xs font-medium rounded-lg gap-1.5",
  md: "h-10 px-4 text-sm font-medium rounded-xl gap-2",
  lg: "h-12 px-6 text-base font-semibold rounded-xl gap-2",
  icon: "h-9 w-9 rounded-lg justify-center",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:pointer-events-none disabled:opacity-50 select-none",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
