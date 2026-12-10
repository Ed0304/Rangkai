"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV_LINKS } from "@/data/navigation";
import { SITE_STRINGS } from "@/lib/site-strings";
import { useAuth } from "@/components/auth/auth-provider";
import { useLanguage } from "@/components/language-provider";
import LanguageToggle from "@/components/language-toggle";

function isActive(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function Header() {
  const { user, loading, signOutUser } = useAuth();
  const { language } = useLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const strings = SITE_STRINGS[language];
  const isLoggedIn = user !== null;

  return (
    <header className="sticky top-0 z-50 border-b border-lagoon-deep/10 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
          aria-label={strings.header.homeAria}
        >
          <span
            aria-hidden="true"
            className="grid size-9 place-items-center rounded-xl bg-lagoon text-lg font-bold text-white"
          >
            R
          </span>
          <span className="leading-tight">
            <span className="block font-semibold text-lagoon-deep">
              Rangkai
            </span>
            <span className="block text-xs text-slate-500">
              From Sign to Text
            </span>
          </span>
        </Link>

        <nav aria-label={strings.header.primaryNavAria} className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon ${
                isActive(pathname, link.href)
                  ? "bg-mint text-lagoon-deep"
                  : "text-slate-600 hover:bg-slate-100 hover:text-lagoon-deep"
              }`}
            >
              {strings.nav[link.labelKey]}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            <LanguageToggle />
            {loading ? (
              <span aria-hidden="true" className="h-9 w-36 animate-pulse rounded-xl bg-slate-100" />
            ) : isLoggedIn ? (
              <>
                <Link
                  href="/profile"
                  aria-current={isActive(pathname, "/profile") ? "page" : undefined}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon ${
                    isActive(pathname, "/profile")
                      ? "bg-mint text-lagoon-deep"
                      : "text-slate-600 hover:bg-slate-100 hover:text-lagoon-deep"
                  }`}
                >
                  {strings.header.profile}
                </Link>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="rounded-xl border border-lagoon/25 bg-white px-4 py-2 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
                >
                  {strings.header.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
                >
                  {strings.header.login}
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-lagoon px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
                >
                  {strings.header.register}
                </Link>
              </>
            )}
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-lagoon-deep hover:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? strings.header.closeMenu : strings.header.openMenu}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <svg
                aria-hidden="true"
                className="size-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                className="size-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label={strings.header.mobileNavAria}
          className="border-t border-lagoon-deep/10 bg-white/95 px-4 py-2 backdrop-blur-md sm:px-6 md:hidden"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? "page" : undefined}
              onClick={() => setMenuOpen(false)}
              className={`block rounded-lg px-3 py-2.5 text-sm font-medium ${
                isActive(pathname, link.href)
                  ? "bg-mint text-lagoon-deep"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {strings.nav[link.labelKey]}
            </Link>
          ))}
          <div className="mt-2 flex gap-2 border-t border-lagoon-deep/10 pt-3 pb-1">
            {isLoggedIn ? (
              <>
                <Link
                  href="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-xl border border-lagoon/25 bg-white px-4 py-2.5 text-center text-sm font-semibold text-lagoon-deep"
                >
                  {strings.header.profile}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    void signOutUser();
                    setMenuOpen(false);
                  }}
                  className="flex-1 rounded-xl bg-mint px-4 py-2.5 text-sm font-semibold text-lagoon-deep"
                >
                  {strings.header.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-xl border border-lagoon/25 bg-white px-4 py-2.5 text-center text-sm font-semibold text-lagoon-deep"
                >
                  {strings.header.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMenuOpen(false)}
                  className="flex-1 rounded-xl bg-lagoon px-4 py-2.5 text-center text-sm font-semibold text-white"
                >
                  {strings.header.register}
                </Link>
              </>
            )}
          </div>
          <div className="flex justify-center pt-2 pb-2">
            <LanguageToggle />
          </div>
        </nav>
      )}
    </header>
  );
}
