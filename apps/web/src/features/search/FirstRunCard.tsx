import { useTranslation } from "react-i18next";
import { BookOpen } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface FirstRunCardProps {
  onDismiss: () => void;
}

export function FirstRunCard({ onDismiss }: FirstRunCardProps) {
  const { t } = useTranslation();

  return (
    <Card className="border-[var(--sc-accent)]/25 bg-[var(--sc-surface)]">
      <CardHeader className="flex flex-row items-center gap-2.5 pb-2">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F0] text-[#0E6E5A] dark:bg-[#0E2E26] dark:text-[#7CE0C6]">
          <BookOpen aria-hidden="true" className="h-5 w-5" />
        </span>
        <h2 className="text-base font-semibold text-[var(--sc-fg)]">
          {t("search.firstRunTitle")}
        </h2>
      </CardHeader>
      <CardContent className="space-y-3 text-sm leading-relaxed text-[var(--sc-muted)]">
        <p>{t("search.firstRunBody1")}</p>
        <p>{t("search.firstRunBody2")}</p>
        <div className="pt-1">
          <Button type="button" variant="secondary" onClick={onDismiss}>
            {t("search.firstRunDismiss")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
