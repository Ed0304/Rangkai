// Pure message-composer helpers, shared by the Studio view and unit tests.

export interface InsertedRange {
  /** Offset where the inserted span starts. */
  start: number;
  /** Offset where the inserted span ends (exclusive). */
  end: number;
  /** Exact inserted substring, including spacing. */
  text: string;
}

export interface Insertion {
  text: string;
  /** Caret position after the inserted word and its spacing. */
  cursor: number;
  range: InsertedRange;
}

function clampIndex(value: number, length: number): number {
  if (Number.isNaN(value)) return length;
  return Math.min(Math.max(0, Math.floor(value)), length);
}

/**
 * Insert a word at a cursor/selection range with smart spacing: a space is
 * added only where the neighbors lack one, so no double spaces are created.
 * A selected range is replaced. Out-of-range indices fall back to append.
 */
export function insertWordAt(
  message: string,
  word: string,
  start: number,
  end: number,
): Insertion | null {
  const clean = word.trim();
  if (clean.length === 0) return null;
  const from = clampIndex(Math.min(start, end), message.length);
  const to = clampIndex(Math.max(start, end), message.length);
  const before = message.slice(0, from);
  const after = message.slice(to);
  const needsLeading = before.length > 0 && !/\s$/.test(before);
  const needsTrailing = after.length > 0 && !/^\s/.test(after);
  const inserted = `${needsLeading ? " " : ""}${clean}${needsTrailing ? " " : ""}`;
  const text = `${before}${inserted}${after}`;
  return {
    text,
    cursor: before.length + inserted.length,
    range: { start: before.length, end: before.length + inserted.length, text: inserted },
  };
}

export function appendWord(message: string, word: string): string {
  const clean = word.trim();
  if (clean.length === 0) return message;
  return message.trim().length === 0 ? clean : `${message.trimEnd()} ${clean}`;
}

/** Undo is safe only when the inserted span is still present verbatim. */
export function canUndoInsertion(message: string, range: InsertedRange): boolean {
  return message.slice(range.start, range.end) === range.text;
}

/** Remove a previously inserted span; returns null when unsafe. */
export function undoInsertion(message: string, range: InsertedRange): string | null {
  if (!canUndoInsertion(message, range)) return null;
  return message.slice(0, range.start) + message.slice(range.end);
}
