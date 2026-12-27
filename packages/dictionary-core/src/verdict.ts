import type { DictionaryEntry, HanVietVerdict } from "./types";

/**
 * E3 invariant: Han-Viet verdicts are ONLY displayed for verified entries.
 * Unverified/machine-generated entries always resolve to `null` even if a
 * verdict object happens to be attached.
 */
export function getVisibleVerdict(
  entry: Pick<DictionaryEntry, "isVerified" | "verdict">,
): HanVietVerdict | null {
  if (!entry.isVerified) {
    return null;
  }
  return entry.verdict ?? null;
}
