import * as React from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  DEFAULT_SEARCH_DEBOUNCE_MS,
  isQueryEligible,
  normalizeQuery,
  type DictionaryEntry,
  type SearchResultItem,
} from "@sheng-ci/dictionary-core";
import { Badge } from "@/components/ui/badge";
import { useDictionaryRepository } from "@/data/repository-context";
import type { DevNetworkSimulation } from "@/data/fixture-repository";
import { cn } from "@/lib/utils";
import { FirstRunCard } from "./FirstRunCard";
import {
  isFirstRunDismissed,
  markFirstRunDismissed,
} from "./first-run-storage";
import { SearchBar } from "./SearchBar";
import { SearchHistory } from "./SearchHistory";
import { SearchResultRow } from "./SearchResultRow";
import {
  SearchErrorState,
  SearchLoadingSkeleton,
  SearchNoResultsState,
  SearchOfflineState,
  SearchSlowBar,
} from "./SearchStates";
import {
  addSearchHistoryItem,
  clearSearchHistory,
  readSearchHistory,
  removeSearchHistoryItem,
  saveSearchHistory,
} from "./search-history";

const SLOW_THRESHOLD_MS = 2000;
const SEARCH_LIMIT = 20;

export interface SearchPageProps {
  selectedEntryId?: string | null;
  onSelectEntry?: (
    entry: DictionaryEntry,
    results: DictionaryEntry[],
    index: number,
  ) => void;
}

type SearchStatus =
  | "idle"
  | "loading"
  | "success"
  | "empty"
  | "offline"
  | "error";

function isAbortError(error: unknown): boolean {
  return (
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

function isOfflineError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  return false;
}

const SIMULATION_OPTIONS: Array<{
  value: DevNetworkSimulation;
  labelKey:
    | "search.devNormal"
    | "search.devSlow"
    | "search.devOffline"
    | "search.devError";
}> = [
  { value: "normal", labelKey: "search.devNormal" },
  { value: "slow", labelKey: "search.devSlow" },
  { value: "offline", labelKey: "search.devOffline" },
  { value: "error", labelKey: "search.devError" },
];

export function SearchPage({
  selectedEntryId = null,
  onSelectEntry,
}: SearchPageProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { repository, mode, simulation, setSimulation, debounceMs } =
    useDictionaryRepository();

  const urlQuery = searchParams.get("q") ?? "";
  const [query, setQuery] = React.useState(urlQuery);
  const [history, setHistory] = React.useState<string[]>(() =>
    readSearchHistory(),
  );
  const [firstRunDismissed, setFirstRunDismissed] = React.useState<boolean>(
    () => isFirstRunDismissed(),
  );

  const [status, setStatus] = React.useState<SearchStatus>("idle");
  const [results, setResults] = React.useState<SearchResultItem[]>([]);
  const [isSlow, setIsSlow] = React.useState(false);
  const [retryToken, setRetryToken] = React.useState(0);

  const searchInputRef = React.useRef<HTMLInputElement | null>(null);
  const rowRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const activeAbortRef = React.useRef<AbortController | null>(null);
  const slowTimerRef = React.useRef<number | null>(null);
  const debounceTimerRef = React.useRef<number | null>(null);
  const skipDebounceRef = React.useRef(false);

  const normalizedQuery = normalizeQuery(query);
  const eligible = isQueryEligible(query);
  const showLatinHint = normalizedQuery.length > 0 && !eligible;
  const effectiveDebounce =
    Number.isFinite(debounceMs) && debounceMs >= 0
      ? debounceMs
      : DEFAULT_SEARCH_DEBOUNCE_MS;

  const clearTimersAndAbort = React.useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (slowTimerRef.current !== null) {
      window.clearTimeout(slowTimerRef.current);
      slowTimerRef.current = null;
    }
    if (activeAbortRef.current) {
      activeAbortRef.current.abort();
      activeAbortRef.current = null;
    }
  }, []);

  const syncUrlQuery = React.useCallback(
    (nextQuery: string) => {
      setSearchParams(
        (prev) => {
          const current = prev.get("q") ?? "";
          if (current === nextQuery) return prev;
          const nextParams = new URLSearchParams(prev);
          if (nextQuery.length > 0) {
            nextParams.set("q", nextQuery);
          } else {
            nextParams.delete("q");
          }
          return nextParams;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // One-way URL -> state sync so browser Back/Forward and active "/" clicks
  // update the input instead of being overwritten by stale local state.
  React.useEffect(() => {
    setQuery((prev) => (prev === urlQuery ? prev : urlQuery));
  }, [urlQuery]);

  // Run debounced search with AbortController and 2s slow timer
  React.useEffect(() => {
    clearTimersAndAbort();
    setIsSlow(false);

    if (!eligible) {
      setResults([]);
      setStatus("idle");
      return;
    }

    const delay = skipDebounceRef.current ? 0 : effectiveDebounce;
    skipDebounceRef.current = false;

    setStatus("loading");

    const runSearch = async () => {
      const controller = new AbortController();
      activeAbortRef.current = controller;

      slowTimerRef.current = window.setTimeout(() => {
        if (!controller.signal.aborted) {
          setIsSlow(true);
        }
      }, SLOW_THRESHOLD_MS);

      try {
        const response = await repository.search(normalizedQuery, {
          limit: SEARCH_LIMIT,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (slowTimerRef.current !== null) {
          window.clearTimeout(slowTimerRef.current);
          slowTimerRef.current = null;
        }
        setIsSlow(false);
        setResults(response.items);
        setStatus(response.items.length > 0 ? "success" : "empty");
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) return;

        if (slowTimerRef.current !== null) {
          window.clearTimeout(slowTimerRef.current);
          slowTimerRef.current = null;
        }
        setIsSlow(false);
        setResults([]);
        setStatus(isOfflineError(error) ? "offline" : "error");
      } finally {
        if (activeAbortRef.current === controller) {
          activeAbortRef.current = null;
        }
      }
    };

    if (delay === 0) {
      void runSearch();
    } else {
      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        void runSearch();
      }, delay);
    }

    return clearTimersAndAbort;
  }, [
    clearTimersAndAbort,
    effectiveDebounce,
    eligible,
    normalizedQuery,
    repository,
    retryToken,
    simulation,
  ]);

  const recordHistory = React.useCallback((rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) return;
    setHistory((prev) => {
      const next = addSearchHistoryItem(prev, trimmed);
      saveSearchHistory(next);
      return next;
    });
  }, []);

  const handleQueryChange = React.useCallback(
    (nextQuery: string) => {
      setQuery(nextQuery);
      syncUrlQuery(nextQuery);
    },
    [syncUrlQuery],
  );

  const handleClear = React.useCallback(() => {
    clearTimersAndAbort();
    setQuery("");
    syncUrlQuery("");
    setResults([]);
    setIsSlow(false);
    setStatus("idle");
  }, [clearTimersAndAbort, syncUrlQuery]);

  const handleSubmit = React.useCallback(
    (submittedValue: string) => {
      if (!isQueryEligible(submittedValue)) return;
      recordHistory(submittedValue);
      if (status === "error" || status === "offline" || status === "idle") {
        skipDebounceRef.current = true;
        setRetryToken((prev) => prev + 1);
      }
    },
    [recordHistory, status],
  );

  const handleSelectHistory = React.useCallback(
    (savedQuery: string) => {
      skipDebounceRef.current = true;
      setQuery(savedQuery);
      syncUrlQuery(savedQuery);
      searchInputRef.current?.focus();
    },
    [syncUrlQuery],
  );

  const handleRemoveHistory = React.useCallback((savedQuery: string) => {
    setHistory((prev) => {
      const next = removeSearchHistoryItem(prev, savedQuery);
      saveSearchHistory(next);
      return next;
    });
  }, []);

  const handleClearAllHistory = React.useCallback(() => {
    setHistory(clearSearchHistory());
  }, []);

  const handleDismissFirstRun = React.useCallback(() => {
    markFirstRunDismissed();
    setFirstRunDismissed(true);
    searchInputRef.current?.focus();
  }, []);

  const handleSkipSlow = React.useCallback(() => {
    clearTimersAndAbort();
    setIsSlow(false);
    setStatus("idle");
  }, [clearTimersAndAbort]);

  const handleRetry = React.useCallback(() => {
    skipDebounceRef.current = true;
    setRetryToken((prev) => prev + 1);
  }, []);

  const handleOpenResult = React.useCallback(
    (index: number) => {
      const item = results[index];
      if (!item) return;
      recordHistory(query);
      const entries = results.map((r) => r.entry);
      if (onSelectEntry) {
        onSelectEntry(item.entry, entries, index);
        return;
      }
      navigate(`/word/${encodeURIComponent(item.entry.id)}`, {
        state: {
          entryIds: entries.map((entry) => entry.id),
          index,
          query,
        },
      });
    },
    [navigate, onSelectEntry, query, recordHistory, results],
  );

  const handleFocusFirstResult = React.useCallback(() => {
    rowRefs.current[0]?.focus();
  }, []);

  const handleRowKeyDown = React.useCallback(
    (index: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "ArrowDown") {
        const next = rowRefs.current[index + 1];
        if (next) {
          event.preventDefault();
          next.focus();
        }
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        if (index === 0) {
          searchInputRef.current?.focus();
        } else {
          rowRefs.current[index - 1]?.focus();
        }
      }
    },
    [],
  );

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-4">
      <h1 className="sr-only">{t("nav.search")}</h1>
      <div className="space-y-2">
        <SearchBar
          value={query}
          onChange={handleQueryChange}
          onClear={handleClear}
          onSubmit={handleSubmit}
          onArrowDown={
            status === "success" && results.length > 0
              ? handleFocusFirstResult
              : undefined
          }
          inputRef={searchInputRef}
        />

        {showLatinHint && (
          <p
            role="status"
            aria-live="polite"
            className="px-1 text-sm text-[var(--sc-muted)]"
          >
            {t("search.minLengthLatin")}
          </p>
        )}

        {mode === "fixture" && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <Badge variant="neutral" className="text-[11px]">
              {t("search.dataSourceFixtureBadge")}
            </Badge>
            <div
              role="group"
              aria-label={t("search.devSimulate")}
              className="flex flex-wrap items-center gap-1"
            >
              {SIMULATION_OPTIONS.map((option) => {
                const active = simulation === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSimulation(option.value)}
                    className={cn(
                      "min-h-[44px] min-w-[44px] rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "border-[var(--sc-accent)] bg-[var(--sc-accent)] text-[var(--sc-accent-fg)]"
                        : "border-[var(--sc-border)] bg-transparent text-[var(--sc-muted)] hover:text-[var(--sc-fg)]",
                    )}
                  >
                    {t(option.labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {isSlow && status === "loading" && (
        <SearchSlowBar onSkip={handleSkipSlow} />
      )}

      {!eligible && (
        <div className="space-y-4">
          {!firstRunDismissed && (
            <FirstRunCard onDismiss={handleDismissFirstRun} />
          )}
          <SearchHistory
            items={history}
            onSelect={handleSelectHistory}
            onRemove={handleRemoveHistory}
            onClearAll={handleClearAllHistory}
          />
          {normalizedQuery.length === 0 && (
            <p className="px-1 text-xs leading-relaxed text-[var(--sc-muted)]">
              {t("search.modeHint")}
            </p>
          )}
        </div>
      )}

      {eligible && status === "loading" && <SearchLoadingSkeleton />}

      {eligible && status === "offline" && <SearchOfflineState />}

      {eligible && status === "error" && (
        <SearchErrorState onRetry={handleRetry} />
      )}

      {eligible && status === "empty" && (
        <SearchNoResultsState query={normalizedQuery} />
      )}

      {eligible && status === "success" && (
        <section aria-label={t("search.resultCount", { count: results.length })} className="space-y-2">
          <div className="px-1 text-xs font-medium text-[var(--sc-muted)]">
            {t("search.resultCount", { count: results.length })}
          </div>
          <ul
            role="list"
            className="divide-y divide-[var(--sc-separator)] overflow-hidden rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)]"
          >
            {results.map((item, index) => (
              <li key={item.entry.id}>
                <SearchResultRow
                  ref={(el) => {
                    rowRefs.current[index] = el;
                  }}
                  entry={item.entry}
                  matchReason={item.matchReason}
                  isSelected={selectedEntryId === item.entry.id}
                  onSelect={() => handleOpenResult(index)}
                  onKeyDown={(event) => handleRowKeyDown(index, event)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
