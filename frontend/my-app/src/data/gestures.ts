import type { Language } from "@/lib/studio-strings";

// Canonical 32-gesture model vocabulary in label order (0-31), matching
// rangkai-ai/dataset/labels.json and the reference videos index.html gesture
// order. Source of truth for the references page; demo mocks stay in
// src/mocks and must never be edited to match this list.
export interface Gesture {
  label: number;
  id: string;
  en: string;
}

export const GESTURES: Gesture[] = [
  { label: 0, id: "Air", en: "Water" },
  { label: 1, id: "Belajar", en: "Learn" },
  { label: 2, id: "Cari", en: "Search" },
  { label: 3, id: "Hari", en: "Day" },
  { label: 4, id: "Ingat", en: "Remember" },
  { label: 5, id: "Lagi", en: "Again" },
  { label: 6, id: "Maaf", en: "Sorry" },
  { label: 7, id: "Makan", en: "Eat" },
  { label: 8, id: "Motor", en: "Motorcycle" },
  { label: 9, id: "Saya", en: "I" },
  { label: 10, id: "Terima kasih", en: "Thank you" },
  { label: 11, id: "Tuli", en: "Deaf" },
  { label: 12, id: "Apa", en: "What" },
  { label: 13, id: "Siapa", en: "Who" },
  { label: 14, id: "Kapan", en: "When" },
  { label: 15, id: "Di mana", en: "Where" },
  { label: 16, id: "Mengapa", en: "Why" },
  { label: 17, id: "Bagaimana", en: "How" },
  { label: 18, id: "Merah", en: "Red" },
  { label: 19, id: "Kuning", en: "Yellow" },
  { label: 20, id: "Hijau", en: "Green" },
  { label: 21, id: "Hitam", en: "Black" },
  { label: 22, id: "Dengar", en: "Hear" },
  { label: 23, id: "Berangkat", en: "Depart" },
  { label: 24, id: "Datang", en: "Come" },
  { label: 25, id: "Teman", en: "Friend" },
  { label: 26, id: "Keluarga", en: "Family" },
  { label: 27, id: "Rumah", en: "House" },
  { label: 28, id: "Pagi", en: "Morning" },
  { label: 29, id: "Siang", en: "Noon" },
  { label: 30, id: "Sore", en: "Afternoon" },
  { label: 31, id: "Malam", en: "Night" },
];

export function gestureWord(gesture: Gesture, language: Language): string {
  return language === "en" ? gesture.en : gesture.id;
}
