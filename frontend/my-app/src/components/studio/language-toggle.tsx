"use client";

import type { Language, StudioStrings } from "@/lib/studio-strings";

interface LanguageToggleProps {
  language: Language;
  strings: StudioStrings;
  onChange: (language: Language) => void;
}

const OPTIONS: { value: Language; label: string }[] = [
  { value: "en", label: "EN" },
  { value: "id", label: "ID" },
];

export default function LanguageToggle({ language, strings, onChange }: LanguageToggleProps) {
  return (
    <div
      role="group"
      aria-label={strings.language.label}
      className="inline-flex rounded-xl border border-lagoon/25 bg-white p-1"
    >
      {OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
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
