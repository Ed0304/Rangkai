// Adaptive camera helpers: request HD when available, accept anything below.
// Pure functions (no DOM) so unit tests cover the negotiation contract.

export const IDEAL_WIDTH = 1280;
export const IDEAL_HEIGHT = 720;
/** Below this captured width, the Studio shows a non-blocking warning. */
export const LOW_RESOLUTION_WIDTH = 640;

export function idealCaptureConstraints(): MediaStreamConstraints {
  // `ideal` only: capable cameras step up to 720p while low-end devices
  // fall back to whatever they support. Never `exact`/`min`, which throw
  // OverconstrainedError on weaker hardware.
  return {
    video: { width: { ideal: IDEAL_WIDTH }, height: { ideal: IDEAL_HEIGHT } },
    audio: false,
  };
}

export interface TrackDiagnostics {
  width?: number;
  height?: number;
  frameRate?: number;
}

interface SettingsSource {
  getSettings: () => MediaTrackSettings;
}

/** Reads negotiated track settings defensively; null when unavailable. */
export function readTrackDiagnostics(
  track: SettingsSource | null | undefined,
): TrackDiagnostics | null {
  if (track === null || track === undefined) return null;
  let settings: MediaTrackSettings;
  try {
    settings = track.getSettings();
  } catch {
    return null;
  }
  if (settings.width === undefined && settings.height === undefined) return null;
  return {
    width: settings.width,
    height: settings.height,
    frameRate: settings.frameRate,
  };
}

export function isLowResolution(diag: TrackDiagnostics | null): boolean {
  return diag !== null && diag.width !== undefined && diag.width < LOW_RESOLUTION_WIDTH;
}

/**
 * Best-effort recorder MIME type, shared by clip and live capture.
 * Prefer MP4: the inference service decodes any container by content,
 * but MP4 matches its documented contract on supporting browsers.
 */
export function pickRecorderMimeType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) ?? "";
}
