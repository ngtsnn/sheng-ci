import { describe, expect, it } from "vitest";
import { CHARACTER_FIXTURES, DICTIONARY_FIXTURES } from "../fixtures";
import { searchFixtures } from "../local-search";
import { hasCurlyQuotes } from "../unicode";

function collectStrings(value: unknown, path: string, hits: string[]): void {
  if (typeof value === "string") {
    if (hasCurlyQuotes(value)) {
      hits.push(`${path}: ${value}`);
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) => collectStrings(item, `${path}[${idx}]`, hits));
    return;
  }
  if (value && typeof value === "object") {
    for (const [key, val] of Object.entries(value)) {
      collectStrings(val, `${path}.${key}`, hits);
    }
  }
}

describe("searchFixtures and fixture integrity", () => {
  it("contains ZERO curly quotes across all dictionary and character fixtures", () => {
    const hits: string[] = [];
    collectStrings(DICTIONARY_FIXTURES, "DICTIONARY_FIXTURES", hits);
    collectStrings(CHARACTER_FIXTURES, "CHARACTER_FIXTURES", hits);
    expect(hits).toEqual([]);
  });

  it("returns empty response for empty and ineligible 1-char Latin queries", () => {
    const empty = searchFixtures("   ");
    expect(empty.queryKind).toBe("empty");
    expect(empty.items).toEqual([]);
    expect(empty.total).toBe(0);

    const oneLatin = searchFixtures("a");
    expect(oneLatin.queryKind).toBe("empty");
    expect(oneLatin.items).toEqual([]);
    expect(oneLatin.total).toBe(0);

    const oneCjk = searchFixtures("一");
    expect(oneCjk.queryKind).toBe("hanzi");
    expect(oneCjk.items[0]?.entry.simplified).toBe("一");
  });

  it("normalizes fixture pinyinNumbered, natural keys, variants, and tone sandhi", () => {
    for (const entry of DICTIONARY_FIXTURES) {
      expect(entry.pinyinNumbered).toBe(entry.pinyinNumbered.toLowerCase());
      expect(entry.pinyinNumbered).not.toMatch(/ {2}|u:|^[nl]v/i);
      expect(entry.id).toBe(
        `${entry.simplified}|${entry.traditional}|${entry.pinyinNumbered}`,
      );
      if (entry.traditionalVariants) {
        expect(entry.traditionalVariants).not.toContain(entry.simplified);
        expect(entry.traditionalVariants).not.toContain(entry.traditional);
      }
      if (!entry.isVerified) {
        expect(entry.verdict).toBeNull();
      }
    }

    const yiqi = DICTIONARY_FIXTURES.find((e) => e.simplified === "一起");
    expect(yiqi?.verdict?.summaryVi).toContain("yì qǐ");
    expect(yiqi?.verdict?.summaryEn).toContain("yì qǐ");
    expect(yiqi?.verdict?.summaryVi).not.toContain("yí qǐ");

    const ai = DICTIONARY_FIXTURES.find((e) => e.simplified === "爱");
    expect(ai?.verdict?.summaryVi).toContain("yêu, yêu thương");
    expect(ai?.verdict?.summaryVi).not.toContain("yêu ái");
  });

  it("returns both homographs for 行 and 长", () => {
    const xingHang = searchFixtures("行");
    expect(xingHang.items.map((i) => i.entry.pinyinNumbered).sort()).toEqual([
      "hang2",
      "xing2",
    ]);

    const changZhang = searchFixtures("长");
    expect(changZhang.items.map((i) => i.entry.pinyinNumbered).sort()).toEqual([
      "chang2",
      "zhang3",
    ]);
  });

  it("supports many-to-many traditional variants for 干 / 乾 / 幹", () => {
    const gan = searchFixtures("干");
    expect(gan.items.map((i) => i.entry.traditional).sort()).toEqual([
      "乾",
      "幹",
    ]);

    const qian = searchFixtures("乾");
    expect(qian.items[0]?.entry.pinyinNumbered).toBe("gan1");

    const ganTrad = searchFixtures("幹");
    expect(ganTrad.items[0]?.entry.pinyinNumbered).toBe("gan4");
  });

  it("supports supplementary-plane character 𠮷 search", () => {
    const res = searchFixtures("𠮷");
    expect(res.queryKind).toBe("hanzi");
    expect(res.items[0]?.entry.simplified).toBe("𠮷");
    expect(CHARACTER_FIXTURES.find((c) => c.char === "𠮷")?.codePointHex).toBe(
      "U+20BB7",
    );
  });

  it("matches pinyin prefix/exact and ranks high-frequency HSK words first", () => {
    const qing = searchFixtures("qing");
    const qingHanzi = qing.items.map((i) => i.entry.simplified);
    expect(qingHanzi).toContain("请");
    expect(qingHanzi).toContain("清楚");
    expect(qingHanzi).toContain("蜻蜓");
    expect(qingHanzi[0]).toBe("请");

    const shi = searchFixtures("shi");
    expect(shi.items[0]?.entry.simplified).toBe("是");

    const lv = searchFixtures("lvyou");
    expect(lv.items[0]?.entry.simplified).toBe("旅游");

    const nv = searchFixtures("nu:");
    expect(nv.items[0]?.entry.simplified).toBe("女");
  });

  it("matches Han-Viet and Vietnamese definitions with or without diacritics", () => {
    const hs = searchFixtures("hoc sinh");
    expect(hs.items[0]?.entry.simplified).toBe("学生");

    const dg = searchFixtures("dai gia");
    expect(dg.items[0]?.entry.simplified).toBe("大家");
    expect(dg.items[0]?.entry.verdict?.type).toBe("false_friend");

    const cc = searchFixtures("chuon chuon");
    expect(cc.items[0]?.entry.simplified).toBe("蜻蜓");
    expect(cc.items[0]?.entry.isVerified).toBe(false);
  });
});
