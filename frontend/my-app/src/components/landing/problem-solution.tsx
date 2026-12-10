export default function ProblemSolution() {
  return (
    <section aria-labelledby="why-rangkai" className="bg-white">
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <h2
          id="why-rangkai"
          className="text-center text-3xl font-bold tracking-tight text-slate-900"
        >
          Why Rangkai?
        </h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <article className="rounded-3xl border border-slate-200 bg-cloud p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-slate-900">
              The problem
            </h3>
            <p className="mt-2 leading-relaxed text-slate-600">
              Most messaging apps are built around typing and voice. For people
              who primarily use sign language, that can make everyday digital
              communication harder than it should be.
            </p>
          </article>
          <article className="rounded-3xl border border-lagoon/15 bg-mint/40 p-6 sm:p-8">
            <h3 className="text-lg font-semibold text-lagoon-deep">
              Our approach
            </h3>
            <p className="mt-2 leading-relaxed text-slate-700">
              Rangkai adds a sign-based text input: record a short BISINDO
              gesture with your webcam, review the recognized word, and append
              it to your message — alongside typing, not instead of it.
            </p>
          </article>
        </div>
        <p className="mx-auto mt-6 max-w-3xl rounded-2xl border border-lagoon/15 bg-white px-5 py-4 text-center text-sm leading-relaxed text-slate-600 shadow-sm">
          <strong className="font-semibold text-lagoon-deep">
            Honest scope:
          </strong>{" "}
          Rangkai recognizes isolated vocabulary — 32 starter words — not
          continuous signing or full BISINDO grammar.
        </p>
      </div>
    </section>
  );
}
