"use client";

import type { Language } from "@/lib/studio-strings";
import { SITE_STRINGS } from "@/lib/site-strings";
import { useLanguage } from "@/components/language-provider";

const OPTIONS: { value: Language; label: string }[] = [
  { value: "en", label: "EN" },
  { value: "id", label: "ID" },
];

export default function LanguageToggle() {
  const { language, setLanguage } = useLanguage();
  const strings = SITE_STRINGS[language];

  return (
    <div
      role="group"
      aria-label={strings.toggle.label}
      className="inline-flex rounded-xl border border-lagoon/25 bg-white p-1"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => setLanguage(option.value)}
          aria-pressed={language === option.value}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon ${
            language === option.value
              ? "bg-lagoon text-white"
              : "text-slate-600 hover:bg-mint/60 hover:text-lagoon-deep"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
