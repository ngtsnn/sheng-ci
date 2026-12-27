import { describe, expect, it } from "vitest";
import { DICTIONARY_FIXTURES } from "../fixtures";
import type { HanVietVerdict } from "../types";
import { getVisibleVerdict } from "../verdict";

describe("getVisibleVerdict (E3 invariant)", () => {
  const sampleVerdict: HanVietVerdict = {
    type: "cognate",
    hanViet: "THANH ĐÌNH",
    summaryVi: "Test verdict that MUST stay hidden when unverified.",
    summaryEn: "Test verdict that MUST stay hidden when unverified.",
  };

  it("returns null whenever isVerified is false, even if verdict is non-null", () => {
    expect(
      getVisibleVerdict({ isVerified: false, verdict: sampleVerdict }),
    ).toBeNull();
    expect(getVisibleVerdict({ isVerified: false, verdict: null })).toBeNull();
  });

  it("returns verdict for verified entries and null when verified entry has no verdict", () => {
    expect(getVisibleVerdict({ isVerified: true, verdict: sampleVerdict })).toBe(
      sampleVerdict,
    );
    expect(getVisibleVerdict({ isVerified: true, verdict: null })).toBeNull();
  });

  it("suppresses verdict on unverified 蜻蜓 fixture", () => {
    const qingting = DICTIONARY_FIXTURES.find((e) => e.simplified === "蜻蜓");
    expect(qingting).toBeDefined();
    expect(qingting?.isVerified).toBe(false);
    expect(
      getVisibleVerdict({
        isVerified: qingting!.isVerified,
        verdict: sampleVerdict,
      }),
    ).toBeNull();
  });
});
