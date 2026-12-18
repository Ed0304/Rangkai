"use client";

import { useEffect, useRef, useState } from "react";
import type { StudioStrings } from "@/lib/studio-strings";
import type { TrackDiagnostics } from "@/lib/camera";
import {
  idealCaptureConstraints,
  isLowResolution,
  pickRecorderMimeType,
  readTrackDiagnostics,
} from "@/lib/camera";

export interface CapturedVideo {
  blob: Blob;
  url: string;
  name: string;
}

interface WebcamCaptureProps {
  strings: StudioStrings;
  onVideoReady: (video: CapturedVideo | null) => void;
}



function formatElapsed(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

const buttonBase =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50";

// Dataset gestures complete in ~2-3 s; 5 s leaves reaction margin while
// bounding the idle tail that dilutes the model's temporal vote.
const RECORD_SECONDS = 5;
const COUNTDOWN_FROM = 3;

export default function WebcamCapture({ strings, onVideoReady }: WebcamCaptureProps) {
  const [cameraOn, setCameraOn] = useState(false);
  const [recording, setRecording] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<TrackDiagnostics | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoStopRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const callbacksRef = useRef({ onVideoReady });

  useEffect(() => {
    callbacksRef.current.onVideoReady = onVideoReady;
  });

  // Full cleanup on unmount: stop recorder, camera tracks, timers, object URL.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      if (countdownRef.current !== null) {
        window.clearInterval(countdownRef.current);
      }
      if (autoStopRef.current !== null) window.clearTimeout(autoStopRef.current);
      if (
        recorderRef.current !== null &&
        recorderRef.current.state !== "inactive"
      ) {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (previewUrlRef.current !== null) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function stopTimer() {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  function clearCountdown() {
    if (countdownRef.current !== null) {
      window.clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);
  }

  function clearAutoStop() {
    if (autoStopRef.current !== null) {
      window.clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
  }

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current !== null) videoRef.current.srcObject = null;
  }

  async function startCamera() {
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setError(strings.camera.unsupported);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia(idealCaptureConstraints());
      streamRef.current = stream;
      if (videoRef.current !== null) videoRef.current.srcObject = stream;
      setDiagnostics(readTrackDiagnostics(stream.getVideoTracks()[0]));
      setCameraOn(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError(strings.camera.denied);
      } else if (
        err instanceof DOMException &&
        (err.name === "NotFoundError" || err.name === "OverconstrainedError")
      ) {
        setError(strings.camera.notFound);
      } else {
        setError(strings.camera.generic);
      }
    }
  }

  function stopCamera() {
    if (recorderRef.current !== null && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    clearCountdown();
    clearAutoStop();
    stopTimer();
    setRecording(false);
    stopTracks();
    setDiagnostics(null);
    setCameraOn(false);
  }

  function startRecording() {
    setError(null);
    if (streamRef.current === null) {
      setError(strings.recording.needsCamera);
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setError(strings.recording.failed);
      return;
    }
    // Brief countdown so the signer can settle into the framing guide
    // before the fixed-length capture begins.
    setCountdown(COUNTDOWN_FROM);
    let remaining = COUNTDOWN_FROM;
    countdownRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearCountdown();
        beginRecording();
      } else {
        setCountdown(remaining);
      }
    }, 1000);
  }

  function beginRecording() {
    if (streamRef.current === null) {
      setError(strings.recording.needsCamera);
      return;
    }
    try {
      chunksRef.current = [];
      const recorder = new MediaRecorder(streamRef.current, {
        mimeType: pickRecorderMimeType() || undefined,
      });
      recorderRef.current = recorder;
      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data.size > 0) chunksRef.current.push(event.data);
      };
      recorder.onerror = () => {
        stopTimer();
        clearAutoStop();
        setRecording(false);
        setError(strings.recording.failed);
      };
      recorder.onstop = () => {
        stopTimer();
        clearAutoStop();
        setRecording(false);
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        if (previewUrlRef.current !== null) {
          URL.revokeObjectURL(previewUrlRef.current);
        }
        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setPreviewUrl(url);
        callbacksRef.current.onVideoReady({
          blob,
          url,
          name: strings.recording.name,
        });
      };
      recorder.start();
      setRecording(true);
      const startedAt = Date.now();
      setElapsed(0);
      timerRef.current = setInterval(
        () => setElapsed(Date.now() - startedAt),
        250,
      );
      // Fixed-length capture: manual stop stays available, but idle tails
      // can no longer run long enough to outvote the gesture frames.
      autoStopRef.current = setTimeout(() => {
        if (recorderRef.current !== null && recorderRef.current.state !== "inactive") {
          recorderRef.current.stop();
        }
      }, RECORD_SECONDS * 1000);
    } catch {
      setError(strings.recording.failed);
    }
  }

  function stopRecording() {
    clearCountdown();
    if (recorderRef.current !== null && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  function discardRecording() {
    if (previewUrlRef.current !== null) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
    onVideoReady(null);
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-slate-900">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-label={strings.tabs.webcam}
          className="aspect-video w-full object-cover"
        />
        {!cameraOn && (
          <p className="absolute inset-0 grid place-items-center text-sm text-slate-300">
            {strings.camera.off}
          </p>
        )}
        {cameraOn && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid place-items-center"
          >
            <div className="h-4/5 w-3/5 rounded-3xl border-2 border-dashed border-white/50" />
          </div>
        )}
        {countdown !== null && (
          <p className="absolute inset-0 grid place-items-center bg-black/40 text-6xl font-bold text-white">
            {countdown}
          </p>
        )}
        {recording && (
          <p className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-red-500" />
            {strings.recording.active} · {formatElapsed(elapsed)}
          </p>
        )}
      </div>

      <p aria-live="polite" className="mt-2 min-h-5 text-sm text-slate-600">
        {countdown !== null
          ? `${strings.recording.getReady} · ${countdown}`
          : recording
            ? `${strings.recording.active} · ${formatElapsed(elapsed)}`
            : ""}
      </p>
      {cameraOn && (
        <p className="mt-1 text-xs text-slate-500">
          {strings.camera.framingHint} {strings.recording.autoStopNote}
        </p>
      )}

      {error !== null && (
        <p role="alert" className="mt-1 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      {diagnostics !== null && (
        <p className="mt-1 text-xs text-slate-500">
          {diagnostics.width}×{diagnostics.height}
          {diagnostics.frameRate !== undefined && ` · ${Math.round(diagnostics.frameRate)} fps`}
        </p>
      )}
      {isLowResolution(diagnostics) && (
        <div role="status" className="mt-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          <p className="font-semibold">{strings.camera.lowResolution}</p>
          <p className="mt-0.5 text-xs">{strings.camera.lowResolutionHint}</p>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {cameraOn ? (
          <button
            type="button"
            onClick={stopCamera}
            className={`${buttonBase} border border-lagoon/25 bg-white text-lagoon-deep hover:bg-mint/60`}
          >
            {strings.camera.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={startCamera}
            className={`${buttonBase} border border-lagoon/25 bg-white text-lagoon-deep hover:bg-mint/60`}
          >
            {strings.camera.start}
          </button>
        )}
        {recording || countdown !== null ? (
          <button
            type="button"
            onClick={stopRecording}
            className={`${buttonBase} bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600`}
          >
            {countdown !== null ? strings.recording.cancel : strings.recording.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={startRecording}
            disabled={!cameraOn}
            className={`${buttonBase} bg-lagoon text-white hover:bg-lagoon-deep`}
          >
            {strings.recording.start}
          </button>
        )}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
        <svg
          aria-hidden="true"
          className="size-3.5 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
          />
        </svg>
        {strings.privacyNotice}
      </p>

      {previewUrl !== null && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {strings.recording.preview}
            </h3>
            <button
              type="button"
              onClick={discardRecording}
              disabled={recording}
              className={`${buttonBase} border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100`}
            >
              {strings.recording.discard}
            </button>
          </div>
          <video
            src={previewUrl}
            controls
            playsInline
            aria-label={strings.recording.preview}
            className="mt-2 aspect-video w-full rounded-2xl bg-slate-900"
          />
          <p className="mt-2 text-sm font-medium text-lagoon-deep">
            {strings.recording.ready}
          </p>
        </div>
      )}
    </div>
  );
}
