"use client";

import Link from "next/link";
import { STUDIO_PATH } from "@/data/navigation";
import { SITE_STRINGS } from "@/lib/site-strings";
import { useLanguage } from "@/components/language-provider";

export default function InstructionsPage() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].instructions;
  const ctaLabel = SITE_STRINGS[language].hero.openStudio;

  return (
    <div className="bg-cloud">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {strings.title}
          </h1>
          <ol className="mt-8 space-y-4">
            {strings.steps.map((step, index) => (
              <li
                key={step.slice(0, 32)}
                className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-cloud px-5 py-4"
              >
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-lagoon text-sm font-bold text-white"
                >
                  {index + 1}
                </span>
                <p className="leading-relaxed text-slate-700">{step}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 rounded-2xl border border-dashed border-lagoon/30 bg-cloud px-5 py-4 text-sm leading-relaxed text-slate-600">
            {strings.scopeNote}
          </p>
          <div className="mt-8 text-center">
            <Link
              href={STUDIO_PATH}
              className="inline-block rounded-xl bg-lagoon px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              {ctaLabel}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
