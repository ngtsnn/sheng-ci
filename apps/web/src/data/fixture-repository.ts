import {
  CHARACTER_FIXTURES,
  DICTIONARY_FIXTURES,
  searchFixtures,
  type CharacterRecord,
  type DictionaryEntry,
  type DictionaryRepository,
  type EntryReportPayload,
  type SearchResponse,
} from "@sheng-ci/dictionary-core";

const entryById = new Map<string, DictionaryEntry>(
  DICTIONARY_FIXTURES.map((entry) => [entry.id, entry]),
);

const charByGlyph = new Map<string, CharacterRecord>(
  CHARACTER_FIXTURES.map((record) => [record.char, record]),
);

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("Aborted", "AbortError");
  }
}

export class LocalFixtureDictionaryRepository implements DictionaryRepository {
  readonly mode = "fixture" as const;
  private reportSeq = 0;

  async search(
    query: string,
    opts?: { limit?: number; signal?: AbortSignal },
  ): Promise<SearchResponse> {
    throwIfAborted(opts?.signal);
    return searchFixtures(query, DICTIONARY_FIXTURES, opts?.limit ?? 20);
  }

  async getEntry(
    id: string,
    opts?: { signal?: AbortSignal },
  ): Promise<DictionaryEntry | null> {
    throwIfAborted(opts?.signal);
    return entryById.get(id) ?? null;
  }

  async getEntriesByIds(
    ids: string[],
    opts?: { signal?: AbortSignal },
  ): Promise<DictionaryEntry[]> {
    if (ids.length === 0) return [];
    throwIfAborted(opts?.signal);
    const results: DictionaryEntry[] = [];
    for (const id of ids) {
      const found = entryById.get(id);
      if (found) results.push(found);
    }
    return results;
  }

  async getCharacter(
    char: string,
    opts?: { signal?: AbortSignal },
  ): Promise<CharacterRecord | null> {
    throwIfAborted(opts?.signal);
    return charByGlyph.get(char) ?? null;
  }

  async submitReport(
    _payload: EntryReportPayload,
    opts?: { signal?: AbortSignal },
  ): Promise<{ ok: boolean; id?: string }> {
    throwIfAborted(opts?.signal);
    this.reportSeq += 1;
    const id = `local-report-${Date.now()}-${this.reportSeq}`;
    return { ok: true, id };
  }
}
