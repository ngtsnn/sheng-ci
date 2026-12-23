import { ShieldAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

export interface UnverifiedBannerProps {
  className?: string;
}

export function UnverifiedBanner({ className }: UnverifiedBannerProps) {
  const { t } = useTranslation();

  return (
    <div
      role="note"
      data-testid="unverified-banner"
      className={cn(
        // Amber caution palette — unchecked != wrong (never red)
        "flex items-start gap-3 rounded-xl border border-[#F0CE86] bg-[#FEF4E1] p-4 text-[#7A4500] dark:border-[#6B4A10] dark:bg-[#2F2108] dark:text-[#F6CB74]",
        className,
      )}
    >
      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <div className="space-y-1">
        <p className="text-sm font-semibold leading-snug">
          {t("wordDetail.unverifiedBannerTitle")}
        </p>
        <p className="text-sm leading-[1.6] opacity-95">
          {t("wordDetail.unverifiedBannerBody")}
        </p>
      </div>
    </div>
  );
}
