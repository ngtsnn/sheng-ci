import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type = "text", ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex min-h-[44px] w-full rounded-lg border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3.5 py-2 text-base text-[var(--sc-fg)] placeholder:text-[var(--sc-muted)] transition-colors disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--sc-accent)]",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
