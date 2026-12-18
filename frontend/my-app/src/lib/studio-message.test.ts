import { describe, expect, it } from "vitest";
import {
  appendWord,
  canUndoInsertion,
  insertWordAt,
  undoInsertion,
} from "./studio-message";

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

describe("insertWordAt", () => {
  it("inserts into an empty composer", () => {
    expect(insertWordAt("", "Air", 0, 0)).toMatchObject({ text: "Air", cursor: 3 });
  });

  it("appends at the end with a single space", () => {
    expect(insertWordAt("Air", "Makan", 3, 3)).toMatchObject({
      text: "Air Makan",
      cursor: 9,
    });
  });

  it("inserts between existing words without double spaces", () => {
    expect(insertWordAt("Air Makan", "Saya", 4, 4)).toMatchObject({
      text: "Air Saya Makan",
      cursor: 9,
    });
  });

  it("inserts at the start without a leading space", () => {
    expect(insertWordAt("Makan", "Air", 0, 0)).toMatchObject({
      text: "Air Makan",
      cursor: 4,
    });
  });

  it("replaces a selected range", () => {
    expect(insertWordAt("Air xyz Makan", "Saya", 4, 7)).toMatchObject({
      text: "Air Saya Makan",
    });
  });

  it("never overwrites surrounding text", () => {
    const result = insertWordAt("saya pergi", "Air", 5, 5);
    expect(result?.text).toBe("saya Air pergi");
  });

  it("ignores blank words", () => {
    expect(insertWordAt("Air", "   ", 3, 3)).toBeNull();
  });

  it("clamps out-of-range indices to the end", () => {
    expect(insertWordAt("Air", "Makan", 99, 99)?.text).toBe("Air Makan");
  });

  it("trims the inserted word", () => {
    expect(insertWordAt("", "  Terima kasih ", 0, 0)?.text).toBe("Terima kasih");
  });
});

describe("undoInsertion", () => {
  it("reverses the most recent insertion exactly", () => {
    const first = insertWordAt("", "Air", 0, 0);
    expect(first).not.toBeNull();
    const second = insertWordAt(first!.text, "Makan", first!.cursor, first!.cursor);
    expect(second?.text).toBe("Air Makan");
    expect(undoInsertion(second!.text, second!.range)).toBe("Air");
  });

  it("reverses a mid-message insertion exactly", () => {
    const insertion = insertWordAt("Air Makan", "Saya", 4, 4);
    expect(undoInsertion(insertion!.text, insertion!.range)).toBe("Air Makan");
  });

  it("refuses when the user edited the inserted span", () => {
    const insertion = insertWordAt("Air", "Makan", 3, 3);
    expect(canUndoInsertion("Air Mkn", insertion!.range)).toBe(false);
    expect(undoInsertion("Air Mkn", insertion!.range)).toBeNull();
  });

  it("refuses when unrelated text shifted the span", () => {
    const insertion = insertWordAt("Air Makan", "Saya", 4, 4);
    // Prepending text moves the span; blind removal would eat user text.
    expect(undoInsertion("Oh Air Saya Makan", insertion!.range)).toBeNull();
  });

  it("still allows undo after edits elsewhere that preserve the span", () => {
    const insertion = insertWordAt("Air", "Makan", 3, 3);
    // Appending after the span keeps it verbatim.
    expect(undoInsertion("Air Makan Saya", insertion!.range)).toBe("Air Saya");
  });
});
