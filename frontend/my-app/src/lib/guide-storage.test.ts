import { describe, expect, it } from "vitest";
import { GUIDE_STORAGE_KEY, hasSeenGuide, parseGuideSeen } from "./guide-storage";

describe("parseGuideSeen", () => {
  it("treats only the seen marker as seen", () => {
    expect(parseGuideSeen("seen")).toBe(true);
    expect(parseGuideSeen(null)).toBe(false);
    expect(parseGuideSeen("")).toBe(false);
    expect(parseGuideSeen("true")).toBe(false);
  });

  it("uses a namespaced storage key", () => {
    expect(GUIDE_STORAGE_KEY).toBe("rangkai-studio-guide-seen");
  });
});

describe("hasSeenGuide", () => {
  it("shows the guide when no window storage exists", () => {
    // Node test environment has no window: first visit behavior.
    expect(hasSeenGuide()).toBe(false);
  });
});
