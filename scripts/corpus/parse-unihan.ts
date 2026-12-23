import { normalizeNfc, uniqueStrings } from "./types.js";

export interface UnihanCharacterData {
  char: string;
  codePointHex: string;
  hanVietReadings: string[];
  pinyinReadings: string[];
  radical: string;
  radicalNumber: number | null;
  strokeCount: number | null;
}

const UNIHAN_LINE_RE = /^U\+([0-9A-Fa-f]{4,6})\t([A-Za-z0-9_]+)\t(.+)$/;

/**
 * Kangxi Radicals Unicode block (U+2F00..U+2FD5) maps 1..214 cleanly.
 */
function kangxiRadicalChar(radicalNumber: number): string {
  if (radicalNumber >= 1 && radicalNumber <= 214) {
    // NFKC maps Kangxi Radicals (U+2F00..U+2FD5) to standard CJK Unified Ideographs
    // (e.g. U+2F1D ⼝ -> U+53E3 口) for font consistency and string matching.
    return String.fromCodePoint(0x2f00 + radicalNumber - 1).normalize("NFKC");
  }
  return "";
}

function parseRadicalField(value: string): { radicalNumber: number | null; radical: string } {
  // Format examples: "30.3", "30'.3", "149.7 9.5"
  const firstToken = value.trim().split(/\s+/)[0] ?? "";
  const match = /^(\d{1,3})'?\.\d+/.exec(firstToken);
  if (!match) {
    return { radicalNumber: null, radical: "" };
  }
  const num = Number.parseInt(match[1] ?? "", 10);
  if (!Number.isFinite(num) || num < 1 || num > 214) {
    return { radicalNumber: null, radical: "" };
  }
  return { radicalNumber: num, radical: kangxiRadicalChar(num) };
}

function parseStrokeCountField(value: string): number | null {
  for (const token of value.trim().split(/\s+/)) {
    const parsed = Number.parseInt(token, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

/**
 * Parses one or more Unihan tab-delimited text payloads (`Unihan_Readings.txt`,
 * `Unihan_IRGSources.txt`, etc.).
 *
 * Extracts: `kVietnamese`, `kRSUnicode`, `kTotalStrokes`, `kMandarin`.
 * Always uses `String.fromCodePoint()` so supplementary-plane ideographs
 * such as `U+20BB7` (`𠮷`) are decoded safely.
 */
export function parseUnihan(
  contents: string | string[],
  existing?: Map<string, UnihanCharacterData>,
): Map<string, UnihanCharacterData> {
  const map = existing ?? new Map<string, UnihanCharacterData>();
  const inputs = Array.isArray(contents) ? contents : [contents];

  for (const content of inputs) {
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.replace(/^\uFEFF/, "").trim();
      if (!line || line.startsWith("#")) {
        continue;
      }

      const match = UNIHAN_LINE_RE.exec(line);
      if (!match) {
        continue;
      }

      const hexRaw = (match[1] ?? "").toUpperCase();
      const field = match[2] ?? "";
      const rawValue = normalizeNfc((match[3] ?? "").trim());

      if (
        field !== "kVietnamese" &&
        field !== "kRSUnicode" &&
        field !== "kTotalStrokes" &&
        field !== "kMandarin"
      ) {
        continue;
      }

      const codePoint = Number.parseInt(hexRaw, 16);
      if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
        continue;
      }

      const char = String.fromCodePoint(codePoint);
      const codePointHex = `U+${hexRaw}`;

      let record = map.get(char);
      if (!record) {
        record = {
          char,
          codePointHex,
          hanVietReadings: [],
          pinyinReadings: [],
          radical: "",
          radicalNumber: null,
          strokeCount: null,
        };
        map.set(char, record);
      }

      if (field === "kVietnamese") {
        const readings = rawValue.split(/\s+/).filter(Boolean);
        record.hanVietReadings = uniqueStrings([...record.hanVietReadings, ...readings]);
      } else if (field === "kMandarin") {
        const readings = rawValue.split(/\s+/).filter(Boolean);
        record.pinyinReadings = uniqueStrings([...record.pinyinReadings, ...readings]);
      } else if (field === "kRSUnicode") {
        if (!record.radical) {
          const parsed = parseRadicalField(rawValue);
          record.radicalNumber = parsed.radicalNumber;
          record.radical = parsed.radical;
        }
      } else if (field === "kTotalStrokes") {
        if (record.strokeCount === null) {
          record.strokeCount = parseStrokeCountField(rawValue);
        }
      }
    }
  }

  return map;
}
