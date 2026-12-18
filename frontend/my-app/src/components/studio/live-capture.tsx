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

interface LiveCaptureProps {
  strings: StudioStrings;
  /** Emitted in order, one decodable blob per window, while live. */
  onChunk: (blob: Blob, index: number) => void;
  onRunningChange: (running: boolean) => void;
}

/** Fixed live window: short enough to feel responsive, long enough to hold a gesture. */
export const LIVE_WINDOW_MS = 2000;

const buttonBase =
  "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50";

export default function LiveCapture({ strings, onChunk, onRunningChange }: LiveCaptureProps) {
  const [cameraOn, setCameraOn] = useState(false);
  const [live, setLive] = useState(false);
  const [windows, setWindows] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<TrackDiagnostics | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const liveRef = useRef(false);
  const indexRef = useRef(0);
  const callbacksRef = useRef({ onChunk, onRunningChange });

  useEffect(() => {
    callbacksRef.current.onChunk = onChunk;
    callbacksRef.current.onRunningChange = onRunningChange;
  });

  useEffect(() => {
    return () => {
      liveRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (recorderRef.current !== null && recorderRef.current.state !== "inactive") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  async function startCamera() {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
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
    stopLive();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current !== null) videoRef.current.srcObject = null;
    setDiagnostics(null);
    setCameraOn(false);
  }

  function beginWindow() {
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
        clearTimer();
        liveRef.current = false;
        setLive(false);
        setError(strings.recording.failed);
        callbacksRef.current.onRunningChange(false);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType });
        if (blob.size > 0) {
          const index = indexRef.current;
          indexRef.current += 1;
          setWindows(index + 1);
          callbacksRef.current.onChunk(blob, index);
        }
        // Chain the next window only while still live.
        if (liveRef.current) beginWindow();
      };
      recorder.start();
      clearTimer();
      timerRef.current = setTimeout(() => {
        if (recorderRef.current !== null && recorderRef.current.state !== "inactive") {
          recorderRef.current.stop();
        }
      }, LIVE_WINDOW_MS);
    } catch {
      liveRef.current = false;
      setLive(false);
      setError(strings.recording.failed);
      callbacksRef.current.onRunningChange(false);
    }
  }

  function startLive() {
    setError(null);
    if (streamRef.current === null) {
      setError(strings.recording.needsCamera);
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      setError(strings.recording.failed);
      return;
    }
    indexRef.current = 0;
    setWindows(0);
    liveRef.current = true;
    setLive(true);
    callbacksRef.current.onRunningChange(true);
    beginWindow();
  }

  function stopLive() {
    clearTimer();
    liveRef.current = false;
    if (recorderRef.current !== null && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setLive(false);
    callbacksRef.current.onRunningChange(false);
  }

  return (
    <div>
      <div className="relative overflow-hidden rounded-2xl bg-slate-900">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          aria-label={strings.live.preview}
          className="aspect-video w-full object-cover"
        />
        {!cameraOn && (
          <p className="absolute inset-0 grid place-items-center text-sm text-slate-300">
            {strings.camera.off}
          </p>
        )}
        {live && (
          <p className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
            <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-red-500" />
            {strings.live.listening} · {windows}
          </p>
        )}
      </div>

      <p aria-live="polite" className="mt-2 min-h-5 text-sm text-slate-600">
        {live ? `${strings.live.listening} · ${windows}` : ""}
      </p>
      <p className="mt-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
        {!cameraOn
          ? strings.steps.live[0]
          : !live
            ? strings.steps.live[1]
            : strings.steps.live[2]}
      </p>
      {cameraOn && !live && (
        <p className="mt-1 text-xs text-slate-500">{strings.live.hint}</p>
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
        {live ? (
          <button
            type="button"
            onClick={stopLive}
            className={`${buttonBase} bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600`}
          >
            {strings.live.stop}
          </button>
        ) : (
          <button
            type="button"
            onClick={startLive}
            disabled={!cameraOn}
            className={`${buttonBase} bg-lagoon text-white hover:bg-lagoon-deep`}
          >
            {strings.live.start}
          </button>
        )}
      </div>

      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
        {strings.privacyNotice}
      </p>
    </div>
  );
}
