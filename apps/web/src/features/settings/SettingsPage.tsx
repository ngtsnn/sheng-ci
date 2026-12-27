import { useTranslation } from "react-i18next";
import { Globe, Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  useAppPreferences,
  type ThemePreference,
} from "@/providers/app-providers";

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
            <Sun
              className="h-4 w-4 text-[var(--sc-accent)]"
              aria-hidden="true"
            />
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
                  className={cn(
                    "h-auto min-h-[44px] w-full flex-col gap-1 whitespace-normal px-2 py-2.5 text-center text-xs leading-tight sm:flex-row sm:gap-2 sm:px-3 sm:py-2 sm:text-sm",
                    active && "shadow-sm",
                  )}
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
            <Globe
              className="h-4 w-4 text-[var(--sc-accent)]"
              aria-hidden="true"
            />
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
    </div>
  );
}
