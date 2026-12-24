import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildEntries } from "../build-corpus.js";
import { parseCedict, parseCedictLine } from "../parse-cedict.js";
import { parseUnihan } from "../parse-unihan.js";
import {
  buildEntryId,
  cleanTraditionalVariants,
  computeDefinitionsFolded,
  numberedToTonedPinyin,
  stripPinyinTones,
  type CuratedOverrideInput,
} from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

describe("numberedToTonedPinyin & CC-CEDICT parser", () => {
  it("converts u: and v to ü with accurate tone marks", () => {
    expect(numberedToTonedPinyin("lu:3 you2")).toBe("lǚ yóu");
    expect(numberedToTonedPinyin("nv3")).toBe("nǚ");
    expect(numberedToTonedPinyin("lv4")).toBe("lǜ");
    expect(numberedToTonedPinyin("xue2 sheng5")).toBe("xué sheng");
    expect(numberedToTonedPinyin("liu2 shui3")).toBe("liú shuǐ");
    expect(numberedToTonedPinyin("guang3 zhou1")).toBe("guǎng zhōu");
    expect(stripPinyinTones("lǚ yóu")).toBe("lu you");
  });

  it("ignores comments and blank lines and parses u:/v syllables with canonical schema", () => {
    const sample = [
      "# CC-CEDICT header comment",
      "",
      "旅遊 旅游 [lu:3 you2] /trip/journey/tourism/",
      "女 女 [nv3] /female/woman/",
    ].join("\n");

    const entries = parseCedict(sample, { updatedAt: "2026-12-23T00:00:00Z" });
    expect(entries).toHaveLength(2);

    const lvyou = entries.find((e) => e.simplified === "旅游");
    expect(lvyou?.pinyinNumbered).toBe("lü3 you2");
    expect(lvyou?.pinyinToned).toBe("lǚ yóu");
    expect(lvyou?.pinyinToneless).toBe("lu you");
    expect(lvyou?.pinyinCompact).toBe("luyou");
    expect(lvyou?.isVerified).toBe(false);
    expect(lvyou?.verdict).toBeNull();
    expect(lvyou?.provenance).toEqual({
      source: "cedict",
      license: "CC BY-SA 4.0 (MDBG CC-CEDICT)",
      machineGenerated: true,
    });
    expect(lvyou?.senses).toEqual([
      {
        order: 1,
        definitionVi: "",
        definitionEn: "trip; journey; tourism",
      },
    ]);
    expect(lvyou?.definitionsEnFolded).toBe("trip; journey; tourism");

    const nv = entries.find((e) => e.simplified === "女");
    expect(nv?.pinyinToned).toBe("nǚ");
  });

  it("preserves homographs via distinct natural keys (行 xíng vs 行 háng, 长 cháng vs 长 zhǎng)", () => {
    const sample = [
      "行 行 [xing2] /to walk/OK/",
      "行 行 [hang2] /row/line/profession/",
      "長 长 [chang2] /long/",
      "長 长 [zhang3] /to grow/chief/",
    ].join("\n");

    const entries = parseCedict(sample, { updatedAt: "2026-12-23T00:00:00Z" });
    expect(entries).toHaveLength(4);

    const ids = new Set(entries.map((e) => e.id));
    expect(ids).toContain(buildEntryId("行", "行", "xing2"));
    expect(ids).toContain(buildEntryId("行", "行", "hang2"));
    expect(ids).toContain(buildEntryId("长", "長", "chang2"));
    expect(ids).toContain(buildEntryId("长", "長", "zhang3"));
  });

  it("keeps distinct traditional forms separate by full natural id (裏/里, 乾/干, 幹/干)", () => {
    const sample = [
      "裏 里 [li3] /inside/lining/",
      "里 里 [li3] /li (unit of distance)/hometown/",
      "乾 干 [gan1] /dry/",
      "干 干 [gan1] /to concern/shield/",
      "幹 干 [gan4] /to do/trunk/",
      "干 干 [gan4] /variant of 幹/",
    ].join("\n");

    const entries = parseCedict(sample, { updatedAt: "2026-12-23T00:00:00Z" });
    expect(entries).toHaveLength(6);

    const ids = new Set(entries.map((e) => e.id));
    expect(ids.has("里|裏|li3")).toBe(true);
    expect(ids.has("里|里|li3")).toBe(true);
    expect(ids.has("干|乾|gan1")).toBe(true);
    expect(ids.has("干|干|gan1")).toBe(true);
    expect(ids.has("干|幹|gan4")).toBe(true);
    expect(ids.has("干|干|gan4")).toBe(true);

    // Ensure duplicate lines with the exact same full natural id still merge glosses
    const dupSample = [
      "裏 里 [li3] /inside/",
      "裏 里 [li3] /lining/",
    ].join("\n");
    const merged = parseCedict(dupSample, { updatedAt: "2026-12-23T00:00:00Z" });
    expect(merged).toHaveLength(1);
    expect(merged[0]?.senses[0]?.definitionEn).toBe("inside; lining");
  });

  it("filters traditionalVariants to alternate traditional forms only", () => {
    expect(cleanTraditionalVariants(["里", "裏", "裏"], "里", "里")).toEqual(["裏"]);
    expect(cleanTraditionalVariants(["乾", "干", "乾"], "乾", "干")).toEqual(["干"]);
  });

  it("returns null for malformed lines", () => {
    expect(parseCedictLine("# comment")).toBeNull();
    expect(parseCedictLine("not a cedict line")).toBeNull();
    expect(parseCedictLine("好 好 [hao3] //")).toBeNull();
  });
});

describe("parseUnihan", () => {
  it("parses kVietnamese, kRSUnicode, kTotalStrokes, kMandarin including supplementary-plane U+20BB7 (𠮷)", () => {
    const sample = [
      "# Unihan subset",
      "U+20BB7\tkMandarin\tjí",
      "U+20BB7\tkRSUnicode\t30.3",
      "U+20BB7\tkTotalStrokes\t6",
      "U+20BB7\tkVietnamese\tcát",
      "U+5B66\tkMandarin\txué",
      "U+5B66\tkRSUnicode\t39.5",
      "U+5B66\tkTotalStrokes\t8 9",
      "U+5B66\tkVietnamese\thọc",
      "U+8BED\tkRSUnicode\t149'.7",
    ].join("\n");

    const map = parseUnihan(sample);
    const ji = map.get("𠮷");
    expect(ji).toBeDefined();
    expect(ji?.codePointHex).toBe("U+20BB7");
    expect(Array.from(ji?.char ?? "")).toHaveLength(1);
    expect((ji?.char ?? "").length).toBe(2); // UTF-16 surrogate pair
    expect(ji?.radicalNumber).toBe(30);
    expect(ji?.radical).toBe("口");
    expect(ji?.strokeCount).toBe(6);
    expect(ji?.hanVietReadings).toEqual(["cát"]);
    expect(ji?.pinyinReadings).toEqual(["jí"]);

    const xue = map.get("学");
    expect(xue?.strokeCount).toBe(8);
    expect(xue?.hanVietReadings).toEqual(["học"]);

    const yu = map.get("语");
    expect(yu?.radicalNumber).toBe(149);
  });
});

describe("buildEntries E3 verdict invariant & curated overrides", () => {
  it("computes folded definitions from definitionVi/definitionEn and example translations", () => {
    const senses = [
      {
        order: 1,
        definitionVi: "học sinh; sinh viên",
        definitionEn: "student",
        example: {
          hanzi: "我是学生。",
          pinyin: "Wǒ shì xuéshēng.",
          translationVi: "Tôi đi học.",
          translationEn: "I attend school.",
        },
      },
    ];
    expect(computeDefinitionsFolded(senses, "vi")).toBe("hoc sinh; sinh vien ; toi di hoc.");
    expect(computeDefinitionsFolded(senses, "en")).toBe("student ; i attend school.");
  });

  it("strips verdict from any unverified entry while keeping verified verdicts", () => {
    const cedict = parseCedict("學 学 [xue2] /to learn/", { updatedAt: "2026-12-23T00:00:00Z" });
    // Deliberately inject an illegal verdict on an unverified row
    const tampered = cedict.map((entry) => ({
      ...entry,
      isVerified: false,
      verdict: {
        type: "cognate" as const,
        hanViet: "học",
        summaryVi: "SHOULD BE STRIPPED",
        summaryEn: "Unverified rows must never carry verdicts.",
      },
    }));

    const unverifiedOverride: CuratedOverrideInput = {
      simplified: "测试",
      traditional: "測試",
      pinyinToned: "cè shì",
      pinyinNumbered: "ce4 shi4",
      hanViet: "trắc thí",
      isVerified: false,
      provenance: {
        source: "curated",
        license: "test",
        machineGenerated: false,
      },
      verdict: {
        type: "cognate",
        hanViet: "trắc thí",
        summaryVi: "MUST BE NULL",
        summaryEn: "Override is unverified.",
      },
      senses: [{ order: 1, definitionVi: "kiểm tra", definitionEn: "test" }],
    };

    const verifiedOverride: CuratedOverrideInput = {
      simplified: "大家",
      traditional: "大家",
      pinyinToned: "dà jiā",
      pinyinNumbered: "da4 jia1",
      hanViet: "đại gia",
      isVerified: true,
      provenance: {
        source: "curated",
        license: "test",
        machineGenerated: false,
        reviewedBy: "test",
        reviewedAt: "2026-12-23",
      },
      verdict: {
        type: "false_friend",
        hanViet: "đại gia",
        summaryVi: "False friend: means everyone.",
        summaryEn: "Means everyone.",
      },
      senses: [{ order: 1, definitionVi: "mọi người", definitionEn: "everyone" }],
    };

    const result = buildEntries({
      cedictEntries: tampered,
      overrides: [unverifiedOverride, verifiedOverride],
      updatedAt: "2026-12-23T00:00:00Z",
    });

    const xue = result.find((e) => e.simplified === "学");
    expect(xue?.isVerified).toBe(false);
    expect(xue?.verdict).toBeNull();

    const ceshi = result.find((e) => e.simplified === "测试");
    expect(ceshi?.isVerified).toBe(false);
    expect(ceshi?.verdict).toBeNull();

    const dajia = result.find((e) => e.simplified === "大家");
    expect(dajia?.isVerified).toBe(true);
    expect(dajia?.verdict?.type).toBe("false_friend");
  });

  it("keeps distinct traditional forms separate through buildEntries merging", () => {
    const cedict = parseCedict(
      ["裏 里 [li3] /inside/", "里 里 [li3] /distance unit/"].join("\n"),
      { updatedAt: "2026-12-23T00:00:00Z" },
    );
    const cvdict = parseCedict(
      ["裏 里 [li3] /bên trong/", "里 里 [li3] /dặm/"].join("\n"),
      { source: "cvdict", glossLang: "vi", updatedAt: "2026-12-23T00:00:00Z" },
    );

    const built = buildEntries({
      cedictEntries: cedict,
      cvdictEntries: cvdict,
      updatedAt: "2026-12-23T00:00:00Z",
    });

    expect(built).toHaveLength(2);
    const inside = built.find((e) => e.id === "里|裏|li3");
    const unit = built.find((e) => e.id === "里|里|li3");
    expect(inside?.senses[0]?.definitionVi).toBe("bên trong");
    expect(inside?.senses[0]?.definitionEn).toBe("inside");
    expect(unit?.senses[0]?.definitionVi).toBe("dặm");
    expect(unit?.senses[0]?.definitionEn).toBe("distance unit");
  });

  it("loads all 20 curated starter overrides with canonical schema, straight quotes, and valid E3 state", () => {
    const raw = fs.readFileSync(path.join(__dirname, "..", "curated-overrides.json"), "utf8");
    expect(raw).not.toMatch(/[“”‘’]/);

    const overrides = JSON.parse(raw) as CuratedOverrideInput[];
    expect(overrides).toHaveLength(20);

    const built = buildEntries({ overrides, updatedAt: "2026-12-23T00:00:00Z" });
    expect(built).toHaveLength(20);
    expect(new Set(built.map((e) => e.id)).size).toBe(20);

    const validVerdictTypes = new Set(["cognate", "false_friend", "morpheme", "no_route"]);

    for (const entry of built) {
      expect(entry.isVerified).toBe(true);
      expect(entry.verdict).not.toBeNull();
      expect(validVerdictTypes.has(entry.verdict?.type ?? "")).toBe(true);
      expect(entry.verdict?.hanViet).toBe(entry.hanViet);
      expect(entry.provenance.source).toBe("curated");
      expect(typeof entry.provenance.license).toBe("string");
      expect(entry.provenance.machineGenerated).toBe(false);
      expect(entry.senses.length).toBeGreaterThan(0);
      expect(entry.senses[0]?.order).toBe(1);
      expect(typeof entry.senses[0]?.definitionVi).toBe("string");
      expect(entry.id).toBe(entry.id.normalize("NFC"));
      expect(entry.traditionalVariants).not.toContain(entry.traditional);
    }

    // Verify factual tone sandhi for 一起 (4th tone yì qǐ)
    const yiqi = built.find((e) => e.id === "一起|一起|yi1 qi3");
    expect(yiqi?.verdict?.summaryVi).toContain("yì qǐ");
    expect(yiqi?.verdict?.summaryEn).toContain("yì qǐ");

    // Verify homograph pairs and ü-class entries are present
    const ids = new Set(built.map((e) => e.id));
    expect(ids.has("行|行|xing2")).toBe(true);
    expect(ids.has("行|行|hang2")).toBe(true);
    expect(ids.has("长|長|chang2")).toBe(true);
    expect(ids.has("长|長|zhang3")).toBe(true);
    expect(ids.has("干|乾|gan1")).toBe(true);
    expect(ids.has("干|幹|gan4")).toBe(true);
    expect(ids.has("女|女|nü3")).toBe(true);
    expect(ids.has("旅游|旅遊|lü3 you2")).toBe(true);
    expect(ids.has("绿|綠|lü4")).toBe(true);
  });
});
