import * as React from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { AlertCircle, X } from "lucide-react";
import type { DictionaryEntry } from "@sheng-ci/dictionary-core";
import { Button } from "@/components/ui/button";
import { useDictionaryRepository } from "@/data/repository-context";
import { AppShell } from "@/features/shell";
import { CreditsPage } from "@/features/credits";
import { SettingsPage } from "@/features/settings";
import { SearchPage } from "@/features/search";
import {
  WordDetail,
  WordDetailPage,
  WordDetailSheet,
} from "@/features/word-detail";
import { NotebookPage } from "@/features/notebook";
import { ReportErrorDialog } from "@/features/reports";

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

function useIsDesktopLg(): boolean {
  const [matches, setMatches] = React.useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    setMatches(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return matches;
}

function HomeRoute({
  onOpenReport,
}: {
  onOpenReport: (entry: DictionaryEntry) => void;
}) {
  const isDesktop = useIsDesktopLg();
  const navigate = useNavigate();
  const { repository } = useDictionaryRepository();

  const [selectedEntry, setSelectedEntry] =
    React.useState<DictionaryEntry | null>(null);
  const [resultList, setResultList] = React.useState<DictionaryEntry[]>([]);

  const relatedReqIdRef = React.useRef(0);
  const relatedAbortRef = React.useRef<AbortController | null>(null);
  const asideRef = React.useRef<HTMLElement | null>(null);

  React.useEffect(() => {
    asideRef.current?.scrollTo({ top: 0 });
  }, [selectedEntry?.id]);

  const cancelRelatedRequest = React.useCallback(() => {
    relatedReqIdRef.current += 1;
    relatedAbortRef.current?.abort();
    relatedAbortRef.current = null;
  }, []);

  React.useEffect(() => {
    return () => {
      cancelRelatedRequest();
    };
  }, [cancelRelatedRequest]);

  const handleSelectEntry = React.useCallback(
    (entry: DictionaryEntry, results: DictionaryEntry[], index: number) => {
      cancelRelatedRequest();
      setResultList(results);
      if (isDesktop) {
        setSelectedEntry(entry);
      } else {
        navigate(`/word/${encodeURIComponent(entry.id)}`, {
          state: { entryIds: results.map((item) => item.id), index },
        });
      }
    },
    [cancelRelatedRequest, isDesktop, navigate],
  );

  const handleSelectRelated = React.useCallback(
    (entryId: string) => {
      if (!isDesktop) {
        navigate(`/word/${encodeURIComponent(entryId)}`);
        return;
      }
      const existing = resultList.find((item) => item.id === entryId);
      if (existing) {
        cancelRelatedRequest();
        setSelectedEntry(existing);
        return;
      }

      cancelRelatedRequest();
      const requestId = relatedReqIdRef.current;
      const controller = new AbortController();
      relatedAbortRef.current = controller;

      void repository
        .getEntry(entryId, { signal: controller.signal })
        .then((found) => {
          if (relatedReqIdRef.current !== requestId) return;
          if (found) setSelectedEntry(found);
        })
        .catch((err: unknown) => {
          if (relatedReqIdRef.current !== requestId || isAbortError(err)) {
            return;
          }
          // Ignore non-fatal related lookup failure to keep current entry open
        });
    },
    [cancelRelatedRequest, isDesktop, navigate, repository, resultList],
  );

  const currentIndex = selectedEntry
    ? resultList.findIndex((item) => item.id === selectedEntry.id)
    : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < resultList.length - 1;

  return (
    <div className="mx-auto flex w-full justify-center gap-6 px-4 py-5 lg:px-6">
      <div className="w-full min-w-0 max-w-[680px]">
        <SearchPage
          selectedEntryId={isDesktop ? (selectedEntry?.id ?? null) : null}
          onSelectEntry={handleSelectEntry}
        />
      </div>

      {isDesktop && selectedEntry ? (
        <aside
          ref={asideRef}
          aria-label={selectedEntry.simplified}
          className="sticky top-5 hidden h-[calc(100dvh-2.5rem)] w-[400px] shrink-0 overflow-y-auto overscroll-contain rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-5 pb-8 lg:block"
        >
          <WordDetail
            entry={selectedEntry}
            mode="page"
            headingLevel={2}
            showPrevNext={resultList.length > 1 && currentIndex >= 0}
            hasPrev={hasPrev}
            hasNext={hasNext}
            onPrev={() => {
              cancelRelatedRequest();
              const prev = hasPrev ? resultList[currentIndex - 1] : undefined;
              if (prev) setSelectedEntry(prev);
            }}
            onNext={() => {
              cancelRelatedRequest();
              const next = hasNext ? resultList[currentIndex + 1] : undefined;
              if (next) setSelectedEntry(next);
            }}
            onClose={() => {
              cancelRelatedRequest();
              setSelectedEntry(null);
            }}
            onSelectEntryId={handleSelectRelated}
            onOpenReport={onOpenReport}
          />
        </aside>
      ) : null}
    </div>
  );
}

function NotebookRoute({
  onOpenReport,
}: {
  onOpenReport: (entry: DictionaryEntry) => void;
}) {
  const { t } = useTranslation();
  const { repository } = useDictionaryRepository();
  const [sheetEntry, setSheetEntry] = React.useState<DictionaryEntry | null>(
    null,
  );
  const [loadNotice, setLoadNotice] = React.useState<string | null>(null);
  const requestIdRef = React.useRef(0);
  const abortRef = React.useRef<AbortController | null>(null);

  const cancelSheetRequest = React.useCallback(() => {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  React.useEffect(() => {
    return () => {
      cancelSheetRequest();
    };
  }, [cancelSheetRequest]);

  const loadEntryIntoSheet = React.useCallback(
    (entryId: string) => {
      cancelSheetRequest();
      setLoadNotice(null);
      const requestId = requestIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;

      void repository
        .getEntry(entryId, { signal: controller.signal })
        .then((found) => {
          if (requestIdRef.current !== requestId) return;
          if (!found) {
            setLoadNotice(t("wordDetail.notFoundBody"));
            return;
          }
          setSheetEntry(found);
        })
        .catch((err: unknown) => {
          if (requestIdRef.current !== requestId || isAbortError(err)) return;
          setLoadNotice(t("states.errorTitle"));
        });
    },
    [cancelSheetRequest, repository, t],
  );

  return (
    <>
      {loadNotice ? (
        <div className="mx-auto w-full max-w-3xl px-4 pt-4">
          <div
            role="alert"
            aria-live="assertive"
            className="flex items-center justify-between gap-3 rounded-xl border border-[#F3BCC7] bg-[#FDECEF] px-3.5 py-2 text-sm leading-relaxed text-[#9E1632] dark:border-[#6D2535] dark:bg-[#32121A] dark:text-[#FFA3B4]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{loadNotice}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setLoadNotice(null)}
              aria-label={t("common.dismiss")}
              className="shrink-0 text-current hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
      <NotebookPage onSelectEntry={loadEntryIntoSheet} />
      <WordDetailSheet
        entry={sheetEntry}
        open={sheetEntry !== null}
        onOpenChange={(open) => {
          if (!open) {
            cancelSheetRequest();
            setSheetEntry(null);
          }
        }}
        onSelectEntryId={loadEntryIntoSheet}
        onOpenReport={onOpenReport}
      />
    </>
  );
}

export function App() {
  const [reportEntry, setReportEntry] = React.useState<DictionaryEntry | null>(
    null,
  );

  const handleOpenReport = React.useCallback((entry: DictionaryEntry) => {
    setReportEntry(entry);
  }, []);

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomeRoute onOpenReport={handleOpenReport} />} />
        <Route
          path="/word/:entryId"
          element={<WordDetailPage onOpenReport={handleOpenReport} />}
        />
        <Route
          path="/notebook"
          element={<NotebookRoute onOpenReport={handleOpenReport} />}
        />
        <Route path="/credits" element={<CreditsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <ReportErrorDialog
        entry={reportEntry}
        open={reportEntry !== null}
        onOpenChange={(open) => {
          if (!open) setReportEntry(null);
        }}
      />
    </AppShell>
  );
}
