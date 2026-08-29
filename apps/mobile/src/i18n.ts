import { createI18n, resolveLanguage } from "@sheng-ci/i18n/react";
import * as Localization from "expo-localization";

export type { AppLanguage } from "@sheng-ci/i18n";

const i18n = createI18n({
  language: resolveLanguage(Localization.getLocales()[0]?.languageCode),
});

export default i18n;
