import Link from "next/link";

interface Step {
  title: string;
  description: string;
}

const STEPS: Step[] = [
  {
    title: "Record",
    description:
      "Capture a short gesture clip with your webcam, or upload a video instead.",
  },
  {
    title: "Recognize",
    description:
      "The vision model predicts which of the 32 BISINDO words you signed.",
  },
  {
    title: "Review and edit",
    description:
      "Check the word and its confidence, then append it to your message.",
  },
  {
    title: "Send and save",
    description:
      "Copy your composed message anywhere, and keep it in your history.",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-20 bg-cloud"
    >
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
        <h2
          id="how-it-works-heading"
          className="text-center text-3xl font-bold tracking-tight text-slate-900"
        >
          How it works
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-slate-600">
          Four simple steps from gesture to message.
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <span
                aria-hidden="true"
                className="grid size-9 place-items-center rounded-full bg-lagoon text-sm font-bold text-white"
              >
                {index + 1}
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">
                {step.title}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {step.description}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center">
          <Link
            href="/instructions"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-lagoon underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
          >
            Read the full guide
          </Link>
        </p>
      </div>
    </section>
  );
}
