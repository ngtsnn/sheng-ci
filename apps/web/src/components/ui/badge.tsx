import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "accent" | "warning" | "danger" | "neutral" | "outline";
}

const variantClasses: Record<NonNullable<BadgeProps["variant"]>, string> = {
  default:
    "bg-[var(--sc-bg-secondary)] text-[var(--sc-fg)] border border-[var(--sc-border)]",
  accent:
    "bg-[#E6F4F0] text-[#0B5A49] border border-[#9ED4C6] dark:bg-[#0E2E26] dark:text-[#7CE0C6] dark:border-[#1E5C4D]",
  warning:
    "bg-[#FEF4E1] text-[#7A4500] border border-[#F0CE86] dark:bg-[#2F2108] dark:text-[#F6CB74] dark:border-[#6B4A10]",
  danger:
    "bg-[#FDECEF] text-[#9E1632] border border-[#F3BCC7] dark:bg-[#32121A] dark:text-[#FFA3B4] dark:border-[#6D2535]",
  neutral:
    "bg-[#EEF1F3] text-[#434E54] border border-[#CBD3D7] dark:bg-[#1E2529] dark:text-[#C5D0D6] dark:border-[#354147]",
  outline:
    "bg-transparent text-[var(--sc-fg)] border border-[var(--sc-border)]",
};

export function Badge({
  className,
  variant = "default",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        variantClasses[variant],
        className,
      )}
      {...props}
    />
  );
}
