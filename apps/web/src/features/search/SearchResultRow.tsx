import * as React from "react";
import { useTranslation } from "react-i18next";
import type {
  DictionaryEntry,
  SearchMatchReason,
} from "@sheng-ci/dictionary-core";
import { cn, getHskBandStyle } from "@/lib/utils";
import { useAppPreferences } from "@/providers/app-providers";

export interface SearchResultRowProps {
  entry: DictionaryEntry;
  matchReason: SearchMatchReason;
  isSelected?: boolean;
  onSelect: () => void;
  onKeyDown?: React.KeyboardEventHandler<HTMLButtonElement>;
}

export const SearchResultRow = React.forwardRef<
  HTMLButtonElement,
  SearchResultRowProps
>(({ entry, matchReason, isSelected = false, onSelect, onKeyDown }, ref) => {
  const { t } = useTranslation();
  const { resolvedTheme } = useAppPreferences();
  const isDark = resolvedTheme === "dark";
  const hskStyle = getHskBandStyle(entry.hskLevel, isDark);
  const primaryGloss = entry.senses[0]?.definitionVi ?? "";

  return (
    <button
      ref={ref}
      type="button"
      onClick={onSelect}
      onKeyDown={onKeyDown}
      aria-current={isSelected ? "true" : undefined}
      className={cn(
        "flex min-h-[68px] w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors cursor-pointer",
        "hover:bg-[var(--sc-bg-secondary)]",
        "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sc-accent)]",
        isSelected && "bg-[#E6F4F0]/60 dark:bg-[#0E2E26]/60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <span
            lang="zh-Hans"
            className="font-hanzi-headword shrink-0 text-[32px] leading-[1.15] text-[var(--sc-fg)]"
          >
            {entry.simplified}
          </span>
          <span className="font-pinyin truncate text-sm text-[var(--sc-muted)]">
            {entry.pinyinToned}
          </span>
          {!entry.isVerified && (
            <span
              role="img"
              aria-label={t("search.unverifiedDotLabel")}
              title={t("search.unverifiedDotLabel")}
              className="inline-block h-2.5 w-2.5 shrink-0 self-center rounded-full bg-[#B86A00] dark:bg-[#F0B44C]"
            />
          )}
        </div>
        <span
          className="inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap"
          style={{
            backgroundColor: hskStyle.bg,
            color: hskStyle.text,
            borderColor: hskStyle.border,
          }}
        >
          {entry.hskLevel !== null
            ? t("wordDetail.hskBadge", { level: entry.hskLevel })
            : t("wordDetail.outsideHsk")}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate text-sm leading-normal text-[var(--sc-fg)]">
          {primaryGloss}
        </p>
        <span className="shrink-0 text-xs text-[var(--sc-muted)]">
          {t(`search.matchReason.${matchReason}`)}
        </span>
      </div>
    </button>
  );
});
SearchResultRow.displayName = "SearchResultRow";
