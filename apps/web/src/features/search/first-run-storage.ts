export const FIRST_RUN_DISMISSED_KEY = "sheng-ci:d9-dismissed:v1";

export function isFirstRunDismissed(storage?: Storage): boolean {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return false;
  try {
    return target.getItem(FIRST_RUN_DISMISSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function markFirstRunDismissed(storage?: Storage): void {
  const target =
    storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
  if (!target) return;
  try {
    target.setItem(FIRST_RUN_DISMISSED_KEY, "1");
  } catch {
    // ignore
  }
}
