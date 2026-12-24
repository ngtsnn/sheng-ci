import {
  buildEntryId,
  compactPinyin,
  computeDefinitionsFolded,
  normalizeNfc,
  normalizeNumberedPinyin,
  numberedToTonedPinyin,
  stripPinyinTones,
  uniqueStrings,
  type DictionaryEntry,
  type EntrySense,
  type EntrySource,
} from "./types.js";

export interface CedictRecord {
  id: string;
  traditional: string;
  simplified: string;
  traditionalVariants: string[];
  pinyinNumbered: string;
  pinyinToned: string;
  pinyinToneless: string;
  pinyinCompact: string;
  glosses: string[];
}

const CEDICT_LINE_RE = /^(\S+)\s+(\S+)\s+\[([^\]]+)\]\s+\/(.+)\/\s*$/;

/**
 * Parses a single CC-CEDICT (or CVDICT) formatted line.
 * Returns null for blank lines, `#` comments, or malformed entries.
 */
export function parseCedictLine(rawLine: string): CedictRecord | null {
  const line = normalizeNfc(rawLine).replace(/^\uFEFF/, "").trim();
  if (!line || line.startsWith("#")) {
    return null;
  }

  const match = CEDICT_LINE_RE.exec(line);
  if (!match) {
    return null;
  }

  const traditional = match[1]?.trim() ?? "";
  const simplified = match[2]?.trim() ?? "";
  const rawPinyin = match[3]?.trim() ?? "";
  const rawGlosses = match[4] ?? "";

  if (!traditional || !simplified || !rawPinyin) {
    return null;
  }

  const pinyinNumbered = normalizeNumberedPinyin(rawPinyin);
  const pinyinToned = numberedToTonedPinyin(pinyinNumbered);
  const pinyinToneless = stripPinyinTones(pinyinNumbered);
  const pinyinCompact = compactPinyin(pinyinNumbered);

  const glosses = uniqueStrings(
    rawGlosses
      .split("/")
      .map((g) => g.trim())
      .filter(Boolean),
  );

  if (glosses.length === 0) {
    return null;
  }

  return {
    id: buildEntryId(simplified, traditional, pinyinNumbered),
    traditional,
    simplified,
    traditionalVariants: [],
    pinyinNumbered,
    pinyinToned,
    pinyinToneless,
    pinyinCompact,
    glosses,
  };
}

/**
 * Parses a full CC-CEDICT or CVDICT text payload into `DictionaryEntry` objects.
 *
 * Groups strictly by full natural `id` (`simplified|traditional|pinyinNumbered`) so both
 * homographs (`行 xíng` vs `行 háng`) AND distinct traditional forms (`裏` vs `里`)
 * remain separate entries instead of silently merging.
 */
export function parseCedict(
  content: string,
  options?: {
    source?: EntrySource;
    license?: string;
    glossLang?: "en" | "vi";
    updatedAt?: string;
  },
): DictionaryEntry[] {
  const source: EntrySource = options?.source ?? "cedict";
  const glossLang = options?.glossLang ?? (source === "cvdict" ? "vi" : "en");
  const license =
    options?.license ??
    (source === "cvdict"
      ? "UNVERIFIED — verify CVDICT upstream license before shipping"
      : "CC BY-SA 4.0 (MDBG CC-CEDICT)");
  const updatedAt = options?.updatedAt ?? new Date().toISOString();

  // Deduplicate strictly by full natural key `simplified|traditional|pinyinNumbered`.
  const grouped = new Map<string, CedictRecord>();

  for (const rawLine of content.split(/\r?\n/)) {
    const parsed = parseCedictLine(rawLine);
    if (!parsed) {
      continue;
    }

    const existing = grouped.get(parsed.id);
    if (!existing) {
      grouped.set(parsed.id, parsed);
      continue;
    }

    existing.glosses = uniqueStrings([...existing.glosses, ...parsed.glosses]);
  }

  const entries: DictionaryEntry[] = [];
  for (const record of grouped.values()) {
    const joined = record.glosses.join("; ");
    const senses: EntrySense[] = [
      {
        order: 1,
        definitionVi: glossLang === "vi" ? joined : "",
        ...(glossLang === "en" ? { definitionEn: joined } : {}),
      },
    ];

    entries.push({
      id: record.id,
      simplified: record.simplified,
      traditional: record.traditional,
      traditionalVariants: [],
      pinyinToned: record.pinyinToned,
      pinyinNumbered: record.pinyinNumbered,
      pinyinToneless: record.pinyinToneless,
      pinyinCompact: record.pinyinCompact,
      hanViet: "",
      hanVietFolded: "",
      hskLevel: null,
      frequencyRank: null,
      source,
      isVerified: false,
      provenance: {
        source,
        license,
        machineGenerated: true,
      },
      // E3 invariant: unverified corpus rows always start with verdict = null
      verdict: null,
      senses,
      definitionsViFolded: computeDefinitionsFolded(senses, "vi"),
      definitionsEnFolded: computeDefinitionsFolded(senses, "en"),
      relatedIds: [],
      updatedAt,
    });
  }

  return entries;
}

export function parseCvdict(
  content: string,
  options?: { license?: string; updatedAt?: string },
): DictionaryEntry[] {
  return parseCedict(content, {
    source: "cvdict",
    glossLang: "vi",
    license: options?.license,
    updatedAt: options?.updatedAt,
  });
}
