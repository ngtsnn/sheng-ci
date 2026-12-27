import { describe, expect, it } from "vitest";

import en from "../locales/en.json";
import vi from "../locales/vi.json";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...collectLeafKeys(value as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function collectLeafValues(obj: Record<string, unknown>, prefix = ""): Array<[string, unknown]> {
  const entries: Array<[string, unknown]> = [];
  for (const [key, value] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      entries.push(...collectLeafValues(value as Record<string, unknown>, path));
    } else {
      entries.push([path, value]);
    }
  }
  return entries;
}

describe("i18n locales", () => {
  it("keeps complete recursive leaf key parity between vi.json and en.json", () => {
    const viKeys = collectLeafKeys(vi);
    const enKeys = collectLeafKeys(en);
    expect(viKeys).toEqual(enKeys);
  });

  it("uses straight quotes only (zero curly quotes) in vi.json", () => {
    const curlyQuoteRegex = /[\u201C\u201D\u2018\u2019]/;
    const violations = collectLeafValues(vi)
      .filter(([, value]) => typeof value === "string" && curlyQuoteRegex.test(value))
      .map(([path, value]) => `${path}: ${String(value)}`);

    expect(violations).toEqual([]);
  });

  it("preserves existing home.* and profile.* keys for mobile compatibility", () => {
    const requiredKeys = [
      "home.title",
      "home.subtitle",
      "home.cardTitle",
      "home.cardDescription",
      "home.stack",
      "home.primaryAction",
      "profile.title",
      "profile.subtitle",
      "profile.accountTitle",
      "profile.accountDescription",
      "profile.displayNameLabel",
      "profile.displayName",
      "profile.secondaryAction",
    ];

    const viKeys = new Set(collectLeafKeys(vi));
    const enKeys = new Set(collectLeafKeys(en));

    for (const key of requiredKeys) {
      expect(viKeys.has(key), `Missing ${key} in vi.json`).toBe(true);
      expect(enKeys.has(key), `Missing ${key} in en.json`).toBe(true);
    }
  });
});
