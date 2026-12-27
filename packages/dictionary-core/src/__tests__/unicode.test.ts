import { describe, expect, it } from "vitest";
import {
  assertStraightQuotes,
  codePointLength,
  containsHanzi,
  extractHanziChars,
  hasCurlyQuotes,
  normalizeNFC,
  splitCodePoints,
} from "../unicode";

describe("unicode helpers", () => {
  it("handles supplementary-plane character 𠮷 (U+20BB7) by code point, not UTF-16 unit", () => {
    const ch = "𠮷";
    expect(ch.length).toBe(2); // UTF-16 surrogate pair
    expect(codePointLength(ch)).toBe(1);
    expect(splitCodePoints(ch)).toEqual(["𠮷"]);
    expect(containsHanzi(ch)).toBe(true);
    expect(extractHanziChars("A𠮷B吉𠮷")).toEqual(["𠮷", "吉", "𠮷"]);
    expect(extractHanziChars("A𠮷B吉𠮷", { unique: true })).toEqual([
      "𠮷",
      "吉",
    ]);
  });

  it("normalizes decomposed sequences to NFC", () => {
    const decomposed = "e\u0301";
    expect(normalizeNFC(decomposed)).toBe("é");
    expect(normalizeNFC(decomposed).length).toBe(1);
  });

  it("detects non-Hanzi text properly", () => {
    expect(containsHanzi("hello")).toBe(false);
    expect(containsHanzi("học sinh")).toBe(false);
    expect(containsHanzi("你好")).toBe(true);
    expect(containsHanzi("abc好def")).toBe(true);
    expect(extractHanziChars("Xin chào")).toEqual([]);
  });

  it("detects curly quotes and enforces straight quotes", () => {
    expect(hasCurlyQuotes('Nghĩa là "học sinh"')).toBe(false);
    expect(hasCurlyQuotes("Nghĩa là “học sinh”")).toBe(true);
    expect(hasCurlyQuotes("it’s")).toBe(true);
    expect(hasCurlyQuotes("‘x’")).toBe(true);
    expect(() => assertStraightQuotes('“bad”', "fixture")).toThrow(
      /Curly quote detected/,
    );
    expect(() => assertStraightQuotes('"ok"', "fixture")).not.toThrow();
  });
});
