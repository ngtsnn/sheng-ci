import * as React from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { AlertCircle, ChevronLeft, WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { DictionaryEntry } from "@sheng-ci/dictionary-core";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useDictionaryRepository } from "@/data/repository-context";
import { WordDetail } from "./WordDetail";

interface WordNavState {
  entryIds?: string[];
  index?: number;
}

export interface WordDetailPageProps {
  onOpenReport?: (entry: DictionaryEntry) => void;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function isOfflineError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  return false;
}

export function WordDetailPage({ onOpenReport }: WordDetailPageProps) {
  const { entryId = "" } = useParams<{ entryId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const { repository } = useDictionaryRepository();

  const decodedId = safeDecode(entryId);
  const navState = (location.state ?? null) as WordNavState | null;
  const entryIds = Array.isArray(navState?.entryIds) ? navState.entryIds : [];
  const stateIndex =
    typeof navState?.index === "number"
      ? navState.index
      : entryIds.indexOf(decodedId);
  const showPrevNext = entryIds.length > 1 && stateIndex >= 0;
  const hasPrev = showPrevNext && stateIndex > 0;
  const hasNext = showPrevNext && stateIndex < entryIds.length - 1;

  const [entry, setEntry] = React.useState<DictionaryEntry | null>(null);
  const [status, setStatus] = React.useState<
    "loading" | "ready" | "not_found" | "offline" | "error"
  >("loading");
  const [reloadNonce, setReloadNonce] = React.useState<number>(0);

  React.useEffect(() => {
    if (!decodedId) {
      setEntry(null);
      setStatus("not_found");
      return;
    }

    const controller = new AbortController();
    setStatus("loading");

    repository
      .getEntry(decodedId, { signal: controller.signal })
      .then((found) => {
        if (controller.signal.aborted) return;
        if (!found) {
          setEntry(null);
          setStatus("not_found");
          return;
        }
        setEntry(found);
        setStatus("ready");
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setEntry(null);
        setStatus(isOfflineError(err) ? "offline" : "error");
      });

    return () => {
      controller.abort();
    };
  }, [decodedId, repository, reloadNonce]);

  const handleBack = () => {
    if (window.history.length > 1) {
      void navigate(-1);
    } else {
      void navigate("/");
    }
  };

  const handleNavigateIndex = (nextIndex: number) => {
    const nextId = entryIds[nextIndex];
    if (!nextId) return;
    void navigate(`/word/${encodeURIComponent(nextId)}`, {
      state: { entryIds, index: nextIndex },
      replace: true,
    });
  };

  const handleSelectEntryId = (nextId: string) => {
    void navigate(`/word/${encodeURIComponent(nextId)}`);
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-4">
      {status === "loading" ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-11 w-32" />
          <Skeleton className="h-14 w-48" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-lg" />
        </div>
      ) : null}

      {status === "not_found" ? (
        <div className="space-y-4 py-8 text-center">
          <div className="flex justify-start">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="-ml-2 min-h-[44px]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              {t("wordDetail.backToResults")}
            </Button>
          </div>
          <AlertCircle
            className="mx-auto h-10 w-10 text-[var(--sc-muted)]"
            aria-hidden="true"
          />
          <h1 className="text-lg font-semibold text-[var(--sc-fg)]">
            {t("wordDetail.notFoundTitle")}
          </h1>
          <p className="text-sm text-[var(--sc-muted)]">
            {t("wordDetail.notFoundBody")}
          </p>
        </div>
      ) : null}

      {status === "offline" ? (
        <div className="space-y-4 py-8 text-center" role="status">
          <div className="flex justify-start">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="-ml-2 min-h-[44px]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              {t("wordDetail.backToResults")}
            </Button>
          </div>
          <WifiOff
            className="mx-auto h-10 w-10 text-[var(--sc-muted)]"
            aria-hidden="true"
          />
          <h1 className="text-lg font-semibold text-[var(--sc-fg)]">
            {t("states.offlineTitle")}
          </h1>
          <p className="text-sm text-[var(--sc-muted)]">
            {t("states.offlineBody")}
          </p>
          <Button
            type="button"
            variant="default"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            {t("common.retry")}
          </Button>
        </div>
      ) : null}

      {status === "error" ? (
        <div className="space-y-4 py-8 text-center">
          <div className="flex justify-start">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleBack}
              className="-ml-2 min-h-[44px]"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              {t("wordDetail.backToResults")}
            </Button>
          </div>
          <AlertCircle
            className="mx-auto h-10 w-10 text-[var(--sc-danger)]"
            aria-hidden="true"
          />
          <h1 className="text-lg font-semibold text-[var(--sc-fg)]">
            {t("states.errorTitle")}
          </h1>
          <p className="text-sm text-[var(--sc-muted)]">
            {t("states.errorBody")}
          </p>
          <Button
            type="button"
            variant="default"
            onClick={() => setReloadNonce((n) => n + 1)}
          >
            {t("common.retry")}
          </Button>
        </div>
      ) : null}

      {status === "ready" && entry ? (
        <WordDetail
          entry={entry}
          mode="page"
          showPrevNext={showPrevNext}
          hasPrev={hasPrev}
          hasNext={hasNext}
          onPrev={() => handleNavigateIndex(stateIndex - 1)}
          onNext={() => handleNavigateIndex(stateIndex + 1)}
          onClose={handleBack}
          onSelectEntryId={handleSelectEntryId}
          onOpenReport={onOpenReport}
        />
      ) : null}
    </div>
  );
}
