import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { I18nextProvider } from "react-i18next";
import { initReactI18next } from "react-i18next";
import {
  createI18n,
  resolveLanguage,
  type AppLanguage,
} from "@sheng-ci/i18n";
import { AppThemeProvider } from "@sheng-ci/theme";
import { NotebookProvider } from "@/data/notebook-store";
import { RepositoryProvider } from "@/data/repository-context";

export type ThemePreference = "light" | "dark" | "system";

const THEME_STORAGE_KEY = "sheng-ci:theme";
const LANG_STORAGE_KEY = "sheng-ci:lang";

interface PreferencesContextValue {
  themePreference: ThemePreference;
  resolvedTheme: "light" | "dark";
  setThemePreference: (next: ThemePreference) => void;
  language: AppLanguage;
  setLanguage: (next: AppLanguage) => void;
}

const PreferencesContext = React.createContext<PreferencesContextValue | null>(
  null,
);

function getSystemDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function readStoredTheme(): ThemePreference {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (val === "light" || val === "dark" || val === "system") return val;
  } catch {
    // ignore
  }
  return "system";
}

function readStoredLang(): AppLanguage {
  try {
    const val = localStorage.getItem(LANG_STORAGE_KEY);
    if (val === "vi" || val === "en") return val;
  } catch {
    // ignore
  }
  return resolveLanguage(
    typeof navigator !== "undefined" ? navigator.language : "vi",
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  const [themePreference, setThemePreferenceState] =
    React.useState<ThemePreference>(readStoredTheme);
  const [systemDark, setSystemDark] = React.useState<boolean>(getSystemDark);
  const [language, setLanguageState] = React.useState<AppLanguage>(readStoredLang);

  const [i18nInstance] = React.useState(() =>
    createI18n({ language, modules: [initReactI18next] }),
  );

  React.useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: "light" | "dark" =
    themePreference === "system"
      ? systemDark
        ? "dark"
        : "light"
      : themePreference;

  React.useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    root.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  React.useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setThemePreference = React.useCallback((next: ThemePreference) => {
    setThemePreferenceState(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // ignore
    }
  }, []);

  const setLanguage = React.useCallback(
    (next: AppLanguage) => {
      setLanguageState(next);
      void i18nInstance.changeLanguage(next);
      try {
        localStorage.setItem(LANG_STORAGE_KEY, next);
      } catch {
        // ignore
      }
    },
    [i18nInstance],
  );

  const prefValue = React.useMemo<PreferencesContextValue>(
    () => ({
      themePreference,
      resolvedTheme,
      setThemePreference,
      language,
      setLanguage,
    }),
    [themePreference, resolvedTheme, setThemePreference, language, setLanguage],
  );

  return (
    <PreferencesContext.Provider value={prefValue}>
      <AppThemeProvider mode={resolvedTheme}>
        <I18nextProvider i18n={i18nInstance}>
          <QueryClientProvider client={queryClient}>
            <RepositoryProvider>
              <NotebookProvider>{children}</NotebookProvider>
            </RepositoryProvider>
          </QueryClientProvider>
        </I18nextProvider>
      </AppThemeProvider>
    </PreferencesContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppPreferences(): PreferencesContextValue {
  const ctx = React.useContext(PreferencesContext);
  if (!ctx) {
    throw new Error("useAppPreferences must be used within AppProviders");
  }
  return ctx;
}
