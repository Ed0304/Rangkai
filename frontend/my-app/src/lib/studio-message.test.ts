import { describe, expect, it } from "vitest";
import { appendWord } from "./studio-message";

describe("appendWord", () => {
  it("starts a message from empty", () => {
    expect(appendWord("", "Air")).toBe("Air");
    expect(appendWord("   ", "Air")).toBe("Air");
  });

  it("joins with a single space", () => {
    expect(appendWord("Air", "Makan")).toBe("Air Makan");
    expect(appendWord("Air  ", "  Makan ")).toBe("Air Makan");
  });

  it("ignores blank words so repeats never corrupt the message", () => {
    expect(appendWord("Air", "   ")).toBe("Air");
  });

  it("appends edited words verbatim once trimmed", () => {
    expect(appendWord("", "  Terima kasih ")).toBe("Terima kasih");
  });
});
