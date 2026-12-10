// Clearly labelled mock prediction for Studio UI development only.
// This is NOT model inference. The future real client lives in
// src/lib/predictions.ts (predictViaApi).
import type { Prediction } from "@/lib/predictions";
import type { Language } from "@/lib/studio-strings";

// Canonical example vocabulary (Indonesian model labels), index-aligned
// with MOCK_WORDS_EN so each sign keeps the same position in both locales.
export const MOCK_WORDS = [
  "Saya",
  "Makan",
  "Belajar",
  "Air",
  "Maaf",
  "Terima Kasih",
  "Rumah",
  "Keluarga",
];

export const MOCK_WORDS_EN = [
  "I",
  "Eat",
  "Learn",
  "Water",
  "Sorry",
  "Thank You",
  "Home",
  "Family",
];

export const MOCK_WORDS_BY_LANGUAGE: Record<Language, string[]> = {
  en: MOCK_WORDS_EN,
  id: MOCK_WORDS,
};

const MOCK_DELAY_MS = 900;

function randomConfidence(): number {
  return Math.round((0.72 + Math.random() * 0.26) * 100) / 100;
}

/** Simulates an async prediction call. Takes no video input by design. */
export function predictMock(language: Language = "id"): Promise<Prediction> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      const words = MOCK_WORDS_BY_LANGUAGE[language];
      resolve({
        label: words[Math.floor(Math.random() * words.length)],
        confidence: randomConfidence(),
        mocked: true,
      });
    }, MOCK_DELAY_MS);
  });
}
