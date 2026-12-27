import {
  AlertTriangle,
  CheckCircle2,
  MinusCircle,
  Puzzle,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import type {
  HanVietVerdict,
  HanVietVerdictType,
} from "@sheng-ci/dictionary-core";
import { cn } from "@/lib/utils";

export interface HanVietVerdictCardProps {
  verdict: HanVietVerdict;
  className?: string;
}

interface VerdictStyle {
  container: string;
  pill: string;
  exampleChip: string;
  titleKey: string;
  Icon: LucideIcon;
}

const VERDICT_STYLES: Record<HanVietVerdictType, VerdictStyle> = {
  cognate: {
    container:
      "border-[#9ED4C6] bg-[#E6F4F0] text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]",
    pill: "bg-white/75 text-[#0B5A49] border-[#9ED4C6] dark:bg-black/25 dark:text-[#9BEAD5] dark:border-[#1E5C4D]",
    exampleChip:
      "bg-white/70 text-[#0B5A49] border-[#9ED4C6] dark:bg-black/20 dark:text-[#9BEAD5] dark:border-[#1E5C4D]",
    titleKey: "verdict.cognateTitle",
    Icon: CheckCircle2,
  },
  false_friend: {
    // Distinct warm coral — never red error (#C42343)
    container:
      "border-[#F4B8A3] bg-[#FFF0EB] text-[#9A3412] dark:border-[#783520] dark:bg-[#33170F] dark:text-[#FDB49A]",
    pill: "bg-white/80 text-[#9A3412] border-[#F4B8A3] dark:bg-black/25 dark:text-[#FFC8B4] dark:border-[#783520]",
    exampleChip:
      "bg-white/70 text-[#9A3412] border-[#F4B8A3] dark:bg-black/20 dark:text-[#FFC8B4] dark:border-[#783520]",
    titleKey: "verdict.falseFriendTitle",
    Icon: AlertTriangle,
  },
  morpheme: {
    // Teal / blue-jade
    container:
      "border-[#A1CBD9] bg-[#E8F3F7] text-[#0F4C5C] dark:border-[#205263] dark:bg-[#0E252D] dark:text-[#8AD5EA]",
    pill: "bg-white/80 text-[#0F4C5C] border-[#A1CBD9] dark:bg-black/25 dark:text-[#A5E1F2] dark:border-[#205263]",
    exampleChip:
      "bg-white/70 text-[#0F4C5C] border-[#A1CBD9] dark:bg-black/20 dark:text-[#A5E1F2] dark:border-[#205263]",
    titleKey: "verdict.morphemeTitle",
    Icon: Puzzle,
  },
  no_route: {
    // Neutral slate
    container:
      "border-[#CBD3D7] bg-[#EEF1F3] text-[#434E54] dark:border-[#354147] dark:bg-[#1E2529] dark:text-[#C5D0D6]",
    pill: "bg-white/80 text-[#434E54] border-[#CBD3D7] dark:bg-black/25 dark:text-[#D5DFE4] dark:border-[#354147]",
    exampleChip:
      "bg-white/70 text-[#434E54] border-[#CBD3D7] dark:bg-black/20 dark:text-[#D5DFE4] dark:border-[#354147]",
    titleKey: "verdict.noRouteTitle",
    Icon: MinusCircle,
  },
};

export function HanVietVerdictCard({
  verdict,
  className,
}: HanVietVerdictCardProps) {
  const { t, i18n } = useTranslation();
  const style = VERDICT_STYLES[verdict.type];
  const { Icon } = style;
  const title = t(style.titleKey);
  const isEnglish = i18n.language.startsWith("en");
  const summary = isEnglish
    ? verdict.summaryEn || verdict.summaryVi
    : verdict.summaryVi || verdict.summaryEn;

  return (
    <section
      role="region"
      aria-label={`${title}: ${verdict.hanViet}`}
      data-testid="han-viet-verdict-card"
      data-verdict-type={verdict.type}
      className={cn(
        "rounded-xl border p-4 space-y-2.5",
        style.container,
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold leading-snug">{title}</h2>
        </div>
        {verdict.hanViet ? (
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide",
              style.pill,
            )}
          >
            {verdict.hanViet}
          </span>
        ) : null}
      </div>

      {summary ? (
        <p className="text-sm leading-[1.6] opacity-95">{summary}</p>
      ) : null}

      {verdict.examples && verdict.examples.length > 0 ? (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {verdict.examples.map((example, idx) => (
            <span
              key={`${example}-${idx}`}
              className={cn(
                "inline-flex items-center rounded-md border px-2 py-0.5 font-hanzi-inline text-xs font-medium",
                style.exampleChip,
              )}
            >
              {example}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}
