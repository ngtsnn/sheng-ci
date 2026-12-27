const HAN_SCRIPT_REGEX = /\p{Script=Han}/u;
const CURLY_QUOTES_REGEX = /[\u2018\u2019\u201C\u201D]/;

export function normalizeNFC(input: string): string {
  return input.normalize("NFC");
}

export function splitCodePoints(input: string): string[] {
  return Array.from(normalizeNFC(input));
}

export function codePointLength(input: string): number {
  return splitCodePoints(input).length;
}

export function containsHanzi(input: string): boolean {
  return HAN_SCRIPT_REGEX.test(normalizeNFC(input));
}

export function extractHanziChars(
  input: string,
  opts?: { unique?: boolean },
): string[] {
  const unique = opts?.unique ?? false;
  const seen = unique ? new Set<string>() : null;
  const result: string[] = [];

  for (const ch of splitCodePoints(input)) {
    if (!HAN_SCRIPT_REGEX.test(ch)) continue;
    if (seen) {
      if (seen.has(ch)) continue;
      seen.add(ch);
    }
    result.push(ch);
  }

  return result;
}

export function hasCurlyQuotes(input: string): boolean {
  return CURLY_QUOTES_REGEX.test(input);
}

export function assertStraightQuotes(input: string, label = "text"): void {
  if (hasCurlyQuotes(input)) {
    throw new Error(
      `Curly quote detected in ${label}: ${JSON.stringify(input)}`,
    );
  }
}
