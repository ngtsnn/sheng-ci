import * as React from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  exportNotebookToCsv,
  exportNotebookToJson,
  foldVietnamese,
  importNotebookFromCsv,
  importNotebookFromJson,
  normalizeNFC,
  tonedToToneless,
  type NotebookItem,
} from "@sheng-ci/dictionary-core";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useNotebook } from "@/data/notebook-store";
import { cn, getHskBandStyle } from "@/lib/utils";
import { useAppPreferences } from "@/providers/app-providers";

export interface NotebookPageProps {
  onSelectEntry?: (entryId: string) => void;
}

interface ImportStatus {
  kind: "success" | "error";
  message: string;
}

function formatDateStamp(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === "function") {
    return file.text();
  }
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () =>
      reject(reader.error ?? new Error("Failed to read file"));
    reader.readAsText(file, "utf-8");
  });
}

function matchesFilter(item: NotebookItem, rawQuery: string): boolean {
  const trimmed = normalizeNFC(rawQuery).trim();
  if (trimmed.length === 0) return true;

  if (
    item.simplified.includes(trimmed) ||
    item.traditional.includes(trimmed)
  ) {
    return true;
  }

  const lower = trimmed.toLowerCase();
  if (item.pinyinToned.toLowerCase().includes(lower)) {
    return true;
  }

  const compactQueryPinyin = tonedToToneless(lower)
    .replace(/[\s'-]/g, "")
    .trim();
  if (compactQueryPinyin.length > 0) {
    const compactItemPinyin = tonedToToneless(item.pinyinToned)
      .toLowerCase()
      .replace(/[\s'-]/g, "");
    if (compactItemPinyin.includes(compactQueryPinyin)) {
      return true;
    }
  }

  const foldedQuery = foldVietnamese(trimmed);
  if (foldedQuery.length === 0) return false;

  if (foldVietnamese(item.hanViet).includes(foldedQuery)) {
    return true;
  }

  if (foldVietnamese(item.shortDefinitionVi).includes(foldedQuery)) {
    return true;
  }

  return false;
}

export function NotebookPage({ onSelectEntry }: NotebookPageProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { resolvedTheme } = useAppPreferences();
  const { items, removeEntry, importItems } = useNotebook();

  const [filterQuery, setFilterQuery] = React.useState("");
  const [importStatus, setImportStatus] = React.useState<ImportStatus | null>(
    null,
  );
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isDark = resolvedTheme === "dark";

  const filteredItems = React.useMemo(
    () => items.filter((item) => matchesFilter(item, filterQuery)),
    [items, filterQuery],
  );

  const handleOpenEntry = React.useCallback(
    (entryId: string) => {
      if (onSelectEntry) {
        onSelectEntry(entryId);
        return;
      }
      navigate(`/word/${encodeURIComponent(entryId)}`);
    },
    [navigate, onSelectEntry],
  );

  const handleExportJson = React.useCallback(() => {
    const content = exportNotebookToJson(items);
    triggerFileDownload(
      content,
      `sheng-ci-notebook-${formatDateStamp()}.json`,
      "application/json;charset=utf-8",
    );
  }, [items]);

  const handleExportCsv = React.useCallback(() => {
    const content = exportNotebookToCsv(items);
    triggerFileDownload(
      content,
      `sheng-ci-notebook-${formatDateStamp()}.csv`,
      "text/csv;charset=utf-8",
    );
  }, [items]);

  const handleTriggerImport = React.useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = React.useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (!file) return;

      if (file.size > MAX_IMPORT_BYTES) {
        setImportStatus({
          kind: "error",
          message:
            i18n.language === "en"
              ? "File is too large (maximum 5 MB)."
              : "Tệp quá lớn (tối đa 5 MB).",
        });
        return;
      }

      try {
        const rawText = await readFileAsText(file);
        const lowerName = file.name.toLowerCase();
        const trimmedStart = rawText.replace(/^\uFEFF/, "").trimStart();
        const isJson =
          lowerName.endsWith(".json") ||
          file.type.includes("json") ||
          trimmedStart.startsWith("{") ||
          trimmedStart.startsWith("[");

        const parsed = isJson
          ? importNotebookFromJson(rawText)
          : importNotebookFromCsv(rawText);

        if (parsed.items.length === 0 && parsed.errors.length > 0) {
          setImportStatus({
            kind: "error",
            message: t("notebook.importError"),
          });
          return;
        }

        const summary = await importItems(parsed.items);
        const baseMessage = t("notebook.importSuccess", {
          added: summary.addedCount,
          updated: summary.updatedCount,
          skipped: summary.skippedCount,
        });
        const skippedRowsNotice =
          parsed.errors.length > 0
            ? i18n.language === "en"
              ? ` Skipped ${parsed.errors.length} invalid row(s).`
              : ` Đã bỏ qua ${parsed.errors.length} dòng không hợp lệ.`
            : "";
        setImportStatus({
          kind: "success",
          message: `${baseMessage}${skippedRowsNotice}`,
        });
      } catch {
        setImportStatus({
          kind: "error",
          message: t("notebook.importError"),
        });
      }
    },
    [i18n.language, importItems, t],
  );

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-6">
      <header className="mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--sc-fg)] leading-snug">
            {t("notebook.title")}
          </h1>
          <Badge variant="accent">
            {t("notebook.countLabel", { count: items.length })}
          </Badge>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--sc-muted)]">
          {t("notebook.subtitle")}
        </p>
      </header>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--sc-muted)]"
            aria-hidden="true"
          />
          <Input
            id="notebook-filter"
            name="filter"
            type="search"
            value={filterQuery}
            onChange={(event) => setFilterQuery(event.target.value)}
            placeholder={t("notebook.filterPlaceholder")}
            aria-label={t("notebook.filterPlaceholder")}
            className={cn("pl-9", filterQuery.length > 0 && "pr-11")}
          />
          {filterQuery.length > 0 && (
            <button
              type="button"
              onClick={() => setFilterQuery("")}
              aria-label={t("common.clear")}
              className="absolute right-0 top-1/2 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--sc-muted)] hover:text-[var(--sc-fg)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--sc-accent)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportJson}
            disabled={items.length === 0}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t("notebook.exportJson")}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={items.length === 0}
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t("notebook.exportCsv")}</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleTriggerImport}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t("notebook.importFile")}</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.csv,application/json,text/csv"
            onChange={handleFileChange}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            data-testid="notebook-import-input"
          />
        </div>
      </div>

      {importStatus && (
        <div
          role={importStatus.kind === "error" ? "alert" : "status"}
          aria-live={importStatus.kind === "error" ? "assertive" : "polite"}
          className={cn(
            "mb-4 flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-sm leading-relaxed",
            importStatus.kind === "success"
              ? "border-[#9ED4C6] bg-[#E6F4F0] text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]"
              : "border-[#F3BCC7] bg-[#FDECEF] text-[#9E1632] dark:border-[#6D2535] dark:bg-[#32121A] dark:text-[#FFA3B4]",
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {importStatus.kind === "success" ? (
              <CheckCircle2
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            ) : (
              <AlertCircle
                className="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
            )}
            <span>{importStatus.message}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setImportStatus(null)}
            aria-label={t("common.dismiss")}
            className="shrink-0 text-current hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-12 text-center">
          <div className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[var(--sc-bg-secondary)] text-[var(--sc-muted)]">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-semibold leading-snug text-[var(--sc-fg)]">
            {t("notebook.emptyTitle")}
          </h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[var(--sc-muted)]">
            {t("notebook.emptyBody")}
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--sc-accent)] px-5 py-2 text-sm font-medium text-[var(--sc-accent-fg)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sc-accent)]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>{t("nav.search")}</span>
          </Link>
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card className="flex flex-col items-center justify-center px-6 py-10 text-center">
          <p className="text-base font-medium leading-relaxed text-[var(--sc-fg)]">
            {t("states.noResultsTitle", { query: filterQuery.trim() })}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setFilterQuery("")}
            className="mt-4"
          >
            {t("common.clear")}
          </Button>
        </Card>
      ) : (
        <ul className="space-y-2.5" role="list">
          {filteredItems.map((item) => {
            const bandStyle = getHskBandStyle(item.hskLevel, isDark);
            const hskLabel =
              item.hskLevel !== null
                ? t("wordDetail.hskBadge", { level: item.hskLevel })
                : t("wordDetail.outsideHsk");

            return (
              <li key={item.entryId}>
                <Card className="flex items-stretch overflow-hidden transition-colors hover:border-[var(--sc-accent)]">
                  <button
                    type="button"
                    onClick={() => handleOpenEntry(item.entryId)}
                    aria-label={t("notebook.openWordLabel", {
                      word: item.simplified,
                    })}
                    className="flex min-h-[44px] flex-1 items-center gap-3.5 px-4 py-3 text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--sc-accent)]"
                  >
                    <span className="font-hanzi-headword shrink-0 text-[26px] leading-snug text-[var(--sc-fg)]">
                      {item.simplified}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                        <span className="font-pinyin text-sm font-medium text-[var(--sc-fg)]">
                          {item.pinyinToned}
                        </span>
                        {item.hanViet && (
                          <span className="text-xs font-semibold uppercase tracking-wide text-[var(--sc-accent)]">
                            {item.hanViet}
                          </span>
                        )}
                      </div>
                      {item.shortDefinitionVi && (
                        <p className="mt-0.5 truncate text-sm leading-relaxed text-[var(--sc-muted)]">
                          {item.shortDefinitionVi}
                        </p>
                      )}
                    </div>

                    <span
                      style={{
                        backgroundColor: bandStyle.bg,
                        color: bandStyle.text,
                        borderColor: bandStyle.border,
                      }}
                      className="inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
                    >
                      {hskLabel}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center border-l border-[var(--sc-separator)] px-1.5">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        void removeEntry(item.entryId);
                      }}
                      aria-label={t("notebook.removeLabel", {
                        word: item.simplified,
                      })}
                      className="text-[var(--sc-muted)] hover:text-[var(--sc-danger)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
