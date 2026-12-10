"use client";

import { SITE_STRINGS } from "@/lib/site-strings";
import { useLanguage } from "@/components/language-provider";

export default function AboutPage() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].about;

  return (
    <div className="bg-cloud">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
          <p className="inline-flex items-center rounded-full border border-lagoon/20 bg-mint/50 px-3 py-1 text-xs font-semibold tracking-wide text-lagoon-deep uppercase">
            Rangkai
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {strings.title}
          </h1>
          <h2 className="mt-2 text-xl font-semibold text-lagoon sm:text-2xl">
            {strings.subtitle}
          </h2>
          <div className="mt-6 space-y-4">
            {strings.body.map((paragraph) => (
              <p key={paragraph.slice(0, 32)} className="leading-relaxed text-slate-600">
                {paragraph}
              </p>
            ))}
          </div>
          <p className="mt-8 rounded-2xl border border-dashed border-lagoon/30 bg-cloud px-6 py-4 text-sm leading-relaxed text-slate-600">
            {strings.status}
          </p>
          <p className="mt-4 rounded-2xl bg-lagoon-deep px-6 py-4 text-center text-sm font-semibold text-white">
            {strings.closing}
          </p>
        </div>
      </div>
    </div>
  );
}
