import * as React from "react";
import {
  Bookmark,
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Flag,
  Volume2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  containsHanzi,
  getVisibleVerdict,
  splitCodePoints,
  type DictionaryEntry,
  type EntrySense,
} from "@sheng-ci/dictionary-core";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useNotebook } from "@/data/notebook-store";
import { useDictionaryRepository } from "@/data/repository-context";
import { CharacterView } from "@/features/character-view";
import { cn, getHskBandStyle } from "@/lib/utils";
import { useAppPreferences } from "@/providers/app-providers";
import { HanVietVerdictCard } from "./HanVietVerdictCard";
import { UnverifiedBanner } from "./UnverifiedBanner";

export interface WordDetailProps {
  entry: DictionaryEntry;
  mode: "page" | "sheet";
  headingLevel?: 1 | 2;
  showPrevNext?: boolean;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onClose?: () => void;
  onSelectEntryId?: (id: string) => void;
  onOpenReport?: (entry: DictionaryEntry) => void;
}

function getTraditionalLine(entry: DictionaryEntry): string[] {
  const seen = new Set<string>([entry.simplified]);
  const variants: string[] = [];
  if (entry.traditional && !seen.has(entry.traditional)) {
    seen.add(entry.traditional);
    variants.push(entry.traditional);
  }
  for (const variant of entry.traditionalVariants ?? []) {
    if (variant && !seen.has(variant)) {
      seen.add(variant);
      variants.push(variant);
    }
  }
  return variants;
}

function ExampleBlock({ sense }: { sense: EntrySense }) {
  const { t } = useTranslation();
  if (!sense.example) return null;
  const { hanzi, pinyin, translationVi, translationEn } = sense.example;

  return (
    <div className="rounded-lg border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)]/55 p-3 space-y-1">
      <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--sc-muted)]">
        {t("wordDetail.exampleLabel")}
      </p>
      <p
        lang="zh-Hans"
        className="font-hanzi-inline text-base leading-[1.6] text-[var(--sc-fg)]"
      >
        {hanzi}
      </p>
      <p className="font-pinyin text-sm text-[var(--sc-muted)]">{pinyin}</p>
      <p className="text-sm leading-[1.55] text-[var(--sc-fg)]">
        {translationVi}
      </p>
      {translationEn ? (
        <p className="text-xs leading-[1.5] text-[var(--sc-muted)]">
          {translationEn}
        </p>
      ) : null}
    </div>
  );
}

export function WordDetail({
  entry,
  mode,
  headingLevel = 1,
  showPrevNext = false,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  onClose,
  onSelectEntryId,
  onOpenReport,
}: WordDetailProps) {
  const { t } = useTranslation();
  const { resolvedTheme } = useAppPreferences();
  const { isSaved, toggleEntry } = useNotebook();
  const { repository } = useDictionaryRepository();
  const isDark = resolvedTheme === "dark";

  // Internal D6 view stack — stays inside the same page or sheet surface
  const [selectedChar, setSelectedChar] = React.useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = React.useState<string | null>(null);
  const [relatedEntries, setRelatedEntries] = React.useState<DictionaryEntry[]>(
    [],
  );

  const charViewContainerRef = React.useRef<HTMLDivElement | null>(null);
  const chipRefs = React.useRef<Array<HTMLButtonElement | null>>([]);
  const lastCharTriggerRef = React.useRef<number | null>(null);
  const wasViewingCharRef = React.useRef(false);

  const relatedIdsKey = (entry.relatedIds ?? []).join("\0");

  React.useEffect(() => {
    lastCharTriggerRef.current = null;
    wasViewingCharRef.current = false;
    setSelectedChar(null);
    setSpeechNotice(null);
  }, [entry.id]);

  React.useEffect(() => {
    if (selectedChar !== null) {
      wasViewingCharRef.current = true;
      const backButton =
        charViewContainerRef.current?.querySelector<HTMLButtonElement>("button");
      backButton?.focus();
      return;
    }

    if (wasViewingCharRef.current) {
      wasViewingCharRef.current = false;
      const triggerIndex = lastCharTriggerRef.current;
      lastCharTriggerRef.current = null;
      if (triggerIndex !== null) {
        chipRefs.current[triggerIndex]?.focus();
      }
    }
  }, [selectedChar]);

  React.useEffect(() => {
    setRelatedEntries([]);
    if (!relatedIdsKey) {
      return;
    }

    const ids = relatedIdsKey.split("\0").filter(Boolean);
    if (ids.length === 0) {
      return;
    }

    const controller = new AbortController();
    repository
      .getEntriesByIds(ids, { signal: controller.signal })
      .then((results) => {
        if (controller.signal.aborted) return;
        setRelatedEntries(results.filter((item) => item.id !== entry.id));
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setRelatedEntries([]);
      });

    return () => {
      controller.abort();
    };
  }, [entry.id, relatedIdsKey, repository]);

  if (selectedChar !== null) {
    return (
      <div ref={charViewContainerRef}>
        <CharacterView
          char={selectedChar}
          parentWord={entry.simplified}
          inSheet={mode === "sheet"}
          onBack={() => setSelectedChar(null)}
        />
      </div>
    );
  }

  const HeadingTag = headingLevel === 2 ? "h2" : "h1";
  const SectionHeadingTag = headingLevel === 2 ? "h3" : "h2";

  // E3 invariant: ALWAYS derive visible verdict through getVisibleVerdict()
  const visibleVerdict = getVisibleVerdict(entry);
  const traditionalVariants = getTraditionalLine(entry);
  const hskStyle = getHskBandStyle(entry.hskLevel, isDark);
  const primarySense = entry.senses[0];
  const additionalSenses = entry.senses.slice(1);
  const saved = isSaved(entry.id);
  const hanziChips = splitCodePoints(entry.simplified).filter(containsHanzi);

  const handlePronounce = () => {
    if (
      typeof window === "undefined" ||
      !("speechSynthesis" in window) ||
      typeof SpeechSynthesisUtterance === "undefined"
    ) {
      setSpeechNotice(t("wordDetail.speechUnavailable"));
      return;
    }

    try {
      setSpeechNotice(null);
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(entry.simplified);
      utterance.lang = "zh-CN";
      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeechNotice(t("wordDetail.speechUnavailable"));
    }
  };

  const handleToggleSave = () => {
    void toggleEntry(entry);
  };

  const showTopBar = mode === "page" || showPrevNext;

  return (
    <article
      className="flex flex-col gap-4"
      data-testid="word-detail"
      data-entry-id={entry.id}
    >
      {/* 1. Top bar: Back (page mode) + optional Prev/Next */}
      {showTopBar ? (
        <div
          className={cn(
            "flex items-center justify-between gap-2",
            mode === "sheet" && "pr-11",
          )}
        >
          {mode === "page" && onClose ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="-ml-2 min-h-[44px] gap-1 px-2 text-sm"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              <span>{t("wordDetail.backToResults")}</span>
            </Button>
          ) : (
            <div />
          )}

          {showPrevNext ? (
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onPrev}
                disabled={!hasPrev}
                aria-label={t("wordDetail.previousWord")}
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={onNext}
                disabled={!hasNext}
                aria-label={t("wordDetail.nextWord")}
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* 2. Headword + traditional variants */}
      <header className={cn("space-y-1", mode === "sheet" && !showTopBar && "pr-11")}>
        <HeadingTag
          lang="zh-Hans"
          className="font-hanzi-headword text-[44px] font-normal leading-[1.15] tracking-normal text-[var(--sc-fg)] break-words select-text"
        >
          {entry.simplified}
        </HeadingTag>
        {traditionalVariants.length > 0 ? (
          <p className="text-sm text-[var(--sc-muted)]">
            <span>{t("wordDetail.traditionalLabel")}: </span>
            <span
              lang="zh-Hant"
              className="font-hanzi-inline text-base text-[var(--sc-fg)]"
            >
              {traditionalVariants.join(" · ")}
            </span>
          </p>
        ) : null}
      </header>

      {/* 3. Pinyin + Web Speech zh-CN pronunciation button */}
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-pinyin text-lg font-medium text-[var(--sc-fg)] select-text">
            {entry.pinyinToned}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handlePronounce}
            aria-label={t("wordDetail.pronounce")}
            className="min-h-[44px] gap-1.5 rounded-full px-3.5"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
            <span>{t("wordDetail.pronounce")}</span>
          </Button>
        </div>
        {speechNotice ? (
          <p className="text-xs text-[var(--sc-muted)]" role="status">
            {speechNotice}
          </p>
        ) : null}
      </div>

      {/* 4. Meta row: HSK pill (left) + provenance label (right) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap"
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
        <span className="text-xs font-medium text-[var(--sc-muted)]">
          {entry.isVerified
            ? t("wordDetail.sourceLocal")
            : t("wordDetail.sourceServer")}
        </span>
      </div>

      {/* 5. Verdict OR Unverified Banner (never both!) */}
      {!entry.isVerified ? (
        <UnverifiedBanner />
      ) : visibleVerdict ? (
        <HanVietVerdictCard verdict={visibleVerdict} />
      ) : null}

      {/* 6. Primary definition */}
      {primarySense ? (
        <section className="space-y-1.5" data-testid="primary-definition">
          <div className="text-base leading-[1.6] text-[var(--sc-fg)]">
            {primarySense.pos ? (
              <Badge variant="default" className="mr-2 align-middle text-xs">
                {primarySense.pos}
              </Badge>
            ) : null}
            <span className="font-medium align-middle">
              {primarySense.definitionVi}
            </span>
          </div>
          {primarySense.definitionEn ? (
            <p className="text-sm leading-[1.55] text-[var(--sc-muted)]">
              {primarySense.definitionEn}
            </p>
          ) : null}
        </section>
      ) : null}

      {/* 7. Primary actions row: Save toggle + Report */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant={saved ? "secondary" : "default"}
          onClick={handleToggleSave}
          aria-pressed={saved}
          className="min-h-[44px] flex-1 min-w-[160px]"
        >
          {saved ? (
            <>
              <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t("wordDetail.savedToNotebook")}</span>
            </>
          ) : (
            <>
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              <span>{t("wordDetail.saveToNotebook")}</span>
            </>
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={() => onOpenReport?.(entry)}
          className="min-h-[44px]"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          <span>{t("wordDetail.reportError")}</span>
        </Button>
      </div>

      {/* 8. Below the fold */}
      <div className="flex flex-col gap-5 border-t border-[var(--sc-separator)] pt-4">
        {/* Primary sense measure word + 1 example sentence */}
        {primarySense && (primarySense.measureWord || primarySense.example) ? (
          <div className="space-y-3">
            {primarySense.measureWord ? (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-medium text-[var(--sc-muted)]">
                  {t("wordDetail.measureWordLabel")}:
                </span>
                <span
                  lang="zh-Hans"
                  className="font-hanzi-inline rounded-md border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)] px-2 py-0.5 text-base text-[var(--sc-fg)]"
                >
                  {primarySense.measureWord}
                </span>
              </div>
            ) : null}
            <ExampleBlock sense={primarySense} />
          </div>
        ) : null}

        {/* Additional senses */}
        {additionalSenses.length > 0 ? (
          <section className="space-y-3">
            <SectionHeadingTag className="text-sm font-semibold text-[var(--sc-fg)]">
              {t("wordDetail.additionalSenses")}
            </SectionHeadingTag>
            <ol className="space-y-3">
              {additionalSenses.map((sense, idx) => (
                <li
                  key={`${sense.order}-${idx}`}
                  className="space-y-2 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-3.5"
                >
                  <div className="text-sm leading-[1.6] text-[var(--sc-fg)]">
                    <span className="mr-1.5 font-semibold tabular-nums text-[var(--sc-muted)]">
                      {sense.order}.
                    </span>
                    {sense.pos ? (
                      <Badge
                        variant="default"
                        className="mr-2 align-middle text-[11px]"
                      >
                        {sense.pos}
                      </Badge>
                    ) : null}
                    <span className="align-middle">{sense.definitionVi}</span>
                  </div>
                  {sense.definitionEn ? (
                    <p className="text-xs leading-[1.5] text-[var(--sc-muted)]">
                      {sense.definitionEn}
                    </p>
                  ) : null}
                  {sense.measureWord ? (
                    <p className="text-xs text-[var(--sc-muted)]">
                      {t("wordDetail.measureWordLabel")}:{" "}
                      <span
                        lang="zh-Hans"
                        className="font-hanzi-inline text-sm text-[var(--sc-fg)]"
                      >
                        {sense.measureWord}
                      </span>
                    </p>
                  ) : null}
                  <ExampleBlock sense={sense} />
                </li>
              ))}
            </ol>
          </section>
        ) : null}

        {/* Tappable Hanzi character chips (code-point safe for supplementary plane) */}
        {hanziChips.length > 0 ? (
          <section className="space-y-2.5">
            <SectionHeadingTag className="text-sm font-semibold text-[var(--sc-fg)]">
              {t("wordDetail.charactersLabel")}
            </SectionHeadingTag>
            <div className="flex flex-wrap gap-2" data-testid="character-chips">
              {hanziChips.map((ch, idx) => (
                <button
                  key={`${ch}-${idx}`}
                  ref={(el) => {
                    chipRefs.current[idx] = el;
                  }}
                  type="button"
                  lang="zh-Hans"
                  onClick={() => {
                    lastCharTriggerRef.current = idx;
                    setSelectedChar(ch);
                  }}
                  aria-label={ch}
                  data-testid="character-chip"
                  className="inline-flex h-12 min-h-[44px] min-w-[48px] items-center justify-center rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3 font-hanzi-inline text-2xl text-[var(--sc-fg)] transition-colors hover:border-[var(--sc-accent)] hover:bg-[var(--sc-bg-secondary)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sc-accent)]"
                >
                  {ch}
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Morpheme-family related words */}
        {relatedEntries.length > 0 ? (
          <section className="space-y-2.5">
            <SectionHeadingTag className="text-sm font-semibold text-[var(--sc-fg)]">
              {t("wordDetail.relatedWordsLabel")}
            </SectionHeadingTag>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {relatedEntries.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectEntryId?.(rel.id)}
                  className="flex min-h-[44px] flex-col items-start gap-0.5 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--sc-accent)] hover:bg-[var(--sc-bg-secondary)] cursor-pointer"
                >
                  <div className="flex w-full items-baseline justify-between gap-2">
                    <span
                      lang="zh-Hans"
                      className="font-hanzi-inline text-lg font-medium text-[var(--sc-fg)]"
                    >
                      {rel.simplified}
                    </span>
                    <span className="font-pinyin text-xs text-[var(--sc-muted)]">
                      {rel.pinyinToned}
                    </span>
                  </div>
                  {rel.hanViet ? (
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--sc-accent)]">
                      {rel.hanViet}
                    </span>
                  ) : null}
                  {rel.senses[0]?.definitionVi ? (
                    <span className="line-clamp-1 text-xs text-[var(--sc-muted)]">
                      {rel.senses[0].definitionVi}
                    </span>
                  ) : null}
                </button>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </article>
  );
}
