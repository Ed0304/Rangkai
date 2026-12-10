"use client";

import { SITE_STRINGS } from "@/lib/site-strings";
import { useLanguage } from "@/components/language-provider";

export default function InstructionsPage() {
  const { language } = useLanguage();
  const strings = SITE_STRINGS[language].instructions;

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center justify-center gap-4 px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold text-slate-900">{strings.title}</h1>
      {strings.body.map((paragraph) => (
        <p key={paragraph.slice(0, 24)} className="text-center text-lg text-slate-600">
          {paragraph}
        </p>
      ))}
    </div>
  );
}
