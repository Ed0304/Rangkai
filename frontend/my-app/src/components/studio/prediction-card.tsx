"use client";

import type { Prediction } from "@/lib/predictions";
import type { StudioStrings } from "@/lib/studio-strings";

export type PredictionStatus = "idle" | "loading" | "done" | "error";

interface PredictionCardProps {
  strings: StudioStrings;
  status: PredictionStatus;
  prediction: Prediction | null;
  canAnalyze: boolean;
  onAnalyze: () => void;
  onAppend: () => void;
}

export default function PredictionCard({
  strings,
  status,
  prediction,
  canAnalyze,
  onAnalyze,
  onAppend,
}: PredictionCardProps) {
  const percent =
    prediction !== null ? Math.round(prediction.confidence * 100) : 0;

  return (
    <section
      aria-labelledby="prediction-heading"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 id="prediction-heading" className="text-lg font-semibold text-slate-900">
        {strings.prediction.title}
      </h2>

      <div aria-live="polite" className="mt-4">
        {status === "idle" && (
          <p className="rounded-2xl bg-cloud px-4 py-6 text-center text-sm text-slate-500">
            {strings.prediction.idle}
          </p>
        )}

        {status === "loading" && (
          <p className="flex items-center justify-center gap-3 rounded-2xl bg-cloud px-4 py-6 text-sm font-medium text-lagoon-deep">
            <svg
              aria-hidden="true"
              className="size-5 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 0 1 8-8v4a4 4 0 0 0-4 4H4z"
              />
            </svg>
            {strings.prediction.analyzing}
          </p>
        )}

        {status === "error" && (
          <p role="alert" className="rounded-2xl bg-red-50 px-4 py-6 text-center text-sm text-red-700">
            {strings.prediction.failed}
          </p>
        )}

        {status === "done" && prediction !== null && (
          <div className="rounded-2xl border border-lagoon/15 bg-mint/40 p-5">
            {prediction.mocked && (
              <p className="inline-flex rounded-full bg-lagoon-deep px-3 py-1 text-[11px] font-semibold tracking-wide text-white uppercase">
                {strings.prediction.mockBadge}
              </p>
            )}
            <dl className="mt-3">
              <dt className="text-xs font-medium tracking-wide text-slate-500 uppercase">
                {strings.prediction.word}
              </dt>
              <dd className="mt-1 text-3xl font-bold text-lagoon-deep">
                {prediction.label}
              </dd>
              <dt className="mt-4 text-xs font-medium tracking-wide text-slate-500 uppercase">
                {strings.prediction.confidence} · {percent}%
              </dt>
              <dd className="mt-2">
                <div
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={strings.prediction.confidence}
                  className="h-2.5 overflow-hidden rounded-full bg-white"
                >
                  <div
                    className="h-full rounded-full bg-lagoon"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </dd>
            </dl>
            <button
              type="button"
              onClick={onAppend}
              className="mt-4 w-full rounded-xl bg-lagoon px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              {strings.prediction.append}
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onAnalyze}
        disabled={!canAnalyze || status === "loading"}
        className="mt-4 w-full rounded-xl border border-lagoon/25 bg-white px-4 py-2.5 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50"
      >
        {strings.prediction.analyze}
      </button>
      <p className="mt-3 text-xs leading-relaxed text-slate-500">
        {strings.prediction.analysisNote}
      </p>
    </section>
  );
}
