import { createInstance, type i18n as I18nInstance, type Module } from "i18next";

import en from "./locales/en.json";
import vi from "./locales/vi.json";

export const resources = {
  en: { translation: en },
  vi: { translation: vi },
} as const;

export type AppLanguage = keyof typeof resources;

export const supportedLanguages = Object.keys(resources) as AppLanguage[];
export const fallbackLanguage: AppLanguage = "vi";

function isAppLanguage(value: string | null | undefined): value is AppLanguage {
  return value != null && (supportedLanguages as string[]).includes(value);
}

/**
 * Map a platform-reported language code (device locale, Accept-Language,
 * navigator.language, ...) onto a language we ship. Falls back to `fallbackLanguage`.
 * The caller decides where the code comes from — this package never touches
 * expo-localization or the DOM.
 */
export function resolveLanguage(languageCode: string | null | undefined): AppLanguage {
  const base = languageCode?.split(/[-_,;]/)[0]?.trim().toLowerCase();
  return isAppLanguage(base) ? base : fallbackLanguage;
}

export type CreateI18nOptions = {
  language: AppLanguage;
  /** i18next plugins to register before init (e.g. initReactI18next). */
  modules?: Module[];
};

/**
 * Build an isolated i18next instance with our resources.
 *
 * This entrypoint has no React dependency, so it is safe in React Server
 * Components and route handlers. For React trees use `@sheng-ci/i18n/react`.
 */
export function createI18n({ language, modules = [] }: CreateI18nOptions): I18nInstance {
  const instance = createInstance();

  for (const module of modules) {
    instance.use(module);
  }

  void instance.init({
    compatibilityJSON: "v4",
    fallbackLng: fallbackLanguage,
    interpolation: {
      escapeValue: false,
    },
    lng: language,
    resources,
  });

  return instance;
}
