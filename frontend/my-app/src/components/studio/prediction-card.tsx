"use client";

import { useState } from "react";
import type { Prediction } from "@/lib/predictions";
import type { StudioStrings } from "@/lib/studio-strings";

export type PredictionStatus = "idle" | "loading" | "done" | "error";

interface PredictionCardProps {
  strings: StudioStrings;
  status: PredictionStatus;
  prediction: Prediction | null;
  canAnalyze: boolean;
  onAnalyze: () => void;
  onAdd: (word: string) => void;
}

export default function PredictionCard({
  strings,
  status,
  prediction,
  canAnalyze,
  onAnalyze,
  onAdd,
}: PredictionCardProps) {
  // The parent keys this card per prediction, so the draft always starts
  // from the latest recognized word and resets on the next prediction.
  const [draft, setDraft] = useState(prediction?.label ?? "");
  const percent =
    prediction !== null ? Math.round(prediction.confidence * 100) : 0;
  const diagnostics = prediction?.diagnostics;
  const runnerUpPercent =
    diagnostics !== undefined ? Math.round(diagnostics.runnerUpConfidence * 100) : 0;
  const marginPercent =
    diagnostics !== undefined ? Math.round(diagnostics.margin * 100) : 0;
  const canAdd =
    status === "done" && prediction !== null && draft.trim().length > 0;

  return (
    <section
      aria-labelledby="prediction-heading"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <h2 id="prediction-heading" className="text-lg font-semibold text-slate-900">
        {strings.prediction.title}
      </h2>
      <p className="mt-1 text-xs font-medium tracking-wide text-slate-500 uppercase">
        {strings.steps.clip[1]}
      </p>

      <div aria-live="polite" className="mt-4">
        {status === "idle" && (
          <>
            <p className="rounded-2xl bg-cloud px-4 py-6 text-center text-sm text-slate-500">
              {strings.prediction.idle}
            </p>
            {!canAnalyze && (
              <p className="mt-2 text-center text-xs text-slate-500">
                {strings.prediction.analyzeFirst}
              </p>
            )}
          </>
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
              {prediction.glossEn !== undefined && (
                <>
                  <dt className="mt-3 text-xs font-medium tracking-wide text-slate-500 uppercase">
                    {strings.prediction.englishGloss}
                  </dt>
                  <dd className="mt-1 text-lg font-semibold text-slate-700">
                    {prediction.glossEn}
                  </dd>
                </>
              )}
              <dt className="mt-4 text-xs font-medium tracking-wide text-slate-500 uppercase">
                <label htmlFor="prediction-edit">{strings.prediction.editWord}</label>
              </dt>
              <dd className="mt-1">
                <input
                  id="prediction-edit"
                  type="text"
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:border-lagoon focus:ring-2 focus:ring-lagoon/30 focus:outline-none"
                />
              </dd>
              <dd className="mt-1 text-xs text-slate-500">
                {strings.steps.clip[2]} · {strings.prediction.suggestionNote}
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
              {diagnostics !== undefined && !diagnostics.wouldAccept && (
                <div
                  role="status"
                  className="mt-4 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800"
                >
                  <p className="font-semibold">
                    {strings.prediction.lowConfidenceTitle}
                  </p>
                  <p className="mt-0.5 text-xs">
                    {strings.prediction.lowConfidenceNudge}
                  </p>
                </div>
              )}
              {diagnostics !== undefined && (
                <div className="mt-4 rounded-xl bg-white/70 px-3 py-2 text-xs text-slate-500">
                  <p className="font-semibold tracking-wide uppercase">
                    {strings.prediction.diagnosticsTitle}
                  </p>
                  <dl className="mt-1 space-y-0.5">
                    <div className="flex justify-between gap-2">
                      <dt>{strings.prediction.runnerUp}</dt>
                      <dd className="font-medium text-slate-700">
                        {diagnostics.runnerUpGloss} · {runnerUpPercent}%
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt>{strings.prediction.margin}</dt>
                      <dd className="font-medium text-slate-700">{marginPercent}%</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="font-medium text-slate-700">
                        {diagnostics.wouldAccept
                          ? strings.prediction.wouldPass
                          : strings.prediction.wouldFlag}
                      </dt>
                    </div>
                  </dl>
                  <p className="mt-1">{strings.prediction.experimentalNote}</p>
                </div>
              )}
            </dl>
            <p className="mt-3 text-xs font-medium tracking-wide text-slate-500 uppercase">
              {strings.steps.clip[3]}
            </p>
            <button
              type="button"
              onClick={() => onAdd(draft)}
              disabled={!canAdd}
              className="mt-4 w-full rounded-xl bg-lagoon px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50"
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
