import Link from "next/link";
import { STUDIO_PATH } from "@/data/navigation";

export default function FinalCta() {
  return (
    <section aria-labelledby="get-started-heading" className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl bg-lagoon-deep px-6 py-12 text-center shadow-lg sm:px-12">
          <h2
            id="get-started-heading"
            className="text-2xl font-bold tracking-tight text-white sm:text-3xl"
          >
            Ready to sign your first message?
          </h2>
          <p className="mx-auto mt-3 max-w-md text-teal-100/85">
            Open the Translation Studio, record a gesture, and watch it become
            text.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href={STUDIO_PATH}
              className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-mint focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Open Translation Studio
            </Link>
            <Link
              href="/instructions"
              className="rounded-xl border border-white/30 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Read the guide first
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
