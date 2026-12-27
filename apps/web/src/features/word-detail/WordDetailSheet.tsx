import { useTranslation } from "react-i18next";
import type { DictionaryEntry } from "@sheng-ci/dictionary-core";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/components/ui/sheet";
import { WordDetail } from "./WordDetail";

export interface WordDetailSheetProps {
  open: boolean;
  entry: DictionaryEntry | null;
  onOpenChange: (open: boolean) => void;
  showPrevNext?: boolean;
  hasPrev?: boolean;
  hasNext?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  onSelectEntryId?: (id: string) => void;
  onOpenReport?: (entry: DictionaryEntry) => void;
}

export function WordDetailSheet({
  open,
  entry,
  onOpenChange,
  showPrevNext = false,
  hasPrev = false,
  hasNext = false,
  onPrev,
  onNext,
  onSelectEntryId,
  onOpenReport,
}: WordDetailSheetProps) {
  const { t } = useTranslation();

  return (
    <Sheet open={open && entry !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        closeLabel={t("common.close")}
        className="flex flex-col"
      >
        <SheetTitle className="sr-only">
          {entry ? `${entry.simplified} (${entry.pinyinToned})` : t("common.appName")}
        </SheetTitle>
        <SheetDescription className="sr-only">
          {entry?.senses[0]?.definitionVi ?? t("common.tagline")}
        </SheetDescription>

        <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-4 sm:px-6 sm:pt-5">
          {entry ? (
            <WordDetail
              entry={entry}
              mode="sheet"
              headingLevel={2}
              showPrevNext={showPrevNext}
              hasPrev={hasPrev}
              hasNext={hasNext}
              onPrev={onPrev}
              onNext={onNext}
              onClose={() => onOpenChange(false)}
              onSelectEntryId={onSelectEntryId}
              onOpenReport={onOpenReport}
            />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
