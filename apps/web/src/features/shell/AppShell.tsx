import * as React from "react";
import { NavLink, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import {
  BookMarked,
  Scale,
  Search,
  Settings,
  Wifi,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotebook } from "@/data/notebook-store";
import { useAppPreferences } from "@/providers/app-providers";
import { PwaUpdateBanner } from "./PwaUpdateBanner";
import { useOnlineStatus } from "./use-online-status";

interface NavItemConfig {
  to: string;
  labelKey: "nav.search" | "nav.notebook" | "nav.credits" | "nav.settings";
  icon: typeof Search;
  isMatch: (pathname: string) => boolean;
  showCount?: boolean;
}

const NAV_ITEMS: NavItemConfig[] = [
  {
    to: "/",
    labelKey: "nav.search",
    icon: Search,
    isMatch: (pathname) => pathname === "/" || pathname.startsWith("/word/"),
  },
  {
    to: "/notebook",
    labelKey: "nav.notebook",
    icon: BookMarked,
    isMatch: (pathname) => pathname.startsWith("/notebook"),
    showCount: true,
  },
  {
    to: "/credits",
    labelKey: "nav.credits",
    icon: Scale,
    isMatch: (pathname) => pathname.startsWith("/credits"),
  },
  {
    to: "/settings",
    labelKey: "nav.settings",
    icon: Settings,
    isMatch: (pathname) => pathname.startsWith("/settings"),
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const { language } = useAppPreferences();
  const { items: notebookItems } = useNotebook();
  const { pathname } = useLocation();
  const isOnline = useOnlineStatus();

  const notebookCount = notebookItems.length;
  const skipLabel =
    language === "vi" ? "Chuyển đến nội dung chính" : "Skip to main content";
  const statusLabel = isOnline ? t("nav.onlineBadge") : t("nav.offlineBadge");
  const navAriaLabel =
    language === "vi" ? "Điều hướng chính" : "Primary navigation";

  return (
    <div className="min-h-dvh bg-[var(--sc-bg)] text-[var(--sc-fg)] md:flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-lg focus:bg-[var(--sc-accent)] focus:px-4 focus:text-sm focus:font-medium focus:text-[var(--sc-accent-fg)]"
      >
        {skipLabel}
      </a>

      {/* Tablet / Desktop Left Navigation Rail */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-[80px] md:shrink-0 md:flex-col md:border-r md:border-[var(--sc-border)] md:bg-[var(--sc-surface)] lg:w-[200px]">
        <header className="flex h-16 items-center justify-center px-3 lg:justify-start lg:px-4">
          <NavLink
            to="/"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sc-accent)] lg:justify-start"
            aria-label={t("common.appName")}
          >
            <span
              className="font-hanzi-headword inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--sc-accent)] text-xl font-semibold text-[var(--sc-accent-fg)]"
              aria-hidden="true"
            >
              词
            </span>
            <span className="hidden text-base font-semibold tracking-tight text-[var(--sc-fg)] lg:inline">
              {t("common.appName")}
            </span>
          </NavLink>
        </header>

        <nav
          aria-label={navAriaLabel}
          className="flex flex-1 flex-col gap-1 px-2 py-3 lg:px-3"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.isMatch(pathname);
            const label = t(item.labelKey);
            const count = item.showCount ? notebookCount : 0;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                aria-current={active ? "page" : undefined}
                title={label}
                className={cn(
                  "relative flex min-h-[44px] items-center justify-center gap-3 rounded-xl px-2 py-2.5 text-sm font-medium transition-colors lg:justify-start lg:px-3",
                  active
                    ? "bg-[#E6F4F0] text-[#0B5A49] dark:bg-[#0E2E26] dark:text-[#7CE0C6]"
                    : "text-[var(--sc-muted)] hover:bg-[var(--sc-bg-secondary)] hover:text-[var(--sc-fg)]",
                )}
              >
                <span className="relative inline-flex shrink-0 items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {count > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-2 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--sc-accent)] px-1 text-[10px] font-semibold leading-[16px] text-[var(--sc-accent-fg)] lg:hidden"
                    >
                      {count > 99 ? "99+" : count}
                    </span>
                  ) : null}
                </span>
                <span className="hidden truncate lg:inline">{label}</span>
                {count > 0 ? (
                  <span className="ml-auto hidden rounded-full bg-[var(--sc-bg-secondary)] px-2 py-0.5 text-xs font-medium text-[var(--sc-fg)] lg:inline-flex">
                    <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
                    <span className="sr-only">
                      {t("notebook.countLabel", { count })}
                    </span>
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        <div className="flex items-center justify-center border-t border-[var(--sc-border)] p-3 lg:justify-start">
          <div
            role="status"
            aria-label={statusLabel}
            title={statusLabel}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium",
              isOnline
                ? "border-[#9ED4C6] bg-[#E6F4F0] text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]"
                : "border-[#F0CE86] bg-[#FEF4E1] text-[#7A4500] dark:border-[#6B4A10] dark:bg-[#2F2108] dark:text-[#F6CB74]",
            )}
          >
            {isOnline ? (
              <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">{statusLabel}</span>
          </div>
        </div>
      </aside>

      {/* Content column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header landmark */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[var(--sc-border)] bg-[var(--sc-surface)]/95 px-4 backdrop-blur-sm md:hidden">
          <NavLink
            to="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg"
            aria-label={t("common.appName")}
          >
            <span
              className="font-hanzi-headword inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--sc-accent)] text-base font-semibold text-[var(--sc-accent-fg)]"
              aria-hidden="true"
            >
              词
            </span>
            <span className="text-base font-semibold tracking-tight text-[var(--sc-fg)]">
              {t("common.appName")}
            </span>
          </NavLink>
          <span
            role="status"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
              isOnline
                ? "border-[#9ED4C6] bg-[#E6F4F0] text-[#0B5A49] dark:border-[#1E5C4D] dark:bg-[#0E2E26] dark:text-[#7CE0C6]"
                : "border-[#F0CE86] bg-[#FEF4E1] text-[#7A4500] dark:border-[#6B4A10] dark:bg-[#2F2108] dark:text-[#F6CB74]",
            )}
          >
            {isOnline ? (
              <Wifi className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            {statusLabel}
          </span>
        </header>

        <PwaUpdateBanner />

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 pb-[calc(4.75rem+env(safe-area-inset-bottom))] focus:outline-none md:pb-0"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label={navAriaLabel}
        className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[var(--sc-border)] bg-[var(--sc-surface)]/95 backdrop-blur-sm md:hidden"
      >
        <div className="grid grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.isMatch(pathname);
            const label = t(item.labelKey);
            const count = item.showCount ? notebookCount : 0;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[52px] min-w-0 flex-col items-center justify-center gap-0.5 px-2 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "text-[var(--sc-accent)]"
                    : "text-[var(--sc-muted)] hover:text-[var(--sc-fg)]",
                )}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {count > 0 ? (
                    <span className="absolute -right-2.5 -top-1.5 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[var(--sc-accent)] px-1 text-[10px] font-semibold leading-[16px] text-[var(--sc-accent-fg)]">
                      <span aria-hidden="true">{count > 99 ? "99+" : count}</span>
                      <span className="sr-only">
                        {t("notebook.countLabel", { count })}
                      </span>
                    </span>
                  ) : null}
                </span>
                <span className="max-w-full truncate">{label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
