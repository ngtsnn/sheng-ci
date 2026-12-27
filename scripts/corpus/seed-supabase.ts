import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { fileURLToPath } from "node:url";
import { enforceE3VerdictInvariant, type DictionaryCharacter, type DictionaryEntry } from "./types.js";

interface DbEntryRow {
  id: string;
  simplified: string;
  traditional: string;
  traditional_variants: string[];
  pinyin_toned: string;
  pinyin_numbered: string;
  pinyin_toneless: string;
  pinyin_compact: string;
  han_viet: string;
  han_viet_folded: string;
  hsk_level: number | null;
  frequency_rank: number | null;
  source: string;
  is_verified: boolean;
  provenance: Record<string, unknown>;
  verdict: Record<string, unknown> | null;
  senses: unknown[];
  definitions_vi_folded: string;
  definitions_en_folded: string;
  related_ids: string[];
  updated_at: string;
}

interface DbCharacterRow {
  char: string;
  code_point_hex: string;
  han_viet_readings: string[];
  pinyin_readings: string[];
  radical: string;
  radical_number: number | null;
  stroke_count: number;
  components: string[];
  decomposition: string | null;
  hsk_level: number | null;
  hsk_skill: string | null;
  stroke_data: Record<string, unknown> | null;
  is_verified: boolean;
  provenance: Record<string, unknown>;
  updated_at: string;
}

function toDbEntryRow(entry: DictionaryEntry): DbEntryRow {
  const safe = enforceE3VerdictInvariant(entry);
  return {
    id: safe.id,
    simplified: safe.simplified,
    traditional: safe.traditional,
    traditional_variants: safe.traditionalVariants,
    pinyin_toned: safe.pinyinToned,
    pinyin_numbered: safe.pinyinNumbered,
    pinyin_toneless: safe.pinyinToneless,
    pinyin_compact: safe.pinyinCompact,
    han_viet: safe.hanViet,
    han_viet_folded: safe.hanVietFolded,
    hsk_level: safe.hskLevel,
    frequency_rank: safe.frequencyRank,
    source: safe.source,
    is_verified: safe.isVerified,
    provenance: safe.provenance as unknown as Record<string, unknown>,
    verdict: safe.isVerified ? (safe.verdict as unknown as Record<string, unknown> | null) : null,
    senses: safe.senses,
    definitions_vi_folded: safe.definitionsViFolded,
    definitions_en_folded: safe.definitionsEnFolded,
    related_ids: safe.relatedIds,
    updated_at: safe.updatedAt,
  };
}

function toDbCharacterRow(ch: DictionaryCharacter): DbCharacterRow {
  return {
    char: ch.char,
    code_point_hex: ch.codePointHex,
    han_viet_readings: ch.hanVietReadings,
    pinyin_readings: ch.pinyinReadings,
    radical: ch.radical,
    radical_number: ch.radicalNumber,
    stroke_count: ch.strokeCount,
    components: ch.components,
    decomposition: ch.decomposition,
    hsk_level: ch.hskLevel,
    hsk_skill: ch.hskSkill,
    stroke_data: ch.strokeData,
    is_verified: ch.isVerified,
    provenance: ch.provenance as unknown as Record<string, unknown>,
    updated_at: ch.updatedAt,
  };
}

async function readJsonl<T>(filePath: string): Promise<T[]> {
  const rows: T[] = [];
  const stream = fs.createReadStream(filePath, { encoding: "utf8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    rows.push(JSON.parse(trimmed) as T);
  }
  return rows;
}

async function upsertBatches<T>(
  supabaseUrl: string,
  serviceRoleKey: string,
  table: string,
  onConflict: string,
  rows: T[],
  batchSize: number,
  dryRun: boolean,
): Promise<void> {
  const totalBatches = Math.ceil(rows.length / batchSize);
  if (rows.length === 0) {
    console.log(`[${table}] 0 rows — skipping.`);
    return;
  }

  console.log(`[${table}] ${dryRun ? "DRY RUN" : "Upserting"} ${rows.length} rows in ${totalBatches} batch(es) of up to ${batchSize}...`);
  if (dryRun) {
    return;
  }

  const endpoint = `${supabaseUrl.replace(/\/$/, "")}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`;
  for (let i = 0; i < totalBatches; i += 1) {
    const chunk = rows.slice(i * batchSize, (i + 1) * batchSize);
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(chunk),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`[${table}] Batch ${i + 1}/${totalBatches} failed (${res.status}): ${body}`);
    }
    console.log(`[${table}] Batch ${i + 1}/${totalBatches} OK (${chunk.length} rows).`);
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

async function main(): Promise<void> {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const args = parseCliArgs(process.argv.slice(2));
  const dryRun = args["dry-run"] === "true";
  const batchSize = Math.max(1, Math.min(1000, Number.parseInt(args["batch-size"] ?? "500", 10) || 500));

  const entriesPath = path.resolve(args["entries"] ?? path.join(__dirname, "dist", "entries.jsonl"));
  const charsPath = path.resolve(args["characters"] ?? path.join(__dirname, "dist", "characters.jsonl"));

  const supabaseUrl = process.env.SUPABASE_URL ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

  if (!dryRun && (!supabaseUrl || !serviceRoleKey)) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set (or pass --dry-run).");
  }

  if (fs.existsSync(entriesPath)) {
    const rawEntries = await readJsonl<DictionaryEntry>(entriesPath);
    let e3Violations = 0;
    const dbRows = rawEntries.map((entry) => {
      if (!entry.isVerified && entry.verdict !== null) {
        e3Violations += 1;
      }
      return toDbEntryRow(entry);
    });
    if (e3Violations > 0) {
      throw new Error(`E3 invariant violation detected in ${entriesPath}: ${e3Violations} unverified row(s) carried a verdict.`);
    }
    await upsertBatches(supabaseUrl, serviceRoleKey, "dictionary_entries", "id", dbRows, batchSize, dryRun);
  } else {
    console.log(`Entries file not found (${entriesPath}) — skipping.`);
  }

  if (fs.existsSync(charsPath)) {
    const rawChars = await readJsonl<DictionaryCharacter>(charsPath);
    const dbRows = rawChars.map(toDbCharacterRow);
    await upsertBatches(supabaseUrl, serviceRoleKey, "dictionary_characters", "char", dbRows, batchSize, dryRun);
  } else {
    console.log(`Characters file not found (${charsPath}) — skipping.`);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
