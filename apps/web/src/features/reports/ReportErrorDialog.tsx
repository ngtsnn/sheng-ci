import * as React from "react";
import { useTranslation } from "react-i18next";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type {
  DictionaryEntry,
  EntryReportCategory,
} from "@sheng-ci/dictionary-core";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { useDictionaryRepository } from "@/data/repository-context";
import { cn } from "@/lib/utils";

export interface ReportErrorDialogProps {
  entry: DictionaryEntry | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REPORT_CATEGORIES: readonly EntryReportCategory[] = [
  "definition_vi",
  "han_viet",
  "pinyin",
  "verdict",
  "other",
];

const MAX_NOTE_LENGTH = 1000;
const NEAR_LIMIT_THRESHOLD = 950;

type SubmitStatus = "idle" | "submitting" | "success" | "error";

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === "AbortError") ||
    (err instanceof Error && err.name === "AbortError")
  );
}

export function ReportErrorDialog({
  entry,
  open,
  onOpenChange,
}: ReportErrorDialogProps) {
  const { t, i18n } = useTranslation();
  const { repository } = useDictionaryRepository();

  const [category, setCategory] =
    React.useState<EntryReportCategory>("definition_vi");
  const [note, setNote] = React.useState("");
  const [status, setStatus] = React.useState<SubmitStatus>("idle");

  const noteId = React.useId();
  const counterId = React.useId();
  const entryId = entry?.id ?? null;

  const requestIdRef = React.useRef(0);
  const abortRef = React.useRef<AbortController | null>(null);

  React.useEffect(() => {
    if (open) {
      setCategory("definition_vi");
      setNote("");
      setStatus("idle");
    }
    return () => {
      requestIdRef.current += 1;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [open, entryId]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!entry || status === "submitting" || status === "success") return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const requestId = ++requestIdRef.current;

    setStatus("submitting");
    try {
      const result = await repository.submitReport(
        {
          entryId: entry.id,
          category,
          note: note.trim() || undefined,
        },
        { signal: controller.signal },
      );
      if (requestIdRef.current !== requestId) return;
      if (!result.ok) {
        setStatus("error");
        return;
      }
      setStatus("success");
    } catch (err: unknown) {
      if (requestIdRef.current !== requestId || isAbortError(err)) return;
      setStatus("error");
    }
  };

  return (
    <Dialog open={open && entry !== null} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={t("common.close")}>
        <DialogTitle>{t("report.title")}</DialogTitle>
        <DialogDescription className="leading-relaxed">
          {t("report.description")}
        </DialogDescription>

        {entry && (
          <div className="mt-4">
            <div className="mb-4 flex flex-wrap items-baseline gap-2.5 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)] px-3.5 py-2.5">
              <span className="font-hanzi-headword text-2xl leading-snug text-[var(--sc-fg)]">
                {entry.simplified}
              </span>
              <span className="font-pinyin text-sm font-medium text-[var(--sc-muted)]">
                {entry.pinyinToned}
              </span>
            </div>

            {status === "success" ? (
              <div className="space-y-4">
                <div
                  role="status"
                  aria-live="polite"
                  className="flex items-center gap-2.5 rounded-xl border border-[#9ED4C6] bg-[#E6F4F0] px-3.5 py-3 text-sm leading-relaxed text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]"
                >
                  <CheckCircle2
                    className="h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{t("report.success")}</span>
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    className="w-full sm:w-auto"
                  >
                    {t("common.close")}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <fieldset disabled={status === "submitting"}>
                  <legend className="mb-2 text-sm font-medium leading-relaxed text-[var(--sc-fg)]">
                    {t("report.categoryLabel")}
                  </legend>
                  <div className="space-y-2">
                    {REPORT_CATEGORIES.map((item) => {
                      const selected = category === item;
                      return (
                        <label
                          key={item}
                          className={cn(
                            "flex min-h-[44px] w-full cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2 text-sm leading-relaxed transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--sc-accent)]",
                            selected
                              ? "border-[var(--sc-accent)] bg-[#E6F4F0]/60 text-[var(--sc-fg)] dark:bg-[#0E2E26]/70"
                              : "border-[var(--sc-border)] bg-[var(--sc-surface)] text-[var(--sc-fg)] hover:bg-[var(--sc-bg-secondary)]",
                          )}
                        >
                          <input
                            type="radio"
                            name="report-category"
                            value={item}
                            checked={selected}
                            onChange={() => setCategory(item)}
                            className="sr-only"
                          />
                          <span
                            aria-hidden="true"
                            className={cn(
                              "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                              selected
                                ? "border-[var(--sc-accent)]"
                                : "border-[var(--sc-muted)]",
                            )}
                          >
                            {selected && (
                              <span className="h-2 w-2 rounded-full bg-[var(--sc-accent)]" />
                            )}
                          </span>
                          <span>{t(`report.categories.${item}`)}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <div>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2">
                    <label
                      htmlFor={noteId}
                      className="text-sm font-medium leading-relaxed text-[var(--sc-fg)]"
                    >
                      {t("report.noteLabel")}
                    </label>
                    <span
                      id={counterId}
                      className="text-xs tabular-nums text-[var(--sc-muted)]"
                    >
                      {note.length} / {MAX_NOTE_LENGTH}
                    </span>
                  </div>
                  {note.length >= NEAR_LIMIT_THRESHOLD ? (
                    <span role="status" aria-live="polite" className="sr-only">
                      {i18n.language === "en"
                        ? `${MAX_NOTE_LENGTH - note.length} characters remaining`
                        : `Còn lại ${MAX_NOTE_LENGTH - note.length} ký tự`}
                    </span>
                  ) : null}
                  <textarea
                    id={noteId}
                    aria-describedby={counterId}
                    rows={4}
                    maxLength={MAX_NOTE_LENGTH}
                    value={note}
                    disabled={status === "submitting"}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder={t("report.notePlaceholder")}
                    className="w-full resize-y rounded-lg border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3.5 py-2.5 text-base leading-relaxed text-[var(--sc-fg)] placeholder:text-[var(--sc-muted)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[var(--sc-accent)]"
                  />
                </div>

                {status === "error" && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="flex items-center gap-2.5 rounded-xl border border-[#F3BCC7] bg-[#FDECEF] px-3.5 py-2.5 text-sm leading-relaxed text-[#9E1632] dark:border-[#6D2535] dark:bg-[#32121A] dark:text-[#FFA3B4]"
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{t("report.error")}</span>
                  </div>
                )}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={status === "submitting"}
                  >
                    {t("common.cancel")}
                  </Button>
                  <Button type="submit" disabled={status === "submitting"}>
                    {status === "submitting" && (
                      <Loader2
                        className="h-4 w-4 sc-spin"
                        aria-hidden="true"
                      />
                    )}
                    <span>
                      {status === "submitting"
                        ? t("report.submitting")
                        : t("report.submit")}
                    </span>
                  </Button>
                </div>
              </form>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
