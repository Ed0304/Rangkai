import { describe, expect, it } from "vitest";
import {
  initialLiveState,
  resetLiveState,
  stepLiveSession,
  type LiveScan,
} from "./live-session";

function scan(word: string, wouldAccept = true): LiveScan {
  return { word, confidence: 0.9, wouldAccept };
}

describe("stepLiveSession", () => {
  it("commits after two consecutive gated repeats", () => {
    const state = initialLiveState();
    let step = stepLiveSession(state, scan("Air"));
    expect(step.event.type).toBe("listening");
    step = stepLiveSession(step.state, scan("Air"));
    expect(step.event.type).toBe("committed");
    if (step.event.type === "committed") {
      expect(step.event.scan.word).toBe("Air");
    }
  });

  it("commits a held gesture exactly once", () => {
    let state = initialLiveState();
    const types: string[] = [];
    for (let i = 0; i < 5; i++) {
      const step = stepLiveSession(state, scan("Air"));
      state = step.state;
      types.push(step.event.type);
    }
    expect(types).toEqual(["listening", "committed", "listening", "listening", "listening"]);
  });

  it("holds below-gate scans without changing state", () => {
    let state = initialLiveState();
    let step = stepLiveSession(state, scan("Air"));
    state = step.state;
    step = stepLiveSession(state, scan("Makan", false));
    expect(step.event.type).toBe("held");
    expect(step.state).toEqual(state);
    // The flap neither committed nor reset the run.
    step = stepLiveSession(step.state, scan("Air"));
    expect(step.event.type).toBe("committed");
  });

  it("opens a new segment on a different gated word", () => {
    let state = initialLiveState();
    state = stepLiveSession(state, scan("Air")).state;
    state = stepLiveSession(state, scan("Air")).state; // committed
    let step = stepLiveSession(state, scan("Makan"));
    expect(step.event.type).toBe("listening");
    step = stepLiveSession(step.state, scan("Makan"));
    expect(step.event.type).toBe("committed");
  });

  it("requires a reset for same-word repeats", () => {
    let state = initialLiveState();
    state = stepLiveSession(state, scan("Air")).state;
    state = stepLiveSession(state, scan("Air")).state; // committed
    // Transition flaps do not re-arm.
    state = stepLiveSession(state, scan("Air", false)).state;
    state = stepLiveSession(state, scan("Air", false)).state;
    const suppressed = stepLiveSession(state, scan("Air"));
    expect(suppressed.event.type).toBe("listening");
    // Explicit reset re-arms the same word.
    state = resetLiveState();
    state = stepLiveSession(state, scan("Air")).state;
    const again = stepLiveSession(state, scan("Air"));
    expect(again.event.type).toBe("committed");
  });

  it("resets to the initial state", () => {
    const advanced = stepLiveSession(initialLiveState(), scan("Air")).state;
    expect(advanced).not.toEqual(initialLiveState());
    expect(resetLiveState()).toEqual(initialLiveState());
  });
});
