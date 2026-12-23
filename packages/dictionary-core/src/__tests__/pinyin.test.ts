import { describe, expect, it } from "vitest";
import {
  normalizePinyinQuery,
  normalizeUmlautInput,
  numberedToToned,
  tonedToToneless,
} from "../pinyin";

describe("pinyin helpers", () => {
  it("converts numbered pinyin with u:/v/ü into toned pinyin", () => {
    expect(numberedToToned("nv3")).toBe("nǚ");
    expect(numberedToToned("nu:3")).toBe("nǚ");
    expect(numberedToToned("nü3")).toBe("nǚ");
    expect(numberedToToned("lv4")).toBe("lǜ");
    expect(numberedToToned("lu:4")).toBe("lǜ");
    expect(numberedToToned("lv3you2")).toBe("lǚyóu");
    expect(numberedToToned("lve4")).toBe("lüè");
  });

  it("applies standard tone placement rules and neutral tones", () => {
    expect(numberedToToned("ni3hao3")).toBe("nǐhǎo");
    expect(numberedToToned("bu4shi4")).toBe("bùshì");
    expect(numberedToToned("yi1qi3")).toBe("yīqǐ");
    expect(numberedToToned("xue2sheng5")).toBe("xuésheng");
    expect(numberedToToned("ma0")).toBe("ma");
    expect(numberedToToned("dou1")).toBe("dōu");
    expect(numberedToToned("jiu3")).toBe("jiǔ");
    expect(numberedToToned("dui4")).toBe("duì");
    expect(numberedToToned("Da4jia1")).toBe("Dàjiā");
  });

  it("preserves already toned syllables and separators", () => {
    expect(numberedToToned("lǚyóu")).toBe("lǚyóu");
    expect(numberedToToned("nǐ hǎo")).toBe("nǐ hǎo");
    expect(numberedToToned("xi1'an1")).toBe("xī'ān");
  });

  it("folds toned pinyin to toneless forms with optional umlaut preservation", () => {
    expect(tonedToToneless("lǚyóu")).toBe("luyou");
    expect(tonedToToneless("lǚyóu", { preserveUmlaut: true })).toBe("lüyou");
    expect(tonedToToneless("nǚ")).toBe("nu");
    expect(tonedToToneless("ǖǘǚǜ")).toBe("uuuu");
    expect(tonedToToneless("Nǐ Hǎo")).toBe("Ni Hao");
  });

  it("scopes v/V -> ü/Ü replacement to [nlNL]v syllables only", () => {
    expect(normalizeUmlautInput("vui")).toBe("vui");
    expect(normalizeUmlautInput("love")).toBe("love");
    expect(normalizeUmlautInput("nv3")).toBe("nü3");
    expect(normalizeUmlautInput("lv4")).toBe("lü4");
    expect(normalizeUmlautInput("nu:3")).toBe("nü3");
    expect(normalizeUmlautInput("NV3")).toBe("NÜ3");
    expect(normalizeUmlautInput("xin nv")).toBe("xin nü");
    expect(tonedToToneless("vui")).toBe("vui");
    expect(tonedToToneless("love")).toBe("love");
    expect(numberedToToned("vui")).toBe("vui");
  });

  it("normalizes diverse pinyin queries into matching compact keys", () => {
    const variants = ["ni3hao3", "nǐ hǎo", "ni hao", "nihao", "NI HAO"];
    for (const q of variants) {
      expect(normalizePinyinQuery(q).compact).toBe("nihao");
    }

    const lvVariants = ["lv", "lu:", "lǚ", "lǜ", "lu", "lv4"];
    for (const q of lvVariants) {
      expect(normalizePinyinQuery(q).compact).toBe("lu");
    }

    expect(normalizePinyinQuery("lv3you2").toned).toBe("lǚyóu");
    expect(normalizePinyinQuery("lv3you2").compact).toBe("luyou");
  });
});
