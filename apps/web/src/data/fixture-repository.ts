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

export type DevNetworkSimulation = "normal" | "slow" | "offline" | "error";

const entryById = new Map<string, DictionaryEntry>(
  DICTIONARY_FIXTURES.map((entry) => [entry.id, entry]),
);

const charByGlyph = new Map<string, CharacterRecord>(
  CHARACTER_FIXTURES.map((record) => [record.char, record]),
);

function wait(ms: number, signal?: { aborted: boolean; addEventListener?: (t: "abort", l: () => void, o?: { once?: boolean }) => void; removeEventListener?: (t: "abort", l: () => void) => void }): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener?.("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener?.("abort", onAbort, { once: true });
  });
}

export class LocalFixtureDictionaryRepository implements DictionaryRepository {
  readonly mode = "fixture" as const;
  private simulation: DevNetworkSimulation = "normal";
  private readonly submittedReports: Array<EntryReportPayload & { id: string; createdAt: string }> = [];

  setSimulation(next: DevNetworkSimulation): void {
    this.simulation = next;
  }

  getSimulation(): DevNetworkSimulation {
    return this.simulation;
  }

  private async maybeSimulate(signal?: { aborted: boolean; addEventListener?: (t: "abort", l: () => void, o?: { once?: boolean }) => void; removeEventListener?: (t: "abort", l: () => void) => void }): Promise<void> {
    if (this.simulation === "offline") {
      throw new TypeError("Failed to fetch (simulated offline)");
    }
    if (this.simulation === "error") {
      await wait(150, signal);
      throw new Error("Simulated server error");
    }
    if (this.simulation === "slow") {
      await wait(3200, signal);
    } else {
      await wait(40, signal);
    }
  }

  async search(
    query: string,
    opts?: { limit?: number; signal?: AbortSignal },
  ): Promise<SearchResponse> {
    await this.maybeSimulate(opts?.signal);
    return searchFixtures(query, DICTIONARY_FIXTURES, opts?.limit ?? 20);
  }

  async getEntry(
    id: string,
    opts?: { signal?: AbortSignal },
  ): Promise<DictionaryEntry | null> {
    await this.maybeSimulate(opts?.signal);
    return entryById.get(id) ?? null;
  }

  async getEntriesByIds(
    ids: string[],
    opts?: { signal?: AbortSignal },
  ): Promise<DictionaryEntry[]> {
    if (ids.length === 0) return [];
    await this.maybeSimulate(opts?.signal);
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
    if (this.simulation === "offline") {
      throw new TypeError("Failed to fetch (simulated offline)");
    }
    if (opts?.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    return charByGlyph.get(char) ?? null;
  }

  async submitReport(
    payload: EntryReportPayload,
    opts?: { signal?: AbortSignal },
  ): Promise<{ ok: boolean; id?: string }> {
    await this.maybeSimulate(opts?.signal);
    const id = `local-report-${Date.now()}-${this.submittedReports.length + 1}`;
    this.submittedReports.push({
      ...payload,
      id,
      createdAt: new Date().toISOString(),
    });
    return { ok: true, id };
  }
}
