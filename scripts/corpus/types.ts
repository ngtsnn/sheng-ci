export type EntrySource = "hsk_bundled" | "cedict" | "cvdict" | "curated";

export type HanVietVerdictType =
  | "cognate"
  | "false_friend"
  | "morpheme"
  | "no_route";

export interface EntryProvenance {
  source: string;
  license: string;
  machineGenerated: boolean;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface HanVietVerdict {
  type: HanVietVerdictType;
  hanViet: string;
  summaryVi: string;
  summaryEn: string;
  examples?: string[];
}

export interface ExampleSentence {
  hanzi: string;
  pinyin: string;
  translationVi: string;
  translationEn?: string;
}

export interface EntrySense {
  order: number;
  pos?: string;
  definitionVi: string;
  definitionEn?: string;
  measureWord?: string;
  example?: ExampleSentence;
}

export interface DictionaryEntry {
  /** Natural key: normalized `simplified|traditional|pinyin_numbered` */
  id: string;
  simplified: string;
  traditional: string;
  traditionalVariants: string[];
  pinyinToned: string;
  pinyinNumbered: string;
  pinyinToneless: string;
  pinyinCompact: string;
  hanViet: string;
  hanVietFolded: string;
  hskLevel: number | null;
  /** Internal ranking signal only — never displayed in the learner UI */
  frequencyRank: number | null;
  source: EntrySource;
  isVerified: boolean;
  provenance: EntryProvenance;
  /** E3 invariant: MUST be null whenever isVerified is false */
  verdict: HanVietVerdict | null;
  senses: EntrySense[];
  definitionsViFolded: string;
  definitionsEnFolded: string;
  relatedIds: string[];
  updatedAt: string;
}

export interface DictionaryCharacter {
  /** Single Unicode code point (handles supplementary plane Ext-B+ such as 𠮷 U+20BB7) */
  char: string;
  codePointHex: string;
  hanVietReadings: string[];
  pinyinReadings: string[];
  radical: string;
  radicalNumber: number | null;
  strokeCount: number;
  components: string[];
  decomposition: string | null;
  hskLevel: number | null;
  hskSkill: "writing" | "recognition" | null;
  strokeData: Record<string, unknown> | null;
  isVerified: boolean;
  provenance: EntryProvenance;
  updatedAt: string;
}

export interface CuratedOverrideInput {
  simplified: string;
  traditional: string;
  traditionalVariants?: string[];
  pinyinToned: string;
  pinyinNumbered: string;
  hanViet: string;
  hskLevel?: number | null;
  frequencyRank?: number | null;
  isVerified: boolean;
  provenance: EntryProvenance;
  verdict: HanVietVerdict | null;
  senses: EntrySense[];
  relatedIds?: string[];
  updatedAt?: string;
}

const TONE_MARKS: Record<string, [string, string, string, string, string]> = {
  a: ["a", "ā", "á", "ǎ", "à"],
  e: ["e", "ē", "é", "ě", "è"],
  i: ["i", "ī", "í", "ǐ", "ì"],
  o: ["o", "ō", "ó", "ǒ", "ò"],
  u: ["u", "ū", "ú", "ǔ", "ù"],
  ü: ["ü", "ǖ", "ǘ", "ǚ", "ǜ"],
  A: ["A", "Ā", "Á", "Ǎ", "À"],
  E: ["E", "Ē", "É", "Ě", "È"],
  I: ["I", "Ī", "Í", "Ǐ", "Ì"],
  O: ["O", "Ō", "Ó", "Ǒ", "Ò"],
  U: ["U", "Ū", "Ú", "Ǔ", "Ù"],
  Ü: ["Ü", "Ǖ", "Ǘ", "Ǚ", "Ǜ"],
};

export function normalizeNfc(value: string): string {
  return value.normalize("NFC");
}

/**
 * Deterministic Vietnamese/Latin diacritic folding matching Postgres `public.fold_vi_text`.
 */
export function foldVietnamese(input: string): string {
  return normalizeNfc(input)
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalizes numbered pinyin: converts `u:`/`[nl]v` -> `ü`, lowercases, collapses spaces, NFC.
 */
export function normalizeNumberedPinyin(raw: string): string {
  return normalizeNfc(raw)
    .replace(/U:/g, "Ü")
    .replace(/u:/g, "ü")
    .replace(/(^|[^a-zA-Z])([lnLN])v/g, "$1$2ü")
    .replace(/([a-zA-Z])v(?=[1-5]?($|[^a-zA-Z]))/g, "$1ü")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function applyToneToSyllable(syllable: string, tone: number): string {
  if (tone < 1 || tone > 4) {
    return syllable;
  }

  const lower = syllable.toLowerCase();
  let targetIndex = -1;

  const idxA = lower.indexOf("a");
  const idxE = lower.indexOf("e");
  const idxOu = lower.indexOf("ou");

  if (idxA !== -1) {
    targetIndex = idxA;
  } else if (idxE !== -1) {
    targetIndex = idxE;
  } else if (idxOu !== -1) {
    targetIndex = idxOu;
  } else {
    for (let i = lower.length - 1; i >= 0; i -= 1) {
      const ch = lower[i];
      if (ch === "i" || ch === "o" || ch === "u" || ch === "ü") {
        targetIndex = i;
        break;
      }
    }
  }

  if (targetIndex === -1) {
    return syllable;
  }

  const chars = Array.from(syllable);
  const original = chars[targetIndex];
  if (!original) {
    return syllable;
  }
  const table = TONE_MARKS[original];
  if (!table) {
    return syllable;
  }
  const marked = table[tone];
  if (!marked) {
    return syllable;
  }
  chars[targetIndex] = marked;
  return chars.join("");
}

/**
 * Converts numbered pinyin (e.g. `lu:3 you2`, `nv3`, `xue2 sheng5`, `r5`) to toned NFC pinyin.
 */
export function numberedToTonedPinyin(raw: string): string {
  const normalized = normalizeNumberedPinyin(raw);
  if (!normalized) {
    return "";
  }

  return normalized
    .split(/\s+/)
    .map((token) => {
      const match = /^([a-zü]+)([1-5])?$/u.exec(token);
      if (!match) {
        return token;
      }
      const base = match[1] ?? "";
      const tone = match[2] ? Number.parseInt(match[2], 10) : 5;
      return applyToneToSyllable(base, tone);
    })
    .join(" ");
}

/**
 * Tone-stripped ASCII pinyin for search indexing (e.g. `lǚ yóu` -> `lu you`).
 */
export function stripPinyinTones(pinyin: string): string {
  return foldVietnamese(
    normalizeNfc(pinyin)
      .replace(/u:/gi, "u")
      .replace(/(^|[^a-zA-Z])([lnLN])v/g, "$1$2u")
      .replace(/[1-5]/g, ""),
  );
}

export function compactPinyin(pinyin: string): string {
  return stripPinyinTones(pinyin).replace(/\s+/g, "");
}

/**
 * Natural identity key: `simplified|traditional|pinyin_numbered` (all NFC, pinyin lowercased).
 * Guarantees homographs (`行 xíng` vs `行 háng`, `长 cháng` vs `长 zhǎng`) and
 * distinct traditional forms (`裏` vs `里`) never conflate.
 */
export function buildEntryId(
  simplified: string,
  traditional: string,
  pinyinNumbered: string,
): string {
  const s = normalizeNfc(simplified).trim();
  const t = normalizeNfc(traditional).trim();
  const p = normalizeNumberedPinyin(pinyinNumbered);
  return `${s}|${t}|${p}`;
}

export function computeDefinitionsFolded(
  senses: EntrySense[],
  lang: "vi" | "en",
): string {
  const parts: string[] = [];
  for (const sense of senses) {
    const def = lang === "vi" ? sense.definitionVi : sense.definitionEn;
    if (def?.trim()) {
      parts.push(def.trim());
    }
    if (sense.example) {
      const exampleText =
        lang === "vi"
          ? sense.example.translationVi
          : sense.example.translationEn;
      if (exampleText?.trim()) {
        parts.push(exampleText.trim());
      }
    }
  }
  return foldVietnamese(parts.join(" ; "));
}

/**
 * Filters `traditionalVariants` to alternate traditional forms only:
 * never duplicates `traditional` itself and never includes `simplified` when it equals `traditional`.
 */
export function cleanTraditionalVariants(
  variants: Iterable<string>,
  traditional: string,
  simplified: string,
): string[] {
  const trad = normalizeNfc(traditional).trim();
  const simp = normalizeNfc(simplified).trim();
  return uniqueStrings(variants).filter(
    (v) => v !== trad && !(v === simp && simp === trad),
  );
}

/**
 * Enforces the E3 invariant: unverified entries may NEVER carry a verdict.
 */
export function enforceE3VerdictInvariant<T extends { isVerified: boolean; verdict: HanVietVerdict | null }>(
  entry: T,
): T {
  if (!entry.isVerified && entry.verdict !== null) {
    return { ...entry, verdict: null };
  }
  return entry;
}

export function uniqueStrings(values: Iterable<string>): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const normalized = normalizeNfc(value).trim();
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }
  return result;
}
