"use client";

import { initReactI18next } from "react-i18next";

import { createI18n as createCoreI18n, type CreateI18nOptions } from "./index";

export * from "./index";

/** `createI18n` pre-wired with react-i18next, for client-side React trees (Expo, browser). */
export function createI18n(options: CreateI18nOptions) {
  return createCoreI18n({
    ...options,
    modules: [initReactI18next, ...(options.modules ?? [])],
  });
}
