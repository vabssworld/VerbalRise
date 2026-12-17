import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-xl border border-[#D3CAB9] bg-white px-3.5 py-2 text-sm text-[#122138] placeholder:text-[#69778B] transition-colors focus:border-[#1C6E7D] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3EFE7] disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
});
Input.displayName = "Input";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      className={cn(
        "flex min-h-[100px] w-full rounded-xl border border-[#D3CAB9] bg-white px-3.5 py-2.5 text-sm text-[#122138] placeholder:text-[#69778B] transition-colors focus:border-[#1C6E7D] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3EFE7] disabled:opacity-60",
        className
      )}
      {...props}
    />
  );
});
Textarea.displayName = "Textarea";

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        "flex h-10 w-full rounded-xl border border-[#D3CAB9] bg-white px-3.5 py-2 text-sm text-[#122138] transition-colors focus:border-[#1C6E7D] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F3EFE7] disabled:opacity-60",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
Select.displayName = "Select";
