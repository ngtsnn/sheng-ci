import { normalizeNFC } from "./unicode";

const TONE_TABLE: Readonly<Record<string, readonly [string, string, string, string]>> = {
  a: ["ā", "á", "ǎ", "à"],
  e: ["ē", "é", "ě", "è"],
  i: ["ī", "í", "ǐ", "ì"],
  o: ["ō", "ó", "ǒ", "ò"],
  u: ["ū", "ú", "ǔ", "ù"],
  ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
  A: ["Ā", "Á", "Ǎ", "À"],
  E: ["Ē", "É", "Ě", "È"],
  I: ["Ī", "Í", "Ǐ", "Ì"],
  O: ["Ō", "Ó", "Ǒ", "Ò"],
  U: ["Ū", "Ú", "Ǔ", "Ù"],
  Ü: ["Ǖ", "Ǘ", "Ǚ", "Ǜ"],
};

const VOWEL_TO_BASE: Readonly<Record<string, string>> = {
  ā: "a",
  á: "a",
  ǎ: "a",
  à: "a",
  ē: "e",
  é: "e",
  ě: "e",
  è: "e",
  ī: "i",
  í: "i",
  ǐ: "i",
  ì: "i",
  ō: "o",
  ó: "o",
  ǒ: "o",
  ò: "o",
  ū: "u",
  ú: "u",
  ǔ: "u",
  ù: "u",
  ǖ: "ü",
  ǘ: "ü",
  ǚ: "ü",
  ǜ: "ü",
  Ā: "A",
  Á: "A",
  Ǎ: "A",
  À: "A",
  Ē: "E",
  É: "E",
  Ě: "E",
  È: "E",
  Ī: "I",
  Í: "I",
  Ǐ: "I",
  Ì: "I",
  Ō: "O",
  Ó: "O",
  Ǒ: "O",
  Ò: "O",
  Ū: "U",
  Ú: "U",
  Ǔ: "U",
  Ù: "U",
  Ǖ: "Ü",
  Ǘ: "Ü",
  Ǚ: "Ü",
  Ǜ: "Ü",
};

const NUMBERED_SYLLABLE_REGEX = /([A-Za-züÜāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜĀÁǍÀĒÉĚÈĪÍǏÌŌÓǑÒŪÚǓÙǕǗǙǛ]+)([0-5])/g;

export function normalizeUmlautInput(input: string): string {
  return normalizeNFC(input)
    .replace(/u:/g, "ü")
    .replace(/U:/g, "Ü")
    .replace(
      /(^|[^a-zA-Z])([nlNL])([vV])(?=[a-zA-Z0-5]|$)/g,
      (_match, prefix: string, consonant: string, vChar: string) =>
        `${prefix}${consonant}${vChar === "V" ? "Ü" : "ü"}`,
    );
}

function stripToneChars(input: string): string {
  let out = "";
  for (const ch of Array.from(input)) {
    out += VOWEL_TO_BASE[ch] ?? ch;
  }
  return out;
}

function findToneMarkIndex(syllable: string): number {
  const lower = syllable.toLowerCase();
  const aIdx = lower.indexOf("a");
  if (aIdx !== -1) return aIdx;

  const eIdx = lower.indexOf("e");
  if (eIdx !== -1) return eIdx;

  const ouIdx = lower.indexOf("ou");
  if (ouIdx !== -1) return ouIdx;

  let lastVowel = -1;
  for (let i = 0; i < lower.length; i += 1) {
    const ch = lower[i];
    if (ch !== undefined && "iouü".includes(ch)) {
      lastVowel = i;
    }
  }
  return lastVowel;
}

function applyToneToSyllable(rawSyllable: string, toneDigit: number): string {
  const base = stripToneChars(rawSyllable);
  if (toneDigit === 0 || toneDigit === 5) {
    return base;
  }

  const chars = Array.from(base);
  const idx = findToneMarkIndex(base);
  if (idx === -1) return base;

  const target = chars[idx];
  if (target === undefined) return base;

  const row = TONE_TABLE[target];
  if (!row) return base;

  const marked = row[toneDigit - 1];
  if (marked === undefined) return base;

  chars[idx] = marked;
  return chars.join("");
}

export function numberedToToned(input: string): string {
  const normalized = normalizeUmlautInput(input);
  return normalized.replace(
    NUMBERED_SYLLABLE_REGEX,
    (_match, syllable: string, digitStr: string) => {
      const toneDigit = Number(digitStr);
      return applyToneToSyllable(syllable, toneDigit);
    },
  );
}

export function tonedToToneless(
  input: string,
  opts?: { preserveUmlaut?: boolean },
): string {
  const preserveUmlaut = opts?.preserveUmlaut ?? false;
  const normalized = normalizeUmlautInput(input);
  const stripped = stripToneChars(normalized).replace(/[0-5]/g, "");

  if (preserveUmlaut) {
    return stripped;
  }
  return stripped.replace(/ü/g, "u").replace(/Ü/g, "U");
}

export interface NormalizedPinyinQuery {
  toned: string;
  toneless: string;
  compact: string;
}

export function normalizePinyinQuery(input: string): NormalizedPinyinQuery {
  const lowered = normalizeNFC(input).toLowerCase().trim();
  const toned = numberedToToned(lowered).replace(/\s+/g, " ").trim();
  const toneless = tonedToToneless(toned)
    .toLowerCase()
    .replace(/[^a-z\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const compact = toneless.replace(/[\s'-]/g, "");
  return { toned, toneless, compact };
}
