export type HanVietVerdictType =
  | "cognate"
  | "false_friend"
  | "morpheme"
  | "no_route";

export type HskCharSkill = "writing" | "recognition";

export type EntrySource = "hsk_bundled" | "cedict" | "cvdict" | "curated";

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
  id: string;
  simplified: string;
  traditional: string;
  traditionalVariants?: string[];
  pinyinToned: string;
  pinyinNumbered: string;
  pinyinToneless: string;
  hanViet: string;
  hanVietFolded: string;
  hskLevel: number | null;
  frequencyRank?: number | null;
  source: EntrySource;
  isVerified: boolean;
  provenance: EntryProvenance;
  verdict: HanVietVerdict | null;
  senses: EntrySense[];
  relatedIds?: string[];
}

export interface StrokeData {
  char: string;
  strokes: string[];
  medians: number[][][];
}

export interface CharacterRecord {
  char: string;
  codePointHex: string;
  hanVietReadings: string[];
  pinyinReadings: string[];
  radical: string;
  radicalNumber?: number;
  strokeCount: number;
  components: string[];
  decomposition?: string;
  hskLevel: number | null;
  hskSkill: HskCharSkill | null;
  strokeData?: StrokeData;
  isVerified: boolean;
  provenance: EntryProvenance;
}

export type SearchMatchReason =
  | "hanzi_exact"
  | "hanzi_prefix"
  | "hanzi_contains"
  | "pinyin_exact"
  | "pinyin_prefix"
  | "han_viet_exact"
  | "han_viet_prefix"
  | "vi_definition"
  | "en_definition";

export type QueryKind = "hanzi" | "pinyin" | "vietnamese" | "empty";

export interface SearchResultItem {
  entry: DictionaryEntry;
  matchReason: SearchMatchReason;
  score: number;
}

export interface SearchResponse {
  items: SearchResultItem[];
  total: number;
  query: string;
  queryNorm: string;
  queryKind: QueryKind;
  source: "supabase" | "fixture";
}

export interface NotebookItem {
  entryId: string;
  simplified: string;
  traditional: string;
  pinyinToned: string;
  hanViet: string;
  shortDefinitionVi: string;
  hskLevel: number | null;
  note?: string;
  savedAt: string;
  updatedAt: string;
}

export interface NotebookExportV1 {
  schemaVersion: 1;
  exportedAt: string;
  app: "sheng-ci";
  items: NotebookItem[];
}

export type EntryReportCategory =
  | "definition_vi"
  | "han_viet"
  | "pinyin"
  | "verdict"
  | "other";

export interface EntryReportPayload {
  entryId: string;
  category: EntryReportCategory;
  note?: string;
}

export interface AbortSignalLike {
  readonly aborted: boolean;
  readonly reason?: unknown;
  addEventListener?(
    type: "abort",
    listener: () => void,
    options?: { once?: boolean },
  ): void;
  removeEventListener?(type: "abort", listener: () => void): void;
}

export interface DictionaryRepository {
  mode: "supabase" | "fixture";
  search(
    query: string,
    opts?: { limit?: number; signal?: AbortSignalLike },
  ): Promise<SearchResponse>;
  getEntry(
    id: string,
    opts?: { signal?: AbortSignalLike },
  ): Promise<DictionaryEntry | null>;
  getEntriesByIds(
    ids: string[],
    opts?: { signal?: AbortSignalLike },
  ): Promise<DictionaryEntry[]>;
  getCharacter(
    char: string,
    opts?: { signal?: AbortSignalLike },
  ): Promise<CharacterRecord | null>;
  submitReport(
    payload: EntryReportPayload,
    opts?: { signal?: AbortSignalLike },
  ): Promise<{ ok: boolean; id?: string }>;
}
