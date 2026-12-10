"use client";

import Link from "next/link";
import { STUDIO_PATH } from "@/data/navigation";
import { SITE_STRINGS } from "@/lib/site-strings";
import type { Language } from "@/lib/studio-strings";
import { MOCK_WORDS_BY_LANGUAGE } from "@/mocks/prediction";
import { useLanguage } from "@/components/language-provider";

// Hero example output, shown in the interface language to avoid confusion.
const MOCK_WORD: Record<Language, string> = {
  en: "Thank You",
  id: "Terima Kasih",
};
const MOCK_CONFIDENCE = 96;
const MOCK_MESSAGE: Record<Language, string> = {
  en: "I eat",
  id: "Saya makan",
};

export default function Hero() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].hero;
  const exampleWords = MOCK_WORDS_BY_LANGUAGE[language];

  return (
    <section className="bg-gradient-to-b from-mint/70 via-cloud to-cloud">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
        <div>
          <p className="inline-flex items-center rounded-full border border-lagoon/20 bg-white/70 px-3 py-1 text-xs font-semibold tracking-wide text-lagoon-deep uppercase">
            {strings.badge}
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Rangkai
            <span className="mt-2 block text-2xl font-semibold text-lagoon sm:text-3xl">
              From Sign to Text
            </span>
          </h1>
          <p className="mt-4 max-w-lg leading-relaxed text-slate-600">
            {strings.intro}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={STUDIO_PATH}
              className="rounded-xl bg-lagoon px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              {strings.openStudio}
            </Link>
            <Link
              href="#how-it-works"
              className="rounded-xl border border-lagoon/25 bg-white/70 px-5 py-3 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              {strings.howItWorks}
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-lagoon/15 bg-white p-6 shadow-lg shadow-lagoon/10">
          <div
            role="img"
            aria-label={strings.previewAria}
            className="rounded-2xl bg-gradient-to-br from-lagoon-deep to-lagoon p-5 text-white"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold tracking-wide text-teal-100/80 uppercase">
                {SITE_STRINGS[language].nav.studio}
              </p>
              <p className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
                {strings.mockBadge}
              </p>
            </div>
            <div className="mt-4 rounded-xl bg-white/10 p-4 text-center">
              <p className="text-[11px] font-medium tracking-wide text-teal-100/70 uppercase">
                {strings.wordLabel}
              </p>
              <p className="mt-1 text-2xl font-bold">{MOCK_WORD[language]}</p>
              <div className="mt-3 text-left">
                <div className="flex items-center justify-between text-[11px] font-medium text-teal-100/80">
                  <span>{strings.confidenceLabel}</span>
                  <span>{MOCK_CONFIDENCE}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full rounded-full bg-white"
                    style={{ width: `${MOCK_CONFIDENCE}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
              <p className="flex-1 truncate text-sm text-slate-700">
                {MOCK_MESSAGE[language]}{" "}
                <span aria-hidden="true" className="text-slate-400">
                  |
                </span>
              </p>
              <span className="shrink-0 rounded-lg bg-lagoon px-2.5 py-1 text-[11px] font-semibold text-white">
                {strings.mockAppend}
              </span>
            </div>
          </div>
          <div className="mt-5">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {strings.vocabTitle}
            </p>
            <ul aria-label={strings.vocabTitle} className="mt-2 flex flex-wrap gap-2">
              {exampleWords.map((word) => (
                <li
                  key={word}
                  className="rounded-full bg-mint px-3 py-1 text-xs font-medium text-lagoon-deep"
                >
                  {word}
                </li>
              ))}
            </ul>
          </div>
          <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 text-center">
            <div>
              <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                {strings.wordsLabel}
              </dt>
              <dd className="text-lg font-bold text-lagoon-deep">32</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                {strings.interfaceLabel}
              </dt>
              <dd className="text-lg font-bold text-lagoon-deep">ID + EN</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                {strings.inputLabel}
              </dt>
              <dd className="text-lg font-bold text-lagoon-deep">{strings.webcamValue}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
