import { describe, expect, it } from "vitest";
import {
  DEFAULT_SEARCH_DEBOUNCE_MS,
  classifyQuery,
  isQueryEligible,
  makeEntryNaturalKey,
  normalizeQuery,
} from "../query";

describe("query helpers", () => {
  it("uses 300ms debounce constant", () => {
    expect(DEFAULT_SEARCH_DEBOUNCE_MS).toBe(300);
  });

  it("enforces eligibility: >=1 code point for Hanzi, >=2 for Latin", () => {
    expect(isQueryEligible("")).toBe(false);
    expect(isQueryEligible("   ")).toBe(false);
    expect(isQueryEligible("一")).toBe(true);
    expect(isQueryEligible("学")).toBe(true);
    expect(isQueryEligible("𠮷")).toBe(true);
    expect(isQueryEligible("a")).toBe(false);
    expect(isQueryEligible("n")).toBe(false);
    expect(isQueryEligible("ni")).toBe(true);
    expect(isQueryEligible("ab")).toBe(true);
  });

  it("classifies query kinds across all 4 modes", () => {
    expect(classifyQuery("")).toBe("empty");
    expect(classifyQuery("   ")).toBe("empty");
    expect(classifyQuery("学")).toBe("hanzi");
    expect(classifyQuery("𠮷")).toBe("hanzi");
    expect(classifyQuery("nǐ hǎo")).toBe("pinyin");
    expect(classifyQuery("ni3hao3")).toBe("pinyin");
    expect(classifyQuery("lv4")).toBe("pinyin");
    expect(classifyQuery("xin nv")).toBe("pinyin");
    expect(classifyQuery("vui")).toBe("vietnamese");
    expect(classifyQuery("qing")).toBe("pinyin");
    expect(classifyQuery("shi")).toBe("pinyin");
    expect(classifyQuery("học sinh")).toBe("vietnamese");
    expect(classifyQuery("đại gia")).toBe("vietnamese");
    expect(classifyQuery("hoc sinh")).toBe("vietnamese");
    expect(classifyQuery("dai gia")).toBe("vietnamese");
  });

  it("normalizes whitespace and NFC", () => {
    expect(normalizeQuery("  nǐ   hǎo  ")).toBe("nǐ hǎo");
    expect(normalizeQuery("e\u0301")).toBe("é");
  });

  it("creates distinct natural keys for homographs and traditional variants", () => {
    expect(makeEntryNaturalKey("行", "行", "xing2")).not.toBe(
      makeEntryNaturalKey("行", "行", "hang2"),
    );
    expect(makeEntryNaturalKey("长", "長", "chang2")).not.toBe(
      makeEntryNaturalKey("长", "長", "zhang3"),
    );
    expect(makeEntryNaturalKey("干", "乾", "gan1")).not.toBe(
      makeEntryNaturalKey("干", "幹", "gan4"),
    );
  });

  it("normalizes pinyinNumbered inside makeEntryNaturalKey", () => {
    expect(makeEntryNaturalKey("女", "女", "nv3")).toBe("女|女|nü3");
    expect(makeEntryNaturalKey("女", "女", "nu:3")).toBe("女|女|nü3");
    expect(makeEntryNaturalKey("女", "女", "  NU:3  ")).toBe("女|女|nü3");
    expect(makeEntryNaturalKey("旅游", "旅遊", "  LV3   YOU2 ")).toBe(
      "旅游|旅遊|lü3 you2",
    );
    expect(makeEntryNaturalKey("学生", "學生", "Xue2  Sheng5")).toBe(
      "学生|學生|xue2 sheng5",
    );
  });
});
