import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 min-h-[44px] px-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sc-accent)]",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--sc-accent)] text-[var(--sc-accent-fg)] hover:opacity-90",
        secondary:
          "bg-[var(--sc-bg-secondary)] text-[var(--sc-fg)] border border-[var(--sc-border)] hover:opacity-85",
        outline:
          "border border-[var(--sc-border)] bg-transparent text-[var(--sc-fg)] hover:bg-[var(--sc-bg-secondary)]",
        ghost:
          "bg-transparent text-[var(--sc-fg)] hover:bg-[var(--sc-bg-secondary)]",
        destructive:
          "bg-[#C42343] text-white hover:opacity-90 dark:bg-[#FF6B85] dark:text-[#23060C]",
      },
      size: {
        default: "min-h-[44px] px-4 py-2",
        sm: "min-h-[44px] px-3 py-1.5 text-sm",
        lg: "min-h-[48px] px-6 py-2.5 text-base",
        icon: "h-11 w-11 min-h-[44px] min-w-[44px] p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";
