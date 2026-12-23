import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  CharacterRecord,
  DictionaryEntry,
  DictionaryRepository,
  EntryReportPayload,
  SearchResponse,
} from "@sheng-ci/dictionary-core";

export interface SupabaseRepoConfig {
  url: string;
  anonKey: string;
}

const MAX_REPORT_NOTE_LENGTH = 1000;

function toRepoError(
  error: { message?: string },
  signal?: AbortSignal,
): Error {
  const message = error.message ?? "Unknown error";
  if (signal?.aborted || /abort/i.test(message)) {
    return new DOMException("Aborted", "AbortError");
  }
  if (/failed to fetch|networkerror|load failed/i.test(message)) {
    return new TypeError(message);
  }
  return new Error(message);
}

type DbEntryRow = {
  id: string;
  simplified: string;
  traditional: string;
  traditional_variants: string[] | null;
  pinyin_toned: string;
  pinyin_numbered: string;
  pinyin_toneless: string;
  han_viet: string;
  han_viet_folded: string;
  hsk_level: number | null;
  frequency_rank: number | null;
  source: DictionaryEntry["source"];
  is_verified: boolean;
  provenance: DictionaryEntry["provenance"];
  verdict: DictionaryEntry["verdict"];
  senses: DictionaryEntry["senses"];
  related_ids: string[] | null;
};

type DbCharacterRow = {
  char: string;
  code_point_hex: string;
  han_viet_readings: string[] | null;
  pinyin_readings: string[] | null;
  radical: string;
  radical_number: number | null;
  stroke_count: number;
  components: string[] | null;
  decomposition: string | null;
  hsk_level: number | null;
  hsk_skill: CharacterRecord["hskSkill"];
  stroke_data: CharacterRecord["strokeData"];
  is_verified: boolean;
  provenance: CharacterRecord["provenance"];
};

function mapEntryRow(row: DbEntryRow): DictionaryEntry {
  return {
    id: row.id,
    simplified: row.simplified,
    traditional: row.traditional,
    traditionalVariants: row.traditional_variants ?? undefined,
    pinyinToned: row.pinyin_toned,
    pinyinNumbered: row.pinyin_numbered,
    pinyinToneless: row.pinyin_toneless,
    hanViet: row.han_viet,
    hanVietFolded: row.han_viet_folded,
    hskLevel: row.hsk_level,
    frequencyRank: row.frequency_rank,
    source: row.source,
    isVerified: row.is_verified,
    provenance: row.provenance,
    // Defense-in-depth E3 invariant: never expose verdict on unverified entries
    verdict: row.is_verified ? row.verdict : null,
    senses: row.senses ?? [],
    relatedIds: row.related_ids ?? undefined,
  };
}

function mapCharacterRow(row: DbCharacterRow): CharacterRecord {
  return {
    char: row.char,
    codePointHex: row.code_point_hex,
    hanVietReadings: row.han_viet_readings ?? [],
    pinyinReadings: row.pinyin_readings ?? [],
    radical: row.radical,
    radicalNumber: row.radical_number ?? undefined,
    strokeCount: row.stroke_count,
    components: row.components ?? [],
    decomposition: row.decomposition ?? undefined,
    hskLevel: row.hsk_level,
    hskSkill: row.hsk_skill,
    strokeData: row.stroke_data ?? undefined,
    isVerified: row.is_verified,
    provenance: row.provenance,
  };
}

export class SupabaseDictionaryRepository implements DictionaryRepository {
  readonly mode = "supabase" as const;
  private readonly client: SupabaseClient;

  constructor(config: SupabaseRepoConfig) {
    this.client = createClient(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  async search(
    query: string,
    opts?: { limit?: number; signal?: AbortSignal },
  ): Promise<SearchResponse> {
    let req = this.client.rpc("search_dictionary", {
      p_query: query,
      p_limit: opts?.limit ?? 20,
    });
    if (opts?.signal) {
      req = req.abortSignal(opts.signal);
    }
    const { data, error } = await req;
    if (error) {
      throw toRepoError(error, opts?.signal);
    }
    const payload = data as Omit<SearchResponse, "source">;
    return {
      ...payload,
      items: (payload.items ?? []).map((item) => ({
        ...item,
        entry: {
          ...item.entry,
          // Defense-in-depth E3 invariant
          verdict: item.entry.isVerified ? item.entry.verdict : null,
        },
      })),
      source: "supabase",
    };
  }

  async getEntry(
    id: string,
    opts?: { signal?: AbortSignal },
  ): Promise<DictionaryEntry | null> {
    let req = this.client
      .from("dictionary_entries")
      .select(
        "id,simplified,traditional,traditional_variants,pinyin_toned,pinyin_numbered,pinyin_toneless,han_viet,han_viet_folded,hsk_level,frequency_rank,source,is_verified,provenance,verdict,senses,related_ids",
      )
      .eq("id", id);
    if (opts?.signal) {
      req = req.abortSignal(opts.signal);
    }
    const { data, error } = await req.maybeSingle();
    if (error) {
      throw toRepoError(error, opts?.signal);
    }
    return data ? mapEntryRow(data as DbEntryRow) : null;
  }

  async getEntriesByIds(
    ids: string[],
    opts?: { signal?: AbortSignal },
  ): Promise<DictionaryEntry[]> {
    if (ids.length === 0) return [];
    let req = this.client
      .from("dictionary_entries")
      .select(
        "id,simplified,traditional,traditional_variants,pinyin_toned,pinyin_numbered,pinyin_toneless,han_viet,han_viet_folded,hsk_level,frequency_rank,source,is_verified,provenance,verdict,senses,related_ids",
      )
      .in("id", ids);
    if (opts?.signal) {
      req = req.abortSignal(opts.signal);
    }
    const { data, error } = await req;
    if (error) {
      throw toRepoError(error, opts?.signal);
    }
    return ((data ?? []) as DbEntryRow[]).map(mapEntryRow);
  }

  async getCharacter(
    char: string,
    opts?: { signal?: AbortSignal },
  ): Promise<CharacterRecord | null> {
    let req = this.client
      .from("dictionary_characters")
      .select(
        "char,code_point_hex,han_viet_readings,pinyin_readings,radical,radical_number,stroke_count,components,decomposition,hsk_level,hsk_skill,stroke_data,is_verified,provenance",
      )
      .eq("char", char);
    if (opts?.signal) {
      req = req.abortSignal(opts.signal);
    }
    const { data, error } = await req.maybeSingle();
    if (error) {
      throw toRepoError(error, opts?.signal);
    }
    return data ? mapCharacterRow(data as DbCharacterRow) : null;
  }

  async submitReport(
    payload: EntryReportPayload,
    opts?: { signal?: AbortSignal },
  ): Promise<{ ok: boolean; id?: string }> {
    const trimmedNote = payload.note?.trim();
    if (trimmedNote && trimmedNote.length > MAX_REPORT_NOTE_LENGTH) {
      throw new Error(
        `Report note exceeds ${MAX_REPORT_NOTE_LENGTH} characters.`,
      );
    }
    let req = this.client
      .from("entry_reports")
      .insert({
        entry_id: payload.entryId,
        category: payload.category,
        note: trimmedNote && trimmedNote.length > 0 ? trimmedNote : null,
        status: "open",
      });
    if (opts?.signal) {
      req = req.abortSignal(opts.signal);
    }
    const { error } = await req;
    if (error) {
      throw toRepoError(error, opts?.signal);
    }
    return { ok: true };
  }
}
