export const SEARCH_HISTORY_STORAGE_KEY = "sheng-ci:search-history:v1";
export const MAX_SEARCH_HISTORY_ITEMS = 20;

function normalizeForDedup(raw: string): string {
  return raw.normalize("NFC").trim().toLocaleLowerCase();
}

export function readSearchHistory(storage?: Storage): string[] {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return [];

  try {
    const raw = target.getItem(SEARCH_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      const trimmed = item.trim();
      if (!trimmed) continue;
      const key = normalizeForDedup(trimmed);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(trimmed);
      if (result.length >= MAX_SEARCH_HISTORY_ITEMS) break;
    }
    return result;
  } catch {
    return [];
  }
}

export function saveSearchHistory(items: string[], storage?: Storage): void {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return;

  try {
    target.setItem(
      SEARCH_HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_SEARCH_HISTORY_ITEMS)),
    );
  } catch {
    // Storage full or unavailable
  }
}

export function addSearchHistoryItem(
  current: string[],
  rawQuery: string,
): string[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return current;
  const targetKey = normalizeForDedup(trimmed);
  const filtered = current.filter(
    (item) => normalizeForDedup(item) !== targetKey,
  );
  return [trimmed, ...filtered].slice(0, MAX_SEARCH_HISTORY_ITEMS);
}

export function removeSearchHistoryItem(
  current: string[],
  rawQuery: string,
): string[] {
  const targetKey = normalizeForDedup(rawQuery);
  return current.filter((item) => normalizeForDedup(item) !== targetKey);
}

export function clearSearchHistory(storage?: Storage): string[] {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (target) {
    try {
      target.removeItem(SEARCH_HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return [];
}
