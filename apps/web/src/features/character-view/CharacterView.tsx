import * as React from "react";
import { ChevronLeft, Eye, Info, PenLine, WifiOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { CharacterRecord } from "@sheng-ci/dictionary-core";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDictionaryRepository } from "@/data/repository-context";
import { cn, getHskBandStyle } from "@/lib/utils";
import { useAppPreferences } from "@/providers/app-providers";
import { StrokeOrderViewer } from "./StrokeOrderViewer";

export interface CharacterViewProps {
  char: string;
  parentWord: string;
  onBack: () => void;
  inSheet?: boolean;
  coordSystem?: "upright" | "mmah";
}

function isOfflineError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  return false;
}

function getCodePointLabel(ch: string): string {
  const cp = ch.codePointAt(0);
  if (cp === undefined) return "";
  return `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
}

export function CharacterView({
  char,
  parentWord,
  onBack,
  inSheet = false,
  coordSystem,
}: CharacterViewProps) {
  const { t } = useTranslation();
  const { repository } = useDictionaryRepository();
  const { resolvedTheme } = useAppPreferences();
  const isDark = resolvedTheme === "dark";

  const [record, setRecord] = React.useState<CharacterRecord | null>(null);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [errorKind, setErrorKind] = React.useState<"offline" | "error" | null>(
    null,
  );

  React.useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setErrorKind(null);

    repository
      .getCharacter(char, { signal: controller.signal })
      .then((found) => {
        if (controller.signal.aborted) return;
        setRecord(found);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof DOMException && err.name === "AbortError") return;
        setRecord(null);
        setErrorKind(isOfflineError(err) ? "offline" : "error");
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [char, repository]);

  const codePointHex = record?.codePointHex ?? getCodePointLabel(char);
  const hskStyle =
    record?.hskLevel !== undefined && record?.hskLevel !== null
      ? getHskBandStyle(record.hskLevel, isDark)
      : null;

  return (
    <div
      className="flex flex-col gap-5"
      data-testid="character-view"
      data-character={char}
    >
      <div className={cn("flex items-center", inSheet && "pr-11")}>
        <Button
          type="button"
          variant="ghost"
          onClick={onBack}
          className="-ml-2 min-h-[44px] gap-1 px-2 text-sm font-medium text-[var(--sc-fg)]"
        >
          <ChevronLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {t("character.backToWord", { word: parentWord })}
          </span>
        </Button>
      </div>

      {/* 米字格 rice-grid glyph frame */}
      <div className="flex flex-col items-center gap-3">
        <div
          className="relative flex h-40 w-40 items-center justify-center rounded-xl border-2 border-[var(--sc-border)] bg-[var(--sc-surface)] shadow-xs"
          data-testid="mizige-frame"
        >
          <svg
            viewBox="0 0 160 160"
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <line
              x1={80}
              y1={0}
              x2={80}
              y2={160}
              stroke="var(--sc-border)"
              strokeWidth={1}
              strokeDasharray="6 5"
            />
            <line
              x1={0}
              y1={80}
              x2={160}
              y2={80}
              stroke="var(--sc-border)"
              strokeWidth={1}
              strokeDasharray="6 5"
            />
            <line
              x1={0}
              y1={0}
              x2={160}
              y2={160}
              stroke="var(--sc-border)"
              strokeWidth={1}
              strokeDasharray="5 5"
              strokeOpacity={0.65}
            />
            <line
              x1={160}
              y1={0}
              x2={0}
              y2={160}
              stroke="var(--sc-border)"
              strokeWidth={1}
              strokeDasharray="5 5"
              strokeOpacity={0.65}
            />
          </svg>
          <h2
            lang="zh-Hans"
            className="relative z-10 select-text font-hanzi-headword text-[96px] font-normal leading-none text-[var(--sc-fg)]"
          >
            {char}
          </h2>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          {codePointHex ? (
            <span className="text-xs font-medium tabular-nums text-[var(--sc-muted)]">
              {codePointHex}
            </span>
          ) : null}
          {hskStyle && record?.hskLevel !== null && record?.hskLevel !== undefined ? (
            <span
              className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: hskStyle.bg,
                color: hskStyle.text,
                borderColor: hskStyle.border,
              }}
            >
              {t("wordDetail.hskBadge", { level: record.hskLevel })}
            </span>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-28 w-full rounded-xl" />
        </div>
      ) : (
        <>
          {/* HSK 3.0 skill badge framed as permission */}
          {record?.hskSkill === "writing" ? (
            <div
              className="flex items-start gap-3 rounded-xl border border-[#BBD6EE] bg-[#EBF4FC] p-3.5 text-[#144B78] dark:border-[#264B70] dark:bg-[#12263A] dark:text-[#9DD0FA]"
              data-testid="skill-badge-writing"
            >
              <PenLine className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  {t("character.skillWriting")}
                </p>
                <p className="text-xs opacity-90">
                  {t("character.skillWritingDesc")}
                </p>
              </div>
            </div>
          ) : null}

          {record?.hskSkill === "recognition" ? (
            <div
              className="flex items-start gap-3 rounded-xl border border-[#9ED4C6] bg-[#E6F4F0] p-3.5 text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]"
              data-testid="skill-badge-recognition"
            >
              <Eye className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">
                  {t("character.skillRecognition")}
                </p>
                <p className="text-xs opacity-90">
                  {t("character.skillRecognitionDesc")}
                </p>
              </div>
            </div>
          ) : null}

          {record ? (
            <Card>
              <CardContent className="grid grid-cols-2 gap-x-4 gap-y-3 p-4">
                <div>
                  <p className="text-xs font-medium text-[var(--sc-muted)]">
                    {t("character.hanVietLabel")}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold uppercase tracking-wide text-[var(--sc-fg)]">
                    {record.hanVietReadings.length > 0
                      ? record.hanVietReadings.join(", ")
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--sc-muted)]">
                    {t("character.pinyinLabel")}
                  </p>
                  <p className="mt-0.5 font-pinyin text-sm font-medium text-[var(--sc-fg)]">
                    {record.pinyinReadings.length > 0
                      ? record.pinyinReadings.join(", ")
                      : "—"}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--sc-muted)]">
                    {t("character.radicalLabel")}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm font-medium text-[var(--sc-fg)]">
                    <span
                      lang="zh-Hans"
                      className="font-hanzi-inline text-lg leading-none"
                    >
                      {record.radical}
                    </span>
                    {record.radicalNumber ? (
                      <span className="text-xs tabular-nums text-[var(--sc-muted)]">
                        #{record.radicalNumber}
                      </span>
                    ) : null}
                  </p>
                </div>

                <div>
                  <p className="text-xs font-medium text-[var(--sc-muted)]">
                    {t("character.strokeCountLabel")}
                  </p>
                  <p className="mt-0.5 text-sm font-medium tabular-nums text-[var(--sc-fg)]">
                    {t("character.strokeCountValue", {
                      count: record.strokeCount,
                    })}
                  </p>
                </div>

                {record.components.length > 0 ? (
                  <div className="col-span-2 pt-1">
                    <p className="text-xs font-medium text-[var(--sc-muted)]">
                      {t("character.componentsLabel")}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {record.components.map((comp, idx) => (
                        <Badge
                          key={`${comp}-${idx}`}
                          variant="default"
                          lang="zh-Hans"
                          className="font-hanzi-inline px-2.5 py-1 text-base"
                        >
                          {comp}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ) : errorKind === "offline" ? (
            <div
              role="status"
              data-testid="character-offline-notice"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)]/70 p-4 text-sm text-[var(--sc-muted)]"
            >
              <WifiOff
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-medium text-[var(--sc-fg)]">
                  {t("states.offlineTitle")}
                </p>
                <p className="text-xs leading-relaxed">
                  {t("states.offlineBody")}
                </p>
              </div>
            </div>
          ) : errorKind === "error" ? (
            <div
              role="alert"
              className="rounded-xl border border-dashed border-[var(--sc-border)] bg-[var(--sc-bg-secondary)]/60 p-4 text-sm text-[var(--sc-muted)]"
            >
              {t("states.errorBody")}
            </div>
          ) : (
            <div
              role="status"
              data-testid="character-missing-notice"
              className="flex items-start gap-2.5 rounded-xl border border-dashed border-[var(--sc-border)] bg-[var(--sc-bg-secondary)]/60 p-4 text-sm text-[var(--sc-muted)]"
            >
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t("wordDetail.notFoundBody")}</span>
            </div>
          )}

          <StrokeOrderViewer
            strokeData={record?.strokeData}
            char={char}
            coordSystem={coordSystem}
          />
        </>
      )}
    </div>
  );
}
