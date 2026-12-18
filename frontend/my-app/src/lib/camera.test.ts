import { describe, expect, it } from "vitest";
import {
  idealCaptureConstraints,
  isLowResolution,
  LOW_RESOLUTION_WIDTH,
  pickRecorderMimeType,
  readTrackDiagnostics,
} from "./camera";

describe("idealCaptureConstraints", () => {
  it("requests 1280x720 as ideal only", () => {
    expect(idealCaptureConstraints()).toEqual({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
  });

  it("never uses exact or min constraints", () => {
    const serialized = JSON.stringify(idealCaptureConstraints());
    expect(serialized).not.toContain("exact");
    expect(serialized).not.toContain("min");
  });
});

describe("readTrackDiagnostics", () => {
  it("reads width, height, and frame rate", () => {
    const track = { getSettings: () => ({ width: 1280, height: 720, frameRate: 30 }) };
    expect(readTrackDiagnostics(track)).toEqual({ width: 1280, height: 720, frameRate: 30 });
  });

  it("tolerates partial settings", () => {
    const track = { getSettings: () => ({ width: 368 }) };
    expect(readTrackDiagnostics(track)).toEqual({ width: 368, height: undefined, frameRate: undefined });
  });

  it("returns null when settings are unavailable", () => {
    expect(readTrackDiagnostics(null)).toBeNull();
    expect(readTrackDiagnostics(undefined)).toBeNull();
    expect(readTrackDiagnostics({ getSettings: () => ({}) })).toBeNull();
    expect(
      readTrackDiagnostics({
        getSettings: () => {
          throw new Error("denied");
        },
      }),
    ).toBeNull();
  });
});

describe("pickRecorderMimeType", () => {
  it("prefers mp4 when supported", () => {
    const recorder = { isTypeSupported: (type: string) => type === "video/mp4" };
    (globalThis as Record<string, unknown>).MediaRecorder = recorder;
    try {
      expect(pickRecorderMimeType()).toBe("video/mp4");
    } finally {
      delete (globalThis as Record<string, unknown>).MediaRecorder;
    }
  });

  it("returns empty when recording is unsupported", () => {
    delete (globalThis as Record<string, unknown>).MediaRecorder;
    expect(pickRecorderMimeType()).toBe("");
  });
});

describe("isLowResolution", () => {
  it("warns below 640 wide and stays silent otherwise", () => {
    expect(LOW_RESOLUTION_WIDTH).toBe(640);
    expect(isLowResolution({ width: 368, height: 368 })).toBe(true);
    expect(isLowResolution({ width: 639 })).toBe(true);
    expect(isLowResolution({ width: 640 })).toBe(false);
    expect(isLowResolution({ width: 1280, height: 720 })).toBe(false);
    expect(isLowResolution(null)).toBe(false);
    expect(isLowResolution({})).toBe(false);
  });
});
