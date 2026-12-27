import { DICTIONARY_FIXTURES } from "./fixtures";
import { normalizePinyinQuery } from "./pinyin";
import { classifyQuery, isQueryEligible, normalizeQuery } from "./query";
import type {
  DictionaryEntry,
  SearchMatchReason,
  SearchResponse,
  SearchResultItem,
} from "./types";
import { containsHanzi, normalizeNFC } from "./unicode";
import { foldVietnamese } from "./vietnamese";

const DEFAULT_LIMIT = 30;

function matchReasonBaseScore(reason: SearchMatchReason): number {
  switch (reason) {
    case "hanzi_exact":
      return 1000;
    case "pinyin_exact":
      return 900;
    case "han_viet_exact":
      return 880;
    case "hanzi_prefix":
      return 820;
    case "pinyin_prefix":
      return 740;
    case "han_viet_prefix":
      return 710;
    case "hanzi_contains":
      return 640;
    case "vi_definition":
      return 560;
    case "en_definition":
      return 500;
  }
}

function hskAndFrequencyBoost(entry: DictionaryEntry): number {
  const hskBoost =
    entry.hskLevel !== null ? Math.max(0, (10 - entry.hskLevel) * 6) : 0;
  const freqBoost =
    entry.frequencyRank !== null && entry.frequencyRank !== undefined
      ? Math.max(0, 40 - Math.log10(entry.frequencyRank + 1) * 10)
      : 0;
  const verifiedBoost = entry.isVerified ? 5 : 0;
  return hskBoost + freqBoost + verifiedBoost;
}

function matchEntry(
  entry: DictionaryEntry,
  queryNorm: string,
  hasHanziQuery: boolean,
): { matchReason: SearchMatchReason; score: number } | null {
  let bestReason: SearchMatchReason = "en_definition";
  let bestScore = -1;

  const consider = (reason: SearchMatchReason, bonus = 0): void => {
    const candidateScore = matchReasonBaseScore(reason) + bonus;
    if (candidateScore > bestScore) {
      bestReason = reason;
      bestScore = candidateScore;
    }
  };

  if (hasHanziQuery) {
    const forms = new Set<string>([
      normalizeNFC(entry.simplified),
      normalizeNFC(entry.traditional),
      ...(entry.traditionalVariants?.map(normalizeNFC) ?? []),
    ]);

    for (const form of forms) {
      if (form === queryNorm) {
        consider("hanzi_exact", 20);
      } else if (form.startsWith(queryNorm)) {
        consider("hanzi_prefix");
      } else if (form.includes(queryNorm)) {
        consider("hanzi_contains");
      }
    }
  } else {
    const pq = normalizePinyinQuery(queryNorm);
    const entryPinyinToned = normalizeNFC(entry.pinyinToned).toLowerCase();
    const entryPinyinSpaced = entry.pinyinToneless.toLowerCase();
    const entryPinyinCompact = entryPinyinSpaced.replace(/[\s'-]/g, "");
    const entryNumberedCompact = entry.pinyinNumbered
      .toLowerCase()
      .replace(/[\s'-]/g, "");

    if (pq.compact.length > 0) {
      const exactToned = entryPinyinToned === pq.toned;
      const exactToneless =
        entryPinyinCompact === pq.compact ||
        entryPinyinSpaced === pq.toneless ||
        entryNumberedCompact === queryNorm.toLowerCase().replace(/[\s'-]/g, "");

      if (exactToned) {
        consider("pinyin_exact", 25);
      } else if (exactToneless) {
        consider("pinyin_exact");
      } else if (
        entryPinyinCompact.startsWith(pq.compact) ||
        entryPinyinSpaced.startsWith(pq.toneless)
      ) {
        consider("pinyin_prefix");
      }
    }

    const foldedQuery = foldVietnamese(queryNorm);
    if (foldedQuery.length > 0) {
      const entryHvExact = entry.hanVietFolded === foldedQuery;
      const entryHvPrefix =
        entry.hanVietFolded.startsWith(foldedQuery) ||
        entry.hanVietFolded
          .split(/\s+/)
          .some((part) => part.startsWith(foldedQuery));

      if (entryHvExact) {
        consider("han_viet_exact");
      } else if (entryHvPrefix) {
        consider("han_viet_prefix");
      }

      const viDefs = entry.senses.map((s) => foldVietnamese(s.definitionVi));
      if (viDefs.some((d) => d === foldedQuery)) {
        consider("vi_definition", 40);
      } else if (viDefs.some((d) => d.includes(foldedQuery))) {
        consider("vi_definition");
      }

      const enQuery = queryNorm.toLowerCase();
      const enDefs = entry.senses
        .map((s) => s.definitionEn?.toLowerCase() ?? "")
        .filter((d) => d.length > 0);
      if (enDefs.some((d) => d === enQuery)) {
        consider("en_definition", 35);
      } else if (enDefs.some((d) => d.includes(enQuery))) {
        consider("en_definition");
      }
    }
  }

  if (bestScore < 0) return null;

  return {
    matchReason: bestReason,
    score:
      Math.round((bestScore + hskAndFrequencyBoost(entry)) * 100) / 100,
  };
}

export function searchFixtures(
  query: string,
  entries: DictionaryEntry[] = DICTIONARY_FIXTURES,
  limit = DEFAULT_LIMIT,
): SearchResponse {
  const queryNorm = normalizeQuery(query);
  if (!isQueryEligible(queryNorm)) {
    return {
      items: [],
      total: 0,
      query,
      queryNorm,
      queryKind: "empty",
      source: "fixture",
    };
  }
  const queryKind = classifyQuery(queryNorm);

  const hasHanziQuery = containsHanzi(queryNorm);
  const results: SearchResultItem[] = [];

  for (const entry of entries) {
    const matched = matchEntry(entry, queryNorm, hasHanziQuery);
    if (!matched) continue;
    results.push({
      entry,
      matchReason: matched.matchReason,
      score: matched.score,
    });
  }

  results.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const hskA = a.entry.hskLevel ?? 99;
    const hskB = b.entry.hskLevel ?? 99;
    if (hskA !== hskB) return hskA - hskB;
    const freqA = a.entry.frequencyRank ?? Number.MAX_SAFE_INTEGER;
    const freqB = b.entry.frequencyRank ?? Number.MAX_SAFE_INTEGER;
    return freqA - freqB;
  });

  const safeLimit = Math.max(0, limit);
  return {
    items: results.slice(0, safeLimit),
    total: results.length,
    query,
    queryNorm,
    queryKind,
    source: "fixture",
  };
}
