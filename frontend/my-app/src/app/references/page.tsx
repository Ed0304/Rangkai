"use client";

import Link from "next/link";
import { STUDIO_PATH } from "@/data/navigation";
import { SITE_STRINGS } from "@/lib/site-strings";
import { MOCK_WORDS_BY_LANGUAGE } from "@/mocks/prediction";
import { useLanguage } from "@/components/language-provider";

// Gesture dictionary reference. Only the 8 confirmed example words are
// listed — the remaining 24 starter words are explicit numbered placeholders
// added once confirmed, never invented. The localized mock list is reused
// as the word list only (no fake inference).
const TOTAL_STARTER_WORDS = 32;

export default function ReferencesPage() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].references;
  const exampleWords = MOCK_WORDS_BY_LANGUAGE[language];
  const pendingWords = Array.from(
    { length: TOTAL_STARTER_WORDS - exampleWords.length },
    (_, index) => exampleWords.length + index + 1,
  );

  return (
    <div className="bg-cloud">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <h1 className="text-center text-3xl font-bold tracking-tight text-slate-900">
          {strings.title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
          {strings.intro}
        </p>
        <p className="mx-auto mt-4 w-fit rounded-full border border-lagoon/20 bg-mint/50 px-4 py-1 text-xs font-semibold tracking-wide text-lagoon-deep uppercase">
          {strings.countNote}
        </p>

        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {exampleWords.map((word) => (
            <li
              key={word}
              className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm"
            >
              <span
                aria-hidden="true"
                className="grid size-12 place-items-center rounded-2xl bg-mint text-xl font-bold text-lagoon-deep"
              >
                {word.charAt(0)}
              </span>
              <p className="mt-3 text-lg font-semibold text-slate-900">{word}</p>
              <Link
                href={STUDIO_PATH}
                className="mt-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-lagoon underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
              >
                {strings.tryInStudio}
              </Link>
            </li>
          ))}
        </ul>

        <ul
          aria-label={strings.countNote}
          className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {pendingWords.map((n) => (
            <li
              key={n}
              className="flex flex-col items-center rounded-3xl border border-dashed border-slate-300 bg-white/60 p-6 text-center"
            >
              <span
                aria-hidden="true"
                className="grid size-12 place-items-center rounded-2xl bg-slate-100 text-xl font-bold text-slate-400"
              >
                {n}
              </span>
              <p className="mt-3 text-lg font-semibold text-slate-500">
                {strings.placeholderWord(n)}
              </p>
              <p className="mt-1 text-xs text-slate-400">{strings.comingSoon}</p>
            </li>
          ))}
        </ul>

        <p className="mx-auto mt-8 max-w-xl rounded-2xl border border-dashed border-lagoon/30 bg-white px-5 py-4 text-center text-sm text-slate-600">
          {strings.moreSoon}
        </p>
      </div>
    </div>
  );
}
