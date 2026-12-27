import { describe, expect, it } from "vitest";
import {
  exportNotebookToCsv,
  exportNotebookToJson,
  importNotebookFromCsv,
  importNotebookFromJson,
  mergeNotebookItems,
} from "../notebook";
import type { NotebookItem } from "../types";

const SAMPLE_ITEMS: NotebookItem[] = [
  {
    entryId: "学生|學生|xue2 sheng5",
    simplified: "学生",
    traditional: "學生",
    pinyinToned: "xuéshēng",
    hanViet: "HỌC SINH",
    shortDefinitionVi: "học sinh; sinh viên",
    hskLevel: 1,
    note: 'Nhớ ví dụ: "我是越南学生", rất dễ!',
    savedAt: "2026-08-28T01:00:00.000Z",
    updatedAt: "2026-08-28T02:00:00.000Z",
  },
  {
    entryId: "𠮷|𠮷|ji2",
    simplified: "𠮷",
    traditional: "𠮷",
    pinyinToned: "jí",
    hanViet: "CÁT",
    shortDefinitionVi: "tốt lành, may mắn (biến thể của 吉)",
    hskLevel: null,
    note: "Dòng 1\nDòng 2 với \"ngoặc kép\"",
    savedAt: "2026-08-28T01:30:00.000Z",
    updatedAt: "2026-08-28T01:30:00.000Z",
  },
];

describe("notebook export/import/merge", () => {
  it("round-trips JSON cleanly including Vietnamese, Hanzi, and 𠮷", () => {
    const json = exportNotebookToJson(SAMPLE_ITEMS, "2026-08-28T03:00:00.000Z");
    const parsed = importNotebookFromJson(json);
    expect(parsed.errors).toEqual([]);
    expect(parsed.items).toEqual(SAMPLE_ITEMS);
  });

  it("rejects invalid JSON and unsupported schemaVersion", () => {
    expect(importNotebookFromJson("not-json").errors.length).toBeGreaterThan(0);
    expect(
      importNotebookFromJson(
        JSON.stringify({ schemaVersion: 99, app: "sheng-ci", items: [] }),
      ).errors.length,
    ).toBeGreaterThan(0);
  });

  it("round-trips CSV with UTF-8 BOM, commas, quotes, newlines, and 𠮷", () => {
    const csv = exportNotebookToCsv(SAMPLE_ITEMS);
    expect(csv.startsWith("\uFEFF")).toBe(true);

    const parsed = importNotebookFromCsv(csv);
    expect(parsed.errors).toEqual([]);
    expect(parsed.items).toEqual(SAMPLE_ITEMS);
  });

  it("merges idempotently by entryId using last-write-wins on updatedAt", () => {
    const newer: NotebookItem = {
      ...SAMPLE_ITEMS[0]!,
      note: "Ghi chú mới hơn",
      updatedAt: "2026-08-28T05:00:00.000Z",
    };
    const older: NotebookItem = {
      ...SAMPLE_ITEMS[1]!,
      note: "Ghi chú cũ hơn",
      updatedAt: "2026-08-28T01:00:00.000Z",
    };
    const added: NotebookItem = {
      entryId: "大家|大家|da4 jia1",
      simplified: "大家",
      traditional: "大家",
      pinyinToned: "dàjiā",
      hanViet: "ĐẠI GIA",
      shortDefinitionVi: "mọi người",
      hskLevel: 2,
      savedAt: "2026-08-28T04:00:00.000Z",
      updatedAt: "2026-08-28T04:00:00.000Z",
    };

    const res = mergeNotebookItems(SAMPLE_ITEMS, [newer, older, added]);
    expect(res.addedCount).toBe(1);
    expect(res.updatedCount).toBe(1);
    expect(res.skippedCount).toBe(1);

    const mergedXue = res.merged.find(
      (i) => i.entryId === SAMPLE_ITEMS[0]!.entryId,
    );
    expect(mergedXue?.note).toBe("Ghi chú mới hơn");

    const mergedJi = res.merged.find(
      (i) => i.entryId === SAMPLE_ITEMS[1]!.entryId,
    );
    expect(mergedJi?.note).toBe(SAMPLE_ITEMS[1]!.note);

    // Second merge with same incoming is a no-op
    const res2 = mergeNotebookItems(res.merged, [newer, older, added]);
    expect(res2.addedCount).toBe(0);
    expect(res2.updatedCount).toBe(0);
    expect(res2.skippedCount).toBe(3);
  });

  it("rejects CSV missing any required header column (e.g. simplified)", () => {
    const csv = [
      "entryId,traditional,pinyinToned,hanViet,shortDefinitionVi,hskLevel,note,savedAt,updatedAt",
      "学生|學生|xue2 sheng5,學生,xuéshēng,HỌC SINH,học sinh,1,,2026-08-28T01:00:00.000Z,2026-08-28T02:00:00.000Z",
    ].join("\n");
    const parsed = importNotebookFromCsv(csv);
    expect(parsed.items).toEqual([]);
    expect(parsed.errors.some((e) => e.includes("simplified"))).toBe(true);
  });

  it("prefixes CSV cells vulnerable to formula injection with a single quote", () => {
    const dangerous: NotebookItem[] = [
      {
        ...SAMPLE_ITEMS[0]!,
        note: "=SUM(A1)",
        shortDefinitionVi: "+1+1",
        hanViet: "-cmd",
        pinyinToned: "@evil",
      },
      {
        ...SAMPLE_ITEMS[1]!,
        note: "\tleading-tab",
        shortDefinitionVi: "\rleading-cr",
      },
    ];
    const csv = exportNotebookToCsv(dangerous);
    expect(csv).toContain("'=SUM(A1)");
    expect(csv).toContain("'+1+1");
    expect(csv).toContain("'-cmd");
    expect(csv).toContain("'@evil");
    expect(csv).toContain("'\tleading-tab");
    expect(csv).toContain("\"\'\rleading-cr\"");
  });

  it("rejects CSV rows with invalid hskLevel or invalid timestamps", () => {
    const csv = [
      "entryId,simplified,traditional,pinyinToned,hanViet,shortDefinitionVi,hskLevel,note,savedAt,updatedAt",
      "ok|ok|ok,好,好,hǎo,HẢO,tốt,1,,2026-08-28T01:00:00.000Z,2026-08-28T02:00:00.000Z",
      "bad-hsk-zero|a|a,a,a,a,a,a,0,,2026-08-28T01:00:00.000Z,2026-08-28T02:00:00.000Z",
      "bad-hsk-high|a|a,a,a,a,a,a,10,,2026-08-28T01:00:00.000Z,2026-08-28T02:00:00.000Z",
      "bad-hsk-float|a|a,a,a,a,a,a,1.5,,2026-08-28T01:00:00.000Z,2026-08-28T02:00:00.000Z",
      "bad-ts|a|a,a,a,a,a,a,2,,not-a-date,2026-08-28T02:00:00.000Z",
    ].join("\n");
    const parsed = importNotebookFromCsv(csv);
    expect(parsed.items).toHaveLength(1);
    expect(parsed.items[0]?.entryId).toBe("ok|ok|ok");
    expect(parsed.errors).toHaveLength(4);
  });
});
