import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  AlertCircle,
  BookMarked,
  ExternalLink,
  Loader2,
  RefreshCw,
  SearchX,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function SearchLoadingSkeleton({ rows = 4 }: { rows?: number }) {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-live="polite"
      className="divide-y divide-[var(--sc-separator)] overflow-hidden rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)]"
    >
      <span className="sr-only">{t("states.loading")}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="space-y-2.5 px-4 py-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-5 w-14 rounded-full" />
          </div>
          <Skeleton className="h-4 w-3/4" />
        </div>
      ))}
    </div>
  );
}

export function SearchSlowBar({ onSkip }: { onSkip: () => void }) {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] px-4 py-2 text-sm text-[var(--sc-fg)]"
    >
      <div className="flex items-center gap-2">
        <Loader2
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-[var(--sc-accent)] sc-spin"
        />
        <span>{t("states.slow")}</span>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onSkip}>
        {t("states.slowSkip")}
      </Button>
    </div>
  );
}

export function SearchOfflineState() {
  const { t } = useTranslation();

  return (
    <Card className="bg-[var(--sc-surface)]">
      <CardContent className="flex flex-col items-start gap-3 p-5">
        <div className="flex items-center gap-2.5 text-[var(--sc-fg)]">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--sc-bg-secondary)] text-[var(--sc-muted)]">
            <WifiOff aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="text-base font-semibold">
            {t("states.offlineTitle")}
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-[var(--sc-muted)]">
          {t("states.offlineBody")}
        </p>
        <Link
          to="/notebook"
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)] px-4 py-2 text-sm font-medium text-[var(--sc-fg)] transition-colors hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sc-accent)]"
        >
          <BookMarked aria-hidden="true" className="h-4 w-4" />
          {t("states.offlineOpenNotebook")}
        </Link>
      </CardContent>
    </Card>
  );
}

export function SearchErrorState({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();

  return (
    <Card className="bg-[var(--sc-surface)]">
      <CardContent className="flex flex-col items-start gap-3 p-5">
        <div className="flex items-center gap-2.5 text-[var(--sc-fg)]">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#FDECEF] text-[#9E1632] dark:bg-[#32121A] dark:text-[#FFA3B4]">
            <AlertCircle aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="text-base font-semibold">{t("states.errorTitle")}</h2>
        </div>
        <p className="text-sm leading-relaxed text-[var(--sc-muted)]">
          {t("states.errorBody")}
        </p>
        <Button type="button" variant="secondary" onClick={onRetry}>
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          {t("common.retry")}
        </Button>
      </CardContent>
    </Card>
  );
}

export function SearchNoResultsState({ query }: { query: string }) {
  const { t } = useTranslation();
  const hanziiUrl = `https://hanzii.net/search/word/${encodeURIComponent(query)}?hl=vi`;
  const googleUrl = `https://www.google.com/search?q=${encodeURIComponent(`${query} tiếng trung nghĩa`)}`;

  return (
    <Card className="bg-[var(--sc-surface)]">
      <CardContent className="flex flex-col items-start gap-3 p-5">
        <div className="flex items-center gap-2.5 text-[var(--sc-fg)]">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--sc-bg-secondary)] text-[var(--sc-muted)]">
            <SearchX aria-hidden="true" className="h-5 w-5" />
          </span>
          <h2 className="text-base font-semibold">
            {t("states.noResultsTitle", { query })}
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-[var(--sc-muted)]">
          {t("states.noResultsBody")}
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <a
            href={hanziiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)] px-4 py-2 text-sm font-medium text-[var(--sc-fg)] transition-colors hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sc-accent)]"
          >
            {t("states.handoffHanzii")}
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </a>
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--sc-border)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--sc-fg)] transition-colors hover:bg-[var(--sc-bg-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sc-accent)]"
          >
            {t("states.handoffGoogle")}
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
