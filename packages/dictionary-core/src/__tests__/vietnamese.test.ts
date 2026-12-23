import { describe, expect, it } from "vitest";
import { foldVietnamese } from "../vietnamese";

describe("vietnamese folding", () => {
  it("folds tones, stacked diacritics, and đ/Đ", () => {
    expect(foldVietnamese("học sinh")).toBe("hoc sinh");
    expect(foldVietnamese("HỌC SINH")).toBe("hoc sinh");
    expect(foldVietnamese("đại gia")).toBe("dai gia");
    expect(foldVietnamese("ĐẠI GIA")).toBe("dai gia");
    expect(foldVietnamese("tiếng Việt")).toBe("tieng viet");
    expect(foldVietnamese("ế ộ ữ ử ự ằ ắ")).toBe("e o u u u a a");
  });

  it("normalizes whitespace and NFC/NFD input", () => {
    const nfd = "ho\u0323c   sinh";
    expect(foldVietnamese(nfd)).toBe("hoc sinh");
    expect(foldVietnamese("   đại   gia   ")).toBe("dai gia");
  });
});
