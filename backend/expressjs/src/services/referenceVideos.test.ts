import { describe, expect, it } from "vitest";
import { referenceVideoFileName } from "./referenceVideos";

describe("referenceVideoFileName", () => {
  it("maps labels 0-31 to signer5 sample16 files", () => {
    expect(referenceVideoFileName(0)).toBe("signer5_label0_sample16.mp4");
    expect(referenceVideoFileName(17)).toBe("signer5_label17_sample16.mp4");
    expect(referenceVideoFileName(31)).toBe("signer5_label31_sample16.mp4");
  });

  it("rejects out-of-range and non-integer labels", () => {
    expect(referenceVideoFileName(-1)).toBeNull();
    expect(referenceVideoFileName(32)).toBeNull();
    expect(referenceVideoFileName(1.5)).toBeNull();
    expect(referenceVideoFileName(Number.NaN)).toBeNull();
  });
});
