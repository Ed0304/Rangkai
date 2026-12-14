# Adaptive Webcam Capture — Implementation Report

## What changed

- `frontend/my-app/src/lib/camera.ts` (new): `idealCaptureConstraints()`
  (`width/height ideal 1280x720`, never exact/min), defensive
  `readTrackDiagnostics()` (width/height/fps), `isLowResolution()` (<640px).
- `webcam-capture.tsx`: requests ideal constraints, records negotiated
  settings on start, shows a `WxH · fps` caption plus a non-blocking amber
  warning under 640px, clears diagnostics on camera stop. Recording,
  MediaRecorder, mime preference, error handling, and track cleanup
  (unmount + stop) unchanged — preview still persists after recording by
  design; tracks release on camera-off/unmount, so nothing leaks.
- `studio-strings.ts`: `lowResolution` + `lowResolutionHint` (EN + ID).
- `camera.test.ts` (new): 6 tests — constraint shape, no exact/min,
  settings parsing incl. partial/missing/throwing, 640 boundary.

No model, checkpoint, inference, auth, or history changes.

## Automated verification (this machine)

Frontend suite: 28/28 pass (22 existing + 6 camera). `tsc --noEmit` and
`eslint` clean.

## Manual validation (needs your devices — not yet executed)

1. **1080p camera (your G14):** open Studio → Start camera → expect the
   caption to read `1280×720` (or your driver's closest mode) with no
   amber warning. Record 3 s → Analyze → prediction works as before.
2. **Low-resolution camera (if available):** expect fallback to the
   device's best mode, amber warning only when width < 640, recording
   still fully usable (720p is never required).
3. **Permission denied:** block the camera in site settings → existing
   denied message, no crash. **Unavailable:** same via disabled device.
4. **Output dimensions:** after recording, the caption under the live
   preview shows the negotiated track size, which equals the MediaRecorder
   output size (the recorder encodes the track as-is).
5. **MP4/WebM upload compat:** unchanged code path; backend suites
   (39/39) plus the genuine-VP8 parity test still cover it.

Record the negotiated `WxH · fps` from step 1 here once observed:

- G14 negotiated resolution: _pending manual run_
