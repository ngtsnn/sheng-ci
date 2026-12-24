import { useTranslation } from "react-i18next";
import {
  Database,
  ExternalLink,
  Globe,
  Info,
  Monitor,
  Moon,
  Scale,
  Sun,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useDictionaryRepository } from "@/data/repository-context";
import {
  useAppPreferences,
  type ThemePreference,
} from "@/providers/app-providers";
import { OPEN_LICENCES } from "./licences";

const THEME_OPTIONS: Array<{
  value: ThemePreference;
  labelKey: "settings.themeLight" | "settings.themeDark" | "settings.themeSystem";
  icon: typeof Sun;
}> = [
  { value: "light", labelKey: "settings.themeLight", icon: Sun },
  { value: "dark", labelKey: "settings.themeDark", icon: Moon },
  { value: "system", labelKey: "settings.themeSystem", icon: Monitor },
];

export function SettingsPage() {
  const { t } = useTranslation();
  const { themePreference, setThemePreference, language, setLanguage } =
    useAppPreferences();
  const { mode } = useDictionaryRepository();

  const isVi = language === "vi";

  return (
    <div className="mx-auto w-full max-w-[680px] space-y-6 px-4 py-6 pb-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--sc-fg)]">
          {t("settings.title")}
        </h1>
        <p className="text-sm text-[var(--sc-muted)]">{t("common.tagline")}</p>
      </div>

      {/* Appearance */}
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--sc-fg)]">
            <Sun className="h-4 w-4 text-[var(--sc-accent)]" aria-hidden="true" />
            {t("settings.appearanceTitle")}
          </h2>
        </CardHeader>
        <CardContent>
          <div
            role="group"
            aria-label={t("settings.appearanceTitle")}
            className="grid grid-cols-3 gap-2"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = themePreference === opt.value;
              return (
                <Button
                  key={opt.value}
                  variant={active ? "default" : "secondary"}
                  aria-pressed={active}
                  onClick={() => setThemePreference(opt.value)}
                  className={cn("w-full", active && "shadow-sm")}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t(opt.labelKey)}</span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Language */}
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--sc-fg)]">
            <Globe className="h-4 w-4 text-[var(--sc-accent)]" aria-hidden="true" />
            {t("settings.languageTitle")}
          </h2>
        </CardHeader>
        <CardContent>
          <div
            role="group"
            aria-label={t("settings.languageTitle")}
            className="grid grid-cols-2 gap-2"
          >
            <Button
              variant={language === "vi" ? "default" : "secondary"}
              aria-pressed={language === "vi"}
              onClick={() => setLanguage("vi")}
              className="w-full"
            >
              Tiếng Việt
            </Button>
            <Button
              variant={language === "en" ? "default" : "secondary"}
              aria-pressed={language === "en"}
              onClick={() => setLanguage("en")}
              className="w-full"
            >
              English
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data source */}
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--sc-fg)]">
            <Database
              className="h-4 w-4 text-[var(--sc-accent)]"
              aria-hidden="true"
            />
            {t("settings.dataTitle")}
          </h2>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={mode === "supabase" ? "accent" : "warning"}>
              {mode === "supabase"
                ? t("search.dataSourceSupabaseBadge")
                : t("search.dataSourceFixtureBadge")}
            </Badge>
            <span className="text-sm text-[var(--sc-fg)]">
              {mode === "supabase"
                ? t("settings.dataModeSupabase")
                : t("settings.dataModeFixture")}
            </span>
          </div>
          <p className="text-sm text-[var(--sc-muted)]">
            {t("settings.offlineNote")}
          </p>
          <p className="rounded-lg border border-[var(--sc-border)] bg-[var(--sc-bg-secondary)] px-3 py-2 text-xs text-[var(--sc-muted)]">
            {isVi
              ? "Epic 1 tra từ qua máy chủ khi trực tuyến. Chỉ mục tra cứu ngoại tuyến trực tiếp trên thiết bị sẽ trở lại ở Epic 1.5."
              : "Epic 1 searches the server while online. On-device offline dictionary search returns in Epic 1.5."}
          </p>
        </CardContent>
      </Card>

      {/* About */}
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--sc-fg)]">
            <Info className="h-4 w-4 text-[var(--sc-accent)]" aria-hidden="true" />
            {t("settings.aboutTitle")}
          </h2>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-[var(--sc-fg)]">{t("settings.aboutBody")}</p>
          <div className="flex flex-wrap gap-2">
            <Badge variant="accent">
              {isVi ? "Miễn phí mãi mãi" : "Free forever"}
            </Badge>
            <Badge variant="neutral">
              {isVi ? "Không quảng cáo" : "Ad-free"}
            </Badge>
            <Badge variant="outline">
              {isVi ? "Dành cho người Việt" : "Built for Vietnamese learners"}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* D10 Open Licences & Attribution */}
      <section id="attribution" aria-labelledby="attribution-heading" className="space-y-3">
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
              <li key={item.id} className="space-y-1.5 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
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
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-[var(--sc-accent)] hover:bg-[var(--sc-bg-secondary)]"
                  >
                    <span>{t("attribution.openSourceLink")}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
