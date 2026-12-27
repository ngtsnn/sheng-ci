import * as React from "react";
import { useTranslation } from "react-i18next";
import { useRegisterSW } from "virtual:pwa-register/react";
import { Download, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export function PwaUpdateBanner() {
  const { t } = useTranslation();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  const [installPrompt, setInstallPrompt] =
    React.useState<BeforeInstallPromptEvent | null>(null);
  const [installDismissed, setInstallDismissed] = React.useState(false);

  React.useEffect(() => {
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
      setInstallDismissed(false);
    };

    const onAppInstalled = () => {
      setInstallPrompt(null);
      setInstallDismissed(true);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstallPrompt(null);
    }
  };

  const showInstall = installPrompt !== null && !installDismissed;

  if (!needRefresh && !showInstall) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2 px-4 pt-3 lg:px-6">
      {needRefresh ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#9ED4C6] bg-[#E6F4F0] px-3 py-2 text-sm text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
            {t("nav.updateAvailable")}
          </span>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              onClick={() => void updateServiceWorker(true)}
              className="min-h-[44px]"
            >
              {t("nav.reloadNow")}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("common.dismiss")}
              onClick={() => setNeedRefresh(false)}
              className="text-current hover:bg-black/5 dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}

      {showInstall ? (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] px-3 py-2 text-sm text-[var(--sc-fg)]"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Download
              className="h-4 w-4 shrink-0 text-[var(--sc-accent)]"
              aria-hidden="true"
            />
            {t("common.appName")}
          </span>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void handleInstall()}
              className="min-h-[44px]"
            >
              {t("nav.installApp")}
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label={t("common.dismiss")}
              onClick={() => setInstallDismissed(true)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
