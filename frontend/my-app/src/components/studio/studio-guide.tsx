"use client";

import type { StudioStrings } from "@/lib/studio-strings";

interface StudioGuideProps {
  strings: StudioStrings;
  onDismiss: () => void;
}

export default function StudioGuide({ strings, onDismiss }: StudioGuideProps) {
  const guide = strings.guide;
  return (
    <section
      aria-labelledby="studio-guide-heading"
      className="mt-6 rounded-3xl border border-lagoon/25 bg-white p-6 shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="studio-guide-heading" className="text-lg font-semibold text-slate-900">
          {guide.title}
        </h2>
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
        >
          {guide.dismiss}
        </button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-cloud px-4 py-3">
          <h3 className="text-sm font-semibold text-lagoon-deep">{guide.clipTitle}</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
            {guide.clipSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl bg-cloud px-4 py-3">
          <h3 className="text-sm font-semibold text-lagoon-deep">{guide.liveTitle}</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
            {guide.liveSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-600">{guide.note}</p>
    </section>
  );
}
