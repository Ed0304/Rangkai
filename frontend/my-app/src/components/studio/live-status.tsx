"use client";

import type { StudioStrings } from "@/lib/studio-strings";
import { DEFAULT_LIVE_CONFIG } from "@/lib/live-session";

interface LiveStatusProps {
  strings: StudioStrings;
  running: boolean;
  candidate: string | null;
  candidateCount: number;
  holds: string[];
  committed: string[];
  error: string | null;
  onReset: () => void;
}

export default function LiveStatus({
  strings,
  running,
  candidate,
  candidateCount,
  holds,
  committed,
  error,
  onReset,
}: LiveStatusProps) {
  const needed = DEFAULT_LIVE_CONFIG.stabilityWindows;
  return (
    <section
      aria-labelledby="live-status-heading"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 id="live-status-heading" className="text-lg font-semibold text-slate-900">
            {strings.live.statusTitle}
          </h2>
          <p className="mt-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
            {strings.steps.live[3]} · {strings.steps.live[4]}
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={!running}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50"
        >
          {strings.live.reset}
        </button>
      </div>

      <div aria-live="polite" className="mt-4">
        {!running ? (
          <p className="rounded-2xl bg-cloud px-4 py-6 text-center text-sm text-slate-500">
            {strings.live.idle}
          </p>
        ) : candidate === null ? (
          <p className="rounded-2xl bg-cloud px-4 py-6 text-center text-sm font-medium text-lagoon-deep">
            {strings.live.listening}…
          </p>
        ) : (
          <p className="rounded-2xl bg-mint/40 px-4 py-6 text-center text-sm font-medium text-lagoon-deep">
            {strings.live.candidate(candidate, candidateCount, needed)}
          </p>
        )}
      </div>

      {error !== null && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      {holds.length > 0 && (
        <div className="mt-4">
          <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {strings.live.holdsTitle}
          </h3>
          <ul className="mt-2 space-y-1">
            {holds.map((word, index) => (
              <li key={`${word}-${index}`} className="text-sm text-slate-600">
                {strings.live.held(word)}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4">
        <h3 className="text-xs font-medium tracking-wide text-slate-500 uppercase">
          {strings.live.sessionTitle}
        </h3>
        {committed.length > 0 ? (
          <ul aria-label={strings.live.sessionTitle} className="mt-2 flex flex-wrap gap-2">
            {committed.map((word, index) => (
              <li
                key={`${word}-${index}`}
                className="inline-flex items-center rounded-full bg-mint px-3 py-1 text-sm font-medium text-lagoon-deep"
              >
                {word}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-500">{strings.live.sessionEmpty}</p>
        )}
      </div>
    </section>
  );
}
