import Link from "next/link";
import { STUDIO_PATH } from "@/data/navigation";

const EXAMPLE_WORDS = [
  "Saya",
  "Makan",
  "Belajar",
  "Air",
  "Maaf",
  "Terima Kasih",
  "Rumah",
  "Keluarga",
];

export default function Hero() {
  return (
    <section className="bg-gradient-to-b from-mint/70 via-cloud to-cloud">
      <div className="mx-auto grid max-w-5xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
        <div>
          <p className="inline-flex items-center rounded-full border border-lagoon/20 bg-white/70 px-3 py-1 text-xs font-semibold tracking-wide text-lagoon-deep uppercase">
            BISINDO gesture recognition
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Rangkai
            <span className="mt-2 block text-2xl font-semibold text-lagoon sm:text-3xl">
              From Sign to Text
            </span>
          </h1>
          <p className="mt-4 max-w-lg leading-relaxed text-slate-600">
            Record a short BISINDO gesture with your webcam, review the
            recognized word, and build your message — a sign-based text input
            for more accessible digital communication.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={STUDIO_PATH}
              className="rounded-xl bg-lagoon px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              Open Translation Studio
            </Link>
            <Link
              href="#how-it-works"
              className="rounded-xl border border-lagoon/25 bg-white/70 px-5 py-3 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              How it works
            </Link>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            The Translation Studio screen arrives in the next phase.
          </p>
        </div>

        <div
          role="img"
          aria-label="Illustration of the Translation Studio camera view"
          className="rounded-3xl border border-lagoon/15 bg-white p-6 shadow-lg shadow-lagoon/10"
        >
          <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-2xl bg-gradient-to-br from-lagoon-deep to-lagoon text-white">
            <svg
              aria-hidden="true"
              className="size-10 opacity-90"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z"
              />
            </svg>
            <p className="text-sm font-medium">Camera preview</p>
            <p className="px-6 text-center text-xs text-teal-100/80">
              Your recorded gesture appears here in the Translation Studio.
            </p>
          </div>
          <div className="mt-5">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Example vocabulary
            </p>
            <ul aria-label="Example vocabulary" className="mt-2 flex flex-wrap gap-2">
              {EXAMPLE_WORDS.map((word) => (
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
                Words
              </dt>
              <dd className="text-lg font-bold text-lagoon-deep">32</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                Interface
              </dt>
              <dd className="text-lg font-bold text-lagoon-deep">ID + EN</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">
                Input
              </dt>
              <dd className="text-lg font-bold text-lagoon-deep">Webcam</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
