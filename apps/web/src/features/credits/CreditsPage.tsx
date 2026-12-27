import { useTranslation } from "react-i18next";
import { ExternalLink, Info, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useAppPreferences } from "@/providers/app-providers";
import { OPEN_LICENCES } from "./licences";

export function CreditsPage() {
  const { t } = useTranslation();
  const { language } = useAppPreferences();
  const isVi = language === "vi";

  return (
    <div className="mx-auto w-full max-w-[680px] space-y-6 px-4 py-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--sc-fg)]">
          {t("credits.title")}
        </h1>
        <p className="text-sm text-[var(--sc-muted)]">
          {t("credits.subtitle")}
        </p>
      </div>

      {/* About Sheng Ci */}
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--sc-fg)]">
            <Info className="h-4 w-4 text-[var(--sc-accent)]" aria-hidden="true" />
            {t("credits.aboutTitle")}
          </h2>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-[var(--sc-fg)]">{t("credits.aboutBody")}</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">{t("credits.badgeFree")}</Badge>
            <Badge variant="neutral">{t("credits.badgeAdFree")}</Badge>
            <Badge variant="outline">{t("credits.badgeVietnameseFirst")}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* D10 Open Licences & Attribution */}
      <section
        id="attribution"
        aria-labelledby="attribution-heading"
        className="space-y-3"
      >
        <div className="space-y-1">
          <h2
            id="attribution-heading"
            className="flex items-center gap-2 text-lg font-semibold text-[var(--sc-fg)]"
          >
            <Scale
              className="h-5 w-5 text-[var(--sc-accent)]"
              aria-hidden="true"
            />
            {t("attribution.title")}
          </h2>
          <p className="text-sm text-[var(--sc-muted)]">
            {t("attribution.subtitle")}
          </p>
        </div>

        <Card>
          <ul className="divide-y divide-[var(--sc-separator)]">
            {OPEN_LICENCES.map((item) => (
              <li key={item.id} className="space-y-2 p-4 sm:p-5">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--sc-fg)]">
                      {item.name}
                    </span>
                    <Badge variant={item.badgeVariant ?? "outline"}>
                      {item.licence}
                    </Badge>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${t("attribution.openSourceLink")} - ${item.name}`}
                    className="-ml-2 inline-flex min-h-[44px] shrink-0 items-center gap-1 self-start rounded-lg px-2 text-xs font-medium text-[var(--sc-accent)] hover:bg-[var(--sc-bg-secondary)] sm:-my-2 sm:-mr-2 sm:ml-0 sm:self-auto"
                  >
                    <span>{t("attribution.openSourceLink")}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                </div>
                <p className="text-sm text-[var(--sc-fg)]">
                  {isVi ? item.descriptionVi : item.descriptionEn}
                </p>
                <p className="text-xs text-[var(--sc-muted)]">
                  {isVi ? item.obligationVi : item.obligationEn}
                </p>
              </li>
            ))}
          </ul>
        </Card>

        <div className="rounded-xl border border-[#9ED4C6] bg-[#E6F4F0] p-3.5 text-sm text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]">
          {t("attribution.shareAlikeNote")}
        </div>
      </section>
    </div>
  );
}
