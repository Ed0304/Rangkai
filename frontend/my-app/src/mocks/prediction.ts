// Clearly labelled mock prediction for Studio UI development only.
// This is NOT model inference. The future real client lives in
// src/lib/predictions.ts (predictViaApi).
import type { Prediction } from "@/lib/predictions";

const MOCK_WORDS = [
  "Saya",
  "Makan",
  "Belajar",
  "Air",
  "Maaf",
  "Terima Kasih",
  "Rumah",
  "Keluarga",
];

const MOCK_DELAY_MS = 900;

function randomConfidence(): number {
  return Math.round((0.72 + Math.random() * 0.26) * 100) / 100;
}

/** Simulates an async prediction call. Takes no input by design. */
export function predictMock(): Promise<Prediction> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({
        label: MOCK_WORDS[Math.floor(Math.random() * MOCK_WORDS.length)],
        confidence: randomConfidence(),
        mocked: true,
      });
    }, MOCK_DELAY_MS);
  });
}
