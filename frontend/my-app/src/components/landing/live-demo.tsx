"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { SITE_STRINGS } from "@/lib/site-strings";
import { MOCK_WORDS_BY_LANGUAGE } from "@/mocks/prediction";
import { useLanguage } from "@/components/language-provider";

interface LiveWord {
  id: number;
  word: string;
  fading: boolean;
}

const WORD_INTERVAL_MS = 3400;
const VISIBLE_MS = 2200;
const FADE_MS = 800;
const MAX_WORDS = 3;

// Simulated live demo: words appear on a timer while the webcam is on.
// There is no model inference here — the mock badge on screen says so, and
// this component must keep it that way until the real model lands.
export default function LiveDemo() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].demo;

  const [cameraOn, setCameraOn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [words, setWords] = useState<LiveWord[]>([]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const idRef = useRef(0);
  const timeoutsRef = useRef<number[]>([]);

  function clearTimers() {
    timeoutsRef.current.forEach((id) => window.clearTimeout(id));
    timeoutsRef.current = [];
  }

  function stopTracks() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current !== null) videoRef.current.srcObject = null;
  }

  // Full cleanup on unmount: camera tracks and pending fade timers.
  useEffect(() => {
    return () => {
      clearTimers();
      stopTracks();
    };
  }, []);

  useEffect(() => {
    if (!cameraOn) return;
    const words = MOCK_WORDS_BY_LANGUAGE[language];
    const interval = window.setInterval(() => {
      idRef.current += 1;
      const id = idRef.current;
      const word = words[Math.floor(Math.random() * words.length)];
      setWords((prev) => [{ id, word, fading: false }, ...prev].slice(0, MAX_WORDS));
      timeoutsRef.current.push(
        window.setTimeout(() => {
          setWords((prev) => prev.map((w) => (w.id === id ? { ...w, fading: true } : w)));
        }, VISIBLE_MS),
        window.setTimeout(() => {
          setWords((prev) => prev.filter((w) => w.id !== id));
        }, VISIBLE_MS + FADE_MS),
      );
    }, WORD_INTERVAL_MS);
    return () => {
      window.clearInterval(interval);
      clearTimers();
    };
  }, [cameraOn, language]);

  async function startCamera() {
    setError(null);
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError(strings.unsupported);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current !== null) videoRef.current.srcObject = stream;
      setCameraOn(true);
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setError(strings.denied);
      } else if (
        err instanceof DOMException &&
        (err.name === "NotFoundError" || err.name === "OverconstrainedError")
      ) {
        setError(strings.notFound);
      } else {
        setError(strings.generic);
      }
    }
  }

  function stopCamera() {
    stopTracks();
    clearTimers();
    setWords([]);
    setCameraOn(false);
  }

  return (
    <section aria-labelledby="live-demo-heading" className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <p className="inline-flex rounded-full bg-lagoon-deep px-3 py-1 text-[11px] font-semibold tracking-wide text-white uppercase">
            {strings.mockBadge}
          </p>
          <h2
            id="live-demo-heading"
            className="mt-4 text-3xl font-bold tracking-tight text-slate-900"
          >
            {strings.title}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-600">{strings.subtitle}</p>
          <p className="mx-auto mt-4 max-w-xl rounded-2xl border border-dashed border-lagoon/30 bg-cloud px-5 py-3 text-sm text-slate-600">
            {strings.qualityNote}
          </p>
        </div>

        <div className="mx-auto mt-8 grid max-w-3xl gap-4 md:grid-cols-2">
          <div className="relative aspect-video overflow-hidden rounded-3xl bg-slate-900 md:aspect-auto md:h-full md:min-h-72">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              aria-label={strings.liveLabel}
              className="absolute inset-0 h-full w-full object-cover"
            />
            {!cameraOn && (
              <p className="absolute inset-0 grid place-items-center text-sm text-slate-300">
                {error === null ? strings.cameraOff : ""}
              </p>
            )}
            {cameraOn && (
              <p className="absolute top-3 left-3 inline-flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
                <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-red-500" />
                {strings.watching}
              </p>
            )}
          </div>

          <div className="flex flex-col rounded-3xl border border-slate-200 bg-cloud p-6">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {strings.liveLabel}
            </p>
            <ul aria-live="polite" className="mt-3 min-h-32 flex-1 space-y-2">
              {words.length === 0 && (
                <li className="text-sm text-slate-400">{strings.idle}</li>
              )}
              {words.map((item) => (
                <li
                  key={item.id}
                  className={`block w-fit rounded-full bg-mint px-4 py-1.5 text-lg font-semibold text-lagoon-deep transition-all duration-700 ${
                    item.fading ? "translate-y-1 opacity-0" : "translate-y-0 opacity-100"
                  }`}
                >
                  {item.word}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={cameraOn ? stopCamera : startCamera}
              aria-pressed={cameraOn}
              className={`mt-4 w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon ${
                cameraOn
                  ? "border border-lagoon/25 bg-white text-lagoon-deep hover:bg-mint/60"
                  : "bg-lagoon text-white hover:bg-lagoon-deep"
              }`}
            >
              {cameraOn ? strings.stop : strings.start}
            </button>
          </div>
        </div>

        {error !== null && (
          <p role="alert" className="mx-auto mt-4 max-w-3xl rounded-xl bg-red-50 px-4 py-2.5 text-center text-sm text-red-700">
            {error}
          </p>
        )}

        <p className="mx-auto mt-4 flex max-w-3xl items-center justify-center gap-1.5 text-center text-xs text-slate-500">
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

        <p className="mt-6 text-center">
          <Link
            href="/references"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-lagoon underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
          >
            {SITE_STRINGS[language].references.title} →
          </Link>
        </p>
      </div>
    </section>
  );
}
