import * as Localization from "expo-localization";
import { createInstance } from "i18next";
import { initReactI18next } from "react-i18next";

import en from "@/i18n/locales/en.json";
import vi from "@/i18n/locales/vi.json";

export const resources = {
  en: { translation: en },
  vi: { translation: vi },
} as const;

export type AppLanguage = keyof typeof resources;

const fallbackLanguage: AppLanguage = "vi";
const deviceLanguage = Localization.getLocales()[0]?.languageCode;
const initialLanguage: AppLanguage =
  deviceLanguage === "en" || deviceLanguage === "vi"
    ? (deviceLanguage as AppLanguage)
    : fallbackLanguage;

const i18n = createInstance();

void i18n.use(initReactI18next).init({
  compatibilityJSON: "v4",
  fallbackLng: fallbackLanguage,
  interpolation: {
    escapeValue: false,
  },
  lng: initialLanguage,
  resources,
});

export default i18n;
