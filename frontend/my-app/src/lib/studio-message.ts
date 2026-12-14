// Pure message-composer helpers, shared by the Studio view and unit tests.

export function appendWord(message: string, word: string): string {
  const clean = word.trim();
  if (clean.length === 0) return message;
  return message.trim().length === 0 ? clean : `${message.trimEnd()} ${clean}`;
}
