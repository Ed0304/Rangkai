"use client";

import Link from "next/link";
import ReferencePlayer from "@/components/references/reference-player";
import { STUDIO_PATH } from "@/data/navigation";
import { GESTURES, gestureWord } from "@/data/gestures";
import { SITE_STRINGS } from "@/lib/site-strings";
import { useLanguage } from "@/components/language-provider";

// Gesture dictionary reference. Lists the full 32-word model vocabulary in
// label order (0-31) from the canonical gesture list, which matches
// rangkai-ai/dataset/labels.json and the reference videos index.html order.
// Each card plays the team member's recorded reference clip for that word,
// streamed from the Express API (local files; unavailable offline from it).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function ReferencesPage() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].references;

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
          {GESTURES.map((gesture) => {
            const word = gestureWord(gesture, language);
            return (
              <li
                key={gesture.label}
                className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-sm"
              >
                <span
                  aria-hidden="true"
                  className="grid size-12 place-items-center rounded-2xl bg-mint text-xl font-bold text-lagoon-deep"
                >
                  {gesture.label + 1}
                </span>
                <p className="mt-3 text-lg font-semibold text-slate-900">{word}</p>
                <ReferencePlayer
                  src={`${API_URL}/api/reference-videos/${gesture.label}`}
                  mediaLabel={word}
                  playLabel={strings.play}
                  pauseLabel={strings.pause}
                  seekLabel={strings.seek}
                  unavailableLabel={strings.unavailable}
                />
                <Link
                  href={STUDIO_PATH}
                  className="mt-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-lagoon underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
                >
                  {strings.tryInStudio}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
