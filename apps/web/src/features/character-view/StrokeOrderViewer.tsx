import * as React from "react";
import { Play, RotateCcw, Grid2x2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { StrokeData } from "@sheng-ci/dictionary-core";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface StrokeOrderViewerProps {
  strokeData?: StrokeData;
  char: string;
  /**
   * Coordinate system of `strokeData`.
   * Corpus ETL should emit upright `0..1024` coordinates or pass `"mmah"`
   * explicitly so glyphs that stay in `y >= 0` (e.g. `一`, `口`, `日`, `王`)
   * are still oriented correctly.
   */
  coordSystem?: "upright" | "mmah";
  className?: string;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = React.useState<boolean>(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

/**
 * Fixture stroke coordinates are upright in 0..1024 (y=0 top, y=1024 bottom).
 * Raw Make Me a Hanzi / hanzi-writer-data coordinates are Y-flipped with
 * negative y values near the bottom. Used strictly as a fallback ONLY when
 * `coordSystem` is `undefined`; prefer emitting upright `0..1024` coordinates
 * in corpus ETL or passing `coordSystem="mmah"` explicitly.
 */
function needsMakeMeAHanziFlip(strokeData: StrokeData): boolean {
  return strokeData.medians.some((stroke) =>
    stroke.some((point) => (point[1] ?? 0) < 0),
  );
}

function MiZiGeGuides() {
  return (
    <g
      stroke="var(--sc-border)"
      strokeWidth={10}
      strokeDasharray="36 28"
      fill="none"
      aria-hidden="true"
    >
      <line x1={512} y1={0} x2={512} y2={1024} />
      <line x1={0} y1={512} x2={1024} y2={512} />
      <line x1={0} y1={0} x2={1024} y2={1024} strokeOpacity={0.55} />
      <line x1={1024} y1={0} x2={0} y2={1024} strokeOpacity={0.55} />
    </g>
  );
}

export function StrokeOrderViewer({
  strokeData,
  char,
  coordSystem,
  className,
}: StrokeOrderViewerProps) {
  const { t } = useTranslation();
  const prefersReducedMotion = usePrefersReducedMotion();
  const [mode, setMode] = React.useState<"static" | "animate">("static");
  const [activeStep, setActiveStep] = React.useState<number>(0);
  const [playNonce, setPlayNonce] = React.useState<number>(0);

  const strokes = strokeData?.strokes ?? [];
  const totalStrokes = strokes.length;
  const flipY =
    coordSystem === "mmah"
      ? true
      : coordSystem === "upright"
        ? false
        : strokeData
          ? needsMakeMeAHanziFlip(strokeData)
          : false;

  React.useEffect(() => {
    setMode("static");
    setActiveStep(0);
    setPlayNonce(0);
  }, [char]);

  React.useEffect(() => {
    if (mode !== "animate" || totalStrokes === 0) return;

    if (prefersReducedMotion) {
      setActiveStep(totalStrokes - 1);
      return;
    }

    setActiveStep(0);
    if (totalStrokes === 1) return;

    let step = 0;
    const timer = window.setInterval(() => {
      step += 1;
      if (step >= totalStrokes) {
        window.clearInterval(timer);
        return;
      }
      setActiveStep(step);
    }, 650);

    return () => window.clearInterval(timer);
  }, [mode, totalStrokes, prefersReducedMotion, playNonce]);

  const handleToggleMode = (next: "static" | "animate") => {
    setMode(next);
    if (next === "animate") {
      setPlayNonce((n) => n + 1);
    }
  };

  const handleReplay = () => {
    setActiveStep(0);
    setPlayNonce((n) => n + 1);
  };

  if (!strokeData || totalStrokes === 0) {
    return (
      <section className={cn("space-y-3", className)}>
        <h3 className="text-sm font-semibold text-[var(--sc-fg)]">
          {t("character.strokeOrderTitle")}
        </h3>
        <div className="rounded-xl border border-dashed border-[var(--sc-border)] bg-[var(--sc-bg-secondary)]/60 p-4 text-sm text-[var(--sc-muted)]">
          {t("character.strokeUnavailable")}
        </div>
      </section>
    );
  }

  const groupTransform = flipY ? "scale(1, -1) translate(0, -900)" : undefined;

  return (
    <section className={cn("space-y-3", className)} data-stroke-mode={mode}>
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h3 className="text-sm font-semibold text-[var(--sc-fg)]">
          {t("character.strokeOrderTitle")}
        </h3>
        <div
          className="inline-flex rounded-lg border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)] p-0.5"
          role="group"
          aria-label={t("character.strokeOrderTitle")}
        >
          <Button
            type="button"
            variant={mode === "static" ? "default" : "ghost"}
            size="sm"
            onClick={() => handleToggleMode("static")}
            aria-pressed={mode === "static"}
            className="min-h-[44px] rounded-md px-3 text-xs"
          >
            <Grid2x2 className="h-4 w-4" aria-hidden="true" />
            {t("character.strokeGridStatic")}
          </Button>
          <Button
            type="button"
            variant={mode === "animate" ? "default" : "ghost"}
            size="sm"
            onClick={() => handleToggleMode("animate")}
            aria-pressed={mode === "animate"}
            className="min-h-[44px] rounded-md px-3 text-xs"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {t("character.strokeAnimate")}
          </Button>
        </div>
      </div>

      {mode === "static" ? (
        <div
          className="grid grid-cols-4 gap-2 sm:grid-cols-5"
          data-testid="stroke-static-grid"
        >
          {strokes.map((_, stepIndex) => (
            <figure
              key={`${char}-step-${stepIndex}`}
              className="flex flex-col items-center gap-1"
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-lg border border-[var(--sc-border)] bg-[var(--sc-surface)]">
                <svg
                  viewBox="0 0 1024 1024"
                  className="h-full w-full"
                  role="img"
                  aria-label={t("character.strokeFrameLabel", {
                    index: stepIndex + 1,
                  })}
                >
                  <MiZiGeGuides />
                  <g transform={groupTransform}>
                    {strokes.slice(0, stepIndex + 1).map((d, idx) => (
                      <path
                        key={idx}
                        d={d}
                        fill={
                          idx === stepIndex
                            ? "var(--sc-accent)"
                            : "var(--sc-fg)"
                        }
                        fillOpacity={idx === stepIndex ? 1 : 0.72}
                      />
                    ))}
                  </g>
                </svg>
                <span className="absolute left-1 top-0.5 text-[11px] font-medium tabular-nums text-[var(--sc-muted)]">
                  {stepIndex + 1}
                </span>
              </div>
            </figure>
          ))}
        </div>
      ) : (
        <div
          className="flex flex-col items-center gap-3 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-4"
          data-testid="stroke-animation-player"
        >
          <div className="h-[188px] w-[188px] overflow-hidden rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)]">
            <svg
              viewBox="0 0 1024 1024"
              className="h-full w-full"
              role="img"
              aria-label={`${char} - ${t("character.strokeFrameLabel", { index: activeStep + 1 })}`}
            >
              <MiZiGeGuides />
              <g transform={groupTransform}>
                {strokes.map((d, idx) => {
                  const isCompleted = idx < activeStep;
                  const isCurrent = idx === activeStep;
                  return (
                    <path
                      key={idx}
                      d={d}
                      fill={
                        isCurrent
                          ? "var(--sc-accent)"
                          : isCompleted
                            ? "var(--sc-fg)"
                            : "var(--sc-border)"
                      }
                      fillOpacity={isCurrent ? 1 : isCompleted ? 0.9 : 0.35}
                      className={
                        prefersReducedMotion
                          ? undefined
                          : "transition-all duration-300"
                      }
                    />
                  );
                })}
              </g>
            </svg>
          </div>

          <div className="flex w-full items-center justify-between gap-2">
            <span className="text-sm font-medium tabular-nums text-[var(--sc-muted)]">
              {t("character.strokeFrameLabel", { index: activeStep + 1 })} /{" "}
              {totalStrokes}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleReplay}
              className="min-h-[44px]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t("character.strokeReplay")}
            </Button>
          </div>

          {prefersReducedMotion ? (
            <div className="flex flex-wrap justify-center gap-1.5">
              {strokes.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveStep(idx)}
                  aria-label={t("character.strokeFrameLabel", {
                    index: idx + 1,
                  })}
                  aria-pressed={activeStep === idx}
                  className={cn(
                    "min-h-[44px] min-w-[44px] rounded-lg border px-2 text-xs font-medium tabular-nums cursor-pointer",
                    activeStep === idx
                      ? "border-[var(--sc-accent)] bg-[var(--sc-accent)] text-[var(--sc-accent-fg)]"
                      : "border-[var(--sc-border)] bg-[var(--sc-bg)] text-[var(--sc-fg)]",
                  )}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
