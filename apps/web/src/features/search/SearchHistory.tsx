import { useTranslation } from "react-i18next";
import { Clock, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface SearchHistoryProps {
  items: string[];
  onSelect: (query: string) => void;
  onRemove: (query: string) => void;
  onClearAll: () => void;
}

export function SearchHistory({
  items,
  onSelect,
  onRemove,
  onClearAll,
}: SearchHistoryProps) {
  const { t } = useTranslation();

  if (items.length === 0) return null;

  return (
    <section aria-labelledby="search-history-heading" className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2
          id="search-history-heading"
          className="text-xs font-semibold uppercase tracking-wide text-[var(--sc-muted)]"
        >
          {t("search.historyTitle")}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onClearAll}
          className="px-2 text-xs text-[var(--sc-muted)] hover:text-[var(--sc-fg)]"
        >
          {t("search.clearHistory")}
        </Button>
      </div>
      <ul className="divide-y divide-[var(--sc-separator)] overflow-hidden rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)]">
        {items.map((query) => (
          <li key={query} className="flex items-center">
            <button
              type="button"
              onClick={() => onSelect(query)}
              className="flex min-h-[44px] flex-1 items-center gap-3 px-3.5 py-2 text-left text-sm text-[var(--sc-fg)] transition-colors hover:bg-[var(--sc-bg-secondary)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--sc-accent)]"
            >
              <Clock
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[var(--sc-muted)]"
              />
              <span className="truncate">{query}</span>
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => onRemove(query)}
              aria-label={t("search.removeHistoryItem", { query })}
              className="shrink-0 rounded-none text-[var(--sc-muted)] hover:text-[var(--sc-fg)]"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
