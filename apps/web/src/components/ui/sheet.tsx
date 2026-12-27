import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export const SheetContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    side?: "bottom" | "right";
    closeLabel?: string;
    hideCloseButton?: boolean;
  }
>(
  (
    {
      className,
      children,
      side = "bottom",
      closeLabel = "Đóng",
      hideCloseButton = false,
      ...props
    },
    ref,
  ) => (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "fixed z-50 flex flex-col border-[var(--sc-border)] bg-[var(--sc-surface)] text-[var(--sc-fg)] shadow-2xl overscroll-contain overflow-hidden",
          side === "bottom"
            ? "inset-x-0 bottom-0 max-h-[90dvh] rounded-t-2xl border-t pb-safe"
            : "inset-y-0 right-0 w-full max-w-[420px] border-l",
          "lg:inset-y-0 lg:left-auto lg:right-0 lg:bottom-0 lg:w-[400px] lg:max-h-dvh lg:rounded-none lg:border-t-0 lg:border-l",
          className,
        )}
        {...props}
      >
        {side === "bottom" ? (
          <div className="flex justify-center pt-2.5 pb-1 lg:hidden" aria-hidden="true">
            <div className="h-1.5 w-10 rounded-full bg-[var(--sc-border)]" />
          </div>
        ) : null}
        {children}
        {!hideCloseButton ? (
          <DialogPrimitive.Close
            aria-label={closeLabel}
            className={cn(
              "absolute right-3 inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--sc-muted)] hover:bg-[var(--sc-bg-secondary)] hover:text-[var(--sc-fg)] cursor-pointer",
              side === "bottom" ? "top-4 lg:top-3" : "top-3",
            )}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </DialogPrimitive.Close>
        ) : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  ),
);
SheetContent.displayName = "SheetContent";

export const SheetTitle = DialogPrimitive.Title;
export const SheetDescription = DialogPrimitive.Description;
