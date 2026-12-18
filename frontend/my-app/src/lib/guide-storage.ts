// Studio onboarding-guide persistence. The stored value is the literal
// string "seen"; anything else (including missing storage) means show.

export const GUIDE_STORAGE_KEY = "rangkai-studio-guide-seen";
const SEEN_VALUE = "seen";

export function parseGuideSeen(value: string | null): boolean {
  return value === SEEN_VALUE;
}

interface WindowWithStorage {
  localStorage?: Storage;
}

function getWindow(): (WindowWithStorage & typeof globalThis) | null {
  if (typeof window === "undefined") return null;
  return window as WindowWithStorage & typeof globalThis;
}

export function hasSeenGuide(): boolean {
  const w = getWindow();
  if (w === null || w.localStorage === undefined) return false;
  try {
    return parseGuideSeen(w.localStorage.getItem(GUIDE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function markGuideSeen(): void {
  const w = getWindow();
  if (w !== null && w.localStorage !== undefined) {
    try {
      w.localStorage.setItem(GUIDE_STORAGE_KEY, SEEN_VALUE);
    } catch {
      // Private mode etc. — the guide just shows again next visit.
    }
  }
  listeners.forEach((listener) => {
    listener();
  });
}

// Module-level listeners so same-tab writes notify subscribers (mirrors
// the language provider; the "storage" event only fires in other tabs).
const listeners = new Set<() => void>();

export function subscribeGuideSeen(listener: () => void): () => void {
  listeners.add(listener);
  const w = getWindow();
  const onStorage = (): void => {
    listener();
  };
  if (w !== null) {
    w.addEventListener?.("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (w !== null) {
      w.removeEventListener?.("storage", onStorage);
    }
  };
}

export function getGuideSeenSnapshot(): boolean {
  return hasSeenGuide();
}

export function getGuideSeenServerSnapshot(): boolean {
  return false;
}
