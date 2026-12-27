import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseCedict, parseCvdict } from "./parse-cedict.js";
import { parseUnihan, type UnihanCharacterData } from "./parse-unihan.js";
import {
  buildEntryId,
  cleanTraditionalVariants,
  compactPinyin,
  computeDefinitionsFolded,
  enforceE3VerdictInvariant,
  foldVietnamese,
  normalizeNfc,
  normalizeNumberedPinyin,
  stripPinyinTones,
  uniqueStrings,
  type CuratedOverrideInput,
  type DictionaryCharacter,
  type DictionaryEntry,
  type EntryProvenance,
  type EntrySense,
} from "./types.js";

export interface HskWordRecord {
  simplified: string;
  level: number;
  pinyinNumbered?: string;
}

export interface HskCharacterRecord {
  char: string;
  level: number;
  skill: "writing" | "recognition";
}

export interface BuildEntriesInput {
  cedictEntries?: DictionaryEntry[];
  cvdictEntries?: DictionaryEntry[];
  unihanMap?: Map<string, UnihanCharacterData>;
  hskWords?: HskWordRecord[];
  overrides?: CuratedOverrideInput[];
  updatedAt?: string;
}

function deriveHanVietFromUnihan(
  simplified: string,
  unihanMap?: Map<string, UnihanCharacterData>,
): string {
  if (!unihanMap || unihanMap.size === 0) {
    return "";
  }
  const parts: string[] = [];
  for (const ch of Array.from(normalizeNfc(simplified))) {
    const reading = unihanMap.get(ch)?.hanVietReadings[0];
    if (!reading) {
      return "";
    }
    parts.push(reading.toLowerCase());
  }
  return parts.join(" ");
}

function splitGlosses(value?: string): string[] {
  if (!value) return [];
  return value
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean);
}

function mergeSenses(base: EntrySense[], overlay: EntrySense[]): EntrySense[] {
  const vi = uniqueStrings([
    ...overlay.flatMap((s) => splitGlosses(s.definitionVi)),
    ...base.flatMap((s) => splitGlosses(s.definitionVi)),
  ]).join("; ");

  const en = uniqueStrings([
    ...overlay.flatMap((s) => splitGlosses(s.definitionEn)),
    ...base.flatMap((s) => splitGlosses(s.definitionEn)),
  ]).join("; ");

  const pos = overlay[0]?.pos ?? base[0]?.pos;
  const measureWord = overlay[0]?.measureWord ?? base[0]?.measureWord;
  const example = overlay[0]?.example ?? base[0]?.example;

  const merged: EntrySense = {
    order: 1,
    definitionVi: vi,
  };
  if (pos) {
    merged.pos = pos;
  }
  if (en) {
    merged.definitionEn = en;
  }
  if (measureWord) {
    merged.measureWord = measureWord;
  }
  if (example) {
    merged.example = example;
  }
  return [merged];
}

function mergeProvenance(
  primary: EntryProvenance,
  secondary: EntryProvenance,
  machineGenerated: boolean,
): EntryProvenance {
  const sources = uniqueStrings([
    ...primary.source.split("+"),
    ...secondary.source.split("+"),
  ]).join("+");
  const licenses = uniqueStrings([
    ...primary.license.split(";"),
    ...secondary.license.split(";"),
  ]).join("; ");

  const result: EntryProvenance = {
    source: sources,
    license: licenses,
    machineGenerated,
  };
  const reviewedBy = primary.reviewedBy ?? secondary.reviewedBy;
  const reviewedAt = primary.reviewedAt ?? secondary.reviewedAt;
  if (reviewedBy) {
    result.reviewedBy = reviewedBy;
  }
  if (reviewedAt) {
    result.reviewedAt = reviewedAt;
  }
  return result;
}

function normalizeSenses(senses: EntrySense[]): EntrySense[] {
  return senses.map((sense, index) => ({
    ...sense,
    order: sense.order ?? index + 1,
  }));
}

function overrideToEntry(input: CuratedOverrideInput, updatedAt: string): DictionaryEntry {
  const simplified = normalizeNfc(input.simplified).trim();
  const traditional = normalizeNfc(input.traditional).trim();
  const pinyinNumbered = normalizeNumberedPinyin(input.pinyinNumbered);
  const pinyinToned = normalizeNfc(input.pinyinToned).trim();
  const hanViet = normalizeNfc(input.hanViet).trim();
  const ts = input.updatedAt ?? updatedAt;
  const senses = normalizeSenses(input.senses);

  const entry: DictionaryEntry = {
    id: buildEntryId(simplified, traditional, pinyinNumbered),
    simplified,
    traditional,
    traditionalVariants: cleanTraditionalVariants(
      input.traditionalVariants ?? [],
      traditional,
      simplified,
    ),
    pinyinToned,
    pinyinNumbered,
    pinyinToneless: stripPinyinTones(pinyinNumbered),
    pinyinCompact: compactPinyin(pinyinNumbered),
    hanViet,
    hanVietFolded: foldVietnamese(hanViet),
    hskLevel: input.hskLevel ?? null,
    frequencyRank: input.frequencyRank ?? null,
    source: "curated",
    isVerified: input.isVerified,
    provenance: {
      source: input.provenance.source,
      license: input.provenance.license,
      machineGenerated: input.provenance.machineGenerated,
      ...(input.provenance.reviewedBy ? { reviewedBy: input.provenance.reviewedBy } : {}),
      ...(input.provenance.reviewedAt ? { reviewedAt: input.provenance.reviewedAt } : {}),
    },
    verdict: input.verdict,
    senses,
    definitionsViFolded: computeDefinitionsFolded(senses, "vi"),
    definitionsEnFolded: computeDefinitionsFolded(senses, "en"),
    relatedIds: uniqueStrings(input.relatedIds ?? []),
    updatedAt: ts,
  };

  return enforceE3VerdictInvariant(entry);
}

/**
 * Pure merge pipeline combining CC-CEDICT, CVDICT, Unihan Hán-Việt readings,
 * HSK 3.0 levels, and curated verified overrides.
 *
 * Deduplicates strictly by full natural `id` (`simplified|traditional|pinyinNumbered`)
 * so homographs and distinct traditional forms (`裏` vs `里`) never conflate.
 * Guarantees the E3 invariant on every emitted row: unverified entries ALWAYS
 * have `verdict: null`.
 */
export function buildEntries(input: BuildEntriesInput): DictionaryEntry[] {
  const updatedAt = input.updatedAt ?? new Date().toISOString();
  const byId = new Map<string, DictionaryEntry>();

  const register = (entry: DictionaryEntry): void => {
    const clean = enforceE3VerdictInvariant(entry);
    byId.set(clean.id, clean);
  };

  // 1. Base CC-CEDICT entries (unverified, verdict = null)
  for (const cedict of input.cedictEntries ?? []) {
    const hanViet = cedict.hanViet || deriveHanVietFromUnihan(cedict.simplified, input.unihanMap);
    register({
      ...cedict,
      traditionalVariants: cleanTraditionalVariants(
        cedict.traditionalVariants,
        cedict.traditional,
        cedict.simplified,
      ),
      hanViet,
      hanVietFolded: foldVietnamese(hanViet),
      verdict: null,
      isVerified: false,
      updatedAt: cedict.updatedAt || updatedAt,
    });
  }

  // 2. Overlay CVDICT Vietnamese definitions strictly onto matching `id`
  for (const cvdict of input.cvdictEntries ?? []) {
    const existing = byId.get(cvdict.id);

    if (!existing) {
      const hanViet = cvdict.hanViet || deriveHanVietFromUnihan(cvdict.simplified, input.unihanMap);
      register({
        ...cvdict,
        traditionalVariants: cleanTraditionalVariants(
          cvdict.traditionalVariants,
          cvdict.traditional,
          cvdict.simplified,
        ),
        hanViet,
        hanVietFolded: foldVietnamese(hanViet),
        verdict: null,
        isVerified: false,
        updatedAt: cvdict.updatedAt || updatedAt,
      });
      continue;
    }

    const senses = mergeSenses(existing.senses, cvdict.senses);
    const traditionalVariants = cleanTraditionalVariants(
      [...existing.traditionalVariants, ...cvdict.traditionalVariants],
      existing.traditional,
      existing.simplified,
    );

    register({
      ...existing,
      traditionalVariants,
      source: existing.source === "curated" ? "curated" : "cvdict",
      senses,
      definitionsViFolded: computeDefinitionsFolded(senses, "vi"),
      definitionsEnFolded: computeDefinitionsFolded(senses, "en"),
      provenance: mergeProvenance(existing.provenance, cvdict.provenance, true),
      // Still unverified after automated merge — verdict MUST remain null
      isVerified: false,
      verdict: null,
      updatedAt,
    });
  }

  // 3. Apply HSK 3.0 word levels
  if (input.hskWords && input.hskWords.length > 0) {
    const bySimp = new Map<string, DictionaryEntry[]>();
    for (const entry of byId.values()) {
      const list = bySimp.get(entry.simplified) ?? [];
      list.push(entry);
      bySimp.set(entry.simplified, list);
    }

    for (const word of input.hskWords) {
      const simp = normalizeNfc(word.simplified).trim();
      const targetPinyin = word.pinyinNumbered ? normalizeNumberedPinyin(word.pinyinNumbered) : null;
      const candidates = bySimp.get(simp) ?? [];
      for (const candidate of candidates) {
        if (targetPinyin && candidate.pinyinNumbered !== targetPinyin) {
          continue;
        }
        const nextLevel =
          candidate.hskLevel === null ? word.level : Math.min(candidate.hskLevel, word.level);
        candidate.hskLevel = nextLevel;
        if (candidate.source !== "curated") {
          candidate.source = "hsk_bundled";
        }
      }
    }
  }

  // 4. Apply curated overrides strictly by full natural `id`
  //    (verified entries retain verdict; unverified still stripped by E3!)
  for (const override of input.overrides ?? []) {
    const entry = overrideToEntry(override, updatedAt);
    const existing = byId.get(entry.id);
    if (!existing) {
      register(entry);
      continue;
    }

    const traditionalVariants = cleanTraditionalVariants(
      [...existing.traditionalVariants, ...entry.traditionalVariants],
      entry.traditional,
      entry.simplified,
    );

    const merged: DictionaryEntry = {
      ...existing,
      ...entry,
      traditionalVariants,
      hskLevel: entry.hskLevel ?? existing.hskLevel,
      frequencyRank: entry.frequencyRank ?? existing.frequencyRank,
      senses: entry.senses.length > 0 ? entry.senses : existing.senses,
      provenance: mergeProvenance(
        entry.provenance,
        existing.provenance,
        entry.provenance.machineGenerated,
      ),
      relatedIds: uniqueStrings([...entry.relatedIds, ...existing.relatedIds]),
    };
    merged.definitionsViFolded = computeDefinitionsFolded(merged.senses, "vi");
    merged.definitionsEnFolded = computeDefinitionsFolded(merged.senses, "en");

    register(merged);
  }

  // Final E3 sweep + deterministic sort
  return Array.from(byId.values())
    .map(enforceE3VerdictInvariant)
    .sort((a, b) => {
      if (a.isVerified !== b.isVerified) return a.isVerified ? -1 : 1;
      const hskA = a.hskLevel ?? 99;
      const hskB = b.hskLevel ?? 99;
      if (hskA !== hskB) return hskA - hskB;
      return a.id.localeCompare(b.id, "zh");
    });
}

export function buildCharacters(options: {
  unihanMap: Map<string, UnihanCharacterData>;
  hskCharacters?: HskCharacterRecord[];
  strokeDataDir?: string;
  updatedAt?: string;
}): DictionaryCharacter[] {
  const updatedAt = options.updatedAt ?? new Date().toISOString();
  const hskByChar = new Map<string, HskCharacterRecord>();
  for (const item of options.hskCharacters ?? []) {
    hskByChar.set(normalizeNfc(item.char), item);
  }

  const results: DictionaryCharacter[] = [];
  for (const data of options.unihanMap.values()) {
    if (!data.radical || !data.strokeCount || data.strokeCount <= 0) {
      continue;
    }

    let strokeData: Record<string, unknown> | null = null;
    const sources = ["unihan"];
    const licenses = ["Unicode License v3 (Unihan)"];

    if (options.strokeDataDir) {
      const candidatePath = path.join(options.strokeDataDir, `${data.char}.json`);
      if (fs.existsSync(candidatePath)) {
        try {
          strokeData = JSON.parse(fs.readFileSync(candidatePath, "utf8")) as Record<string, unknown>;
          sources.push("hanzi-writer-data");
          licenses.push("Arphic Public License (Make Me A Hanzi / hanzi-writer-data)");
        } catch {
          strokeData = null;
        }
      }
    }

    const hsk = hskByChar.get(data.char);

    results.push({
      char: data.char,
      codePointHex: data.codePointHex,
      hanVietReadings: data.hanVietReadings,
      pinyinReadings: data.pinyinReadings,
      radical: data.radical,
      radicalNumber: data.radicalNumber,
      strokeCount: data.strokeCount,
      components: [],
      decomposition: null,
      hskLevel: hsk?.level ?? null,
      hskSkill: hsk?.skill ?? null,
      strokeData,
      isVerified: false,
      provenance: {
        source: sources.join("+"),
        license: licenses.join("; "),
        machineGenerated: true,
      },
      updatedAt,
    });
  }

  return results.sort((a, b) => a.codePointHex.localeCompare(b.codePointHex));
}

function parseHskWordsFile(filePath: string): HskWordRecord[] {
  const raw = fs.readFileSync(filePath, "utf8");
  if (filePath.endsWith(".json")) {
    const parsed = JSON.parse(raw) as Array<{ simplified?: string; word?: string; level?: number; pinyinNumbered?: string }>;
    return parsed
      .map((item) => ({
        simplified: (item.simplified ?? item.word ?? "").trim(),
        level: Number(item.level ?? 0),
        ...(item.pinyinNumbered ? { pinyinNumbered: item.pinyinNumbered } : {}),
      }))
      .filter((item) => item.simplified && item.level >= 1 && item.level <= 9);
  }

  const rows: HskWordRecord[] = [];
  for (const rawLine of raw.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const parts = line.split(/[,\t]/).map((p) => p.trim());
    const simp = parts[0] ?? "";
    const level = Number.parseInt(parts[1] ?? "", 10);
    if (!simp || !Number.isFinite(level) || level < 1 || level > 9) continue;
    rows.push({
      simplified: simp,
      level,
      ...(parts[2] ? { pinyinNumbered: parts[2] } : {}),
    });
  }
  return rows;
}

function readUnihanInputs(unihanPath: string): string[] {
  const stat = fs.statSync(unihanPath);
  if (stat.isDirectory()) {
    return fs
      .readdirSync(unihanPath)
      .filter((name) => name.endsWith(".txt"))
      .map((name) => fs.readFileSync(path.join(unihanPath, name), "utf8"));
  }
  return [fs.readFileSync(unihanPath, "utf8")];
}

function writeJsonl(filePath: string, rows: unknown[]): void {
  const fd = fs.openSync(filePath, "w");
  try {
    for (const row of rows) {
      fs.writeSync(fd, `${JSON.stringify(row)}\n`);
    }
  } finally {
    fs.closeSync(fd);
  }
}

function parseCliArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token || !token.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

function runCli(): void {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const args = parseCliArgs(process.argv.slice(2));

  const outDir = path.resolve(args["out-dir"] ?? path.join(__dirname, "dist"));
  const overridesPath = path.resolve(
    args["overrides"] ?? path.join(__dirname, "curated-overrides.json"),
  );
  const limit = args["limit"] ? Number.parseInt(args["limit"], 10) : null;

  const cedictEntries = args["cedict"]
    ? parseCedict(fs.readFileSync(path.resolve(args["cedict"]), "utf8"))
    : [];
  const cvdictEntries = args["cvdict"]
    ? parseCvdict(fs.readFileSync(path.resolve(args["cvdict"]), "utf8"))
    : [];
  const unihanMap = args["unihan"]
    ? parseUnihan(readUnihanInputs(path.resolve(args["unihan"])))
    : new Map<string, UnihanCharacterData>();
  const hskWords = args["hsk"] ? parseHskWordsFile(path.resolve(args["hsk"])) : [];
  const overrides = fs.existsSync(overridesPath)
    ? (JSON.parse(fs.readFileSync(overridesPath, "utf8")) as CuratedOverrideInput[])
    : [];

  let entries = buildEntries({
    cedictEntries,
    cvdictEntries,
    unihanMap,
    hskWords,
    overrides,
  });

  if (limit && Number.isFinite(limit) && limit > 0) {
    entries = entries.slice(0, limit);
  }

  const characters = buildCharacters({
    unihanMap,
    strokeDataDir: args["hanzi-writer"] ? path.resolve(args["hanzi-writer"]) : undefined,
  });

  fs.mkdirSync(outDir, { recursive: true });
  writeJsonl(path.join(outDir, "entries.jsonl"), entries);
  writeJsonl(path.join(outDir, "characters.jsonl"), characters);

  const manifest = {
    generatedAt: new Date().toISOString(),
    entryCount: entries.length,
    verifiedEntryCount: entries.filter((e) => e.isVerified).length,
    characterCount: characters.length,
    inputs: {
      cedict: Boolean(args["cedict"]),
      cvdict: Boolean(args["cvdict"]),
      unihan: Boolean(args["unihan"]),
      hsk: Boolean(args["hsk"]),
      hanziWriter: Boolean(args["hanzi-writer"]),
      overrides: fs.existsSync(overridesPath),
    },
    licenses: uniqueStrings([
      ...entries.flatMap((e) => e.provenance.license.split(";")),
      ...characters.flatMap((c) => c.provenance.license.split(";")),
    ]),
  };
  fs.writeFileSync(path.join(outDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);

  console.log(
    `Built corpus: ${manifest.entryCount} entries (${manifest.verifiedEntryCount} verified), ` +
      `${manifest.characterCount} characters -> ${outDir}`,
  );
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runCli();
}
