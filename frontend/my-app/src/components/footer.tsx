"use client";

import Link from "next/link";
import { NAV_LINKS } from "@/data/navigation";
import { SITE_STRINGS } from "@/lib/site-strings";
import { useLanguage } from "@/components/language-provider";

export default function Footer() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language];

  return (
    <footer className="bg-lagoon-deep text-teal-50">
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="text-lg font-semibold">Rangkai</p>
          <p className="mt-1 text-sm text-teal-100/80">From Sign to Text</p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-teal-100/80">
            {strings.footer.scope}
          </p>
        </div>
        <nav aria-label={strings.footer.navAria}>
          <p className="text-sm font-semibold tracking-wide text-teal-100/70 uppercase">
            {strings.footer.explore}
          </p>
          <ul className="mt-3 space-y-2">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="rounded text-sm text-teal-50/90 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
                >
                  {strings.nav[link.labelKey]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/15">
        <p className="mx-auto max-w-5xl px-4 py-4 text-xs text-teal-100/70 sm:px-6">
          {strings.footer.rights}
        </p>
      </div>
    </footer>
  );
}
