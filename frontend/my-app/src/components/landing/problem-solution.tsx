"use client";

import { SITE_STRINGS } from "@/lib/site-strings";
import { useLanguage } from "@/components/language-provider";

export default function ProblemSolution() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].why;

  return (
    <section aria-labelledby="why-rangkai" className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <h2
          id="why-rangkai"
          className="text-center text-3xl font-bold tracking-tight text-slate-900"
        >
          {strings.title}
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="rounded-3xl border border-slate-200 bg-cloud p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-slate-900">
              {strings.problemTitle}
            </h3>
            <p className="mt-2 leading-relaxed text-slate-600">
              {strings.problemText}
            </p>
          </article>
          <article className="rounded-3xl border border-lagoon/15 bg-mint/40 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-lagoon-deep">
              {strings.approachTitle}
            </h3>
            <p className="mt-2 leading-relaxed text-slate-700">
              {strings.approachText}
            </p>
          </article>
        </div>
        <p className="mx-auto mt-6 max-w-3xl rounded-2xl border border-lagoon/15 bg-white px-5 py-4 text-center text-sm leading-relaxed text-slate-600 shadow-sm">
          <strong className="font-semibold text-lagoon-deep">
            {strings.scopeLabel}
          </strong>{" "}
          {strings.scopeText}
        </p>
      </div>
    </section>
  );
}
