// Pure live-recognition session controller: turns a stream of per-window
// scans into commit/hold events. No DOM or network, so unit tests cover
// the whole policy. Rule summary:
// - A gated (wouldAccept) top-1 builds a consecutive-window candidate run.
// - At `stabilityWindows` repeats the word commits — once per segment.
// - A different gated top-1 opens a new segment (repeats across segments OK).
// - Below-gate scans are held visibly and never change state: transition
//   flaps can neither commit nor re-arm, so holding one gesture long
//   commits exactly once and same-word repeats need an explicit reset.

export interface LiveScan {
  /** Recognized gloss (already user-facing word). */
  word: string;
  confidence: number;
  /** Experimental gate reused from prediction diagnostics. */
  wouldAccept: boolean;
}

export interface LiveConfig {
  /** Consecutive gated repeats needed to commit. */
  stabilityWindows: number;
}

export const DEFAULT_LIVE_CONFIG: LiveConfig = { stabilityWindows: 2 };

export interface LiveState {
  candidate: string | null;
  candidateCount: number;
  committedInSegment: boolean;
}

export function initialLiveState(): LiveState {
  return { candidate: null, candidateCount: 0, committedInSegment: false };
}

export type LiveEvent =
  | { type: "listening"; scan: LiveScan }
  | { type: "held"; scan: LiveScan }
  | { type: "committed"; scan: LiveScan };

export interface LiveStep {
  state: LiveState;
  event: LiveEvent;
}

export function resetLiveState(): LiveState {
  return initialLiveState();
}

export function stepLiveSession(
  state: LiveState,
  scan: LiveScan,
  config: LiveConfig = DEFAULT_LIVE_CONFIG,
): LiveStep {
  if (!scan.wouldAccept) {
    return { state, event: { type: "held", scan } };
  }
  if (scan.word !== state.candidate) {
    const next: LiveState = {
      candidate: scan.word,
      candidateCount: 1,
      committedInSegment: false,
    };
    if (config.stabilityWindows <= 1) {
      return {
        state: { ...next, committedInSegment: true },
        event: { type: "committed", scan },
      };
    }
    return { state: next, event: { type: "listening", scan } };
  }
  const count = state.candidateCount + 1;
  if (count >= config.stabilityWindows && !state.committedInSegment) {
    return {
      state: { candidate: state.candidate, candidateCount: count, committedInSegment: true },
      event: { type: "committed", scan },
    };
  }
  return {
    state: { candidate: state.candidate, candidateCount: count, committedInSegment: state.committedInSegment },
    event: { type: "listening", scan },
  };
}
