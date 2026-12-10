import Link from "next/link";
import { NAV_LINKS } from "@/data/navigation";

export default function Footer() {
  return (
    <footer className="bg-lagoon-deep text-teal-50">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="text-lg font-semibold">Rangkai</p>
          <p className="mt-1 text-sm text-teal-100/80">From Sign to Text</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-teal-100/80">
            Rangkai recognizes isolated BISINDO vocabulary through your webcam
            and turns it into editable text. It is an additional communication
            option, not a replacement for sign language interpreters.
          </p>
        </div>
        <nav aria-label="Footer">
          <p className="text-sm font-semibold tracking-wide text-teal-100/70 uppercase">
            Explore
          </p>
          <ul className="mt-3 space-y-2">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded text-sm text-teal-50/90 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-5xl px-4 py-4 text-xs text-teal-100/70 sm:px-6">
          © Rangkai. Built for accessible digital communication.
        </p>
      </div>
    </footer>
  );
}
