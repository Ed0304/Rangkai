import { existsSync } from "node:fs";
import dotenv from "dotenv";
import { applicationDefault, cert, initializeApp } from "firebase-admin/app";
import { Firestore, getFirestore } from "firebase-admin/firestore";

// Load .env here, not just in index.ts: ES imports evaluate before any
// statement in index.ts runs, so this module must ensure env is loaded
// itself. Harmless if index.ts already called config() (no overrides).
dotenv.config();

// Initializes the Firebase Admin SDK once and exports the Firestore client.
// Two credential sources (first match wins):
// 1. FIREBASE_SERVICE_ACCOUNT_JSON — the raw service account JSON, for
//    hosts with no key file (Railway, containers).
// 2. GOOGLE_APPLICATION_CREDENTIALS — path to a service account JSON file,
//    for local development (see .env.example).
function createDb(): Firestore {
  const inlineJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (inlineJson) {
    try {
      initializeApp({ credential: cert(JSON.parse(inlineJson) as Parameters<typeof cert>[0]) });
    } catch {
      throw new Error(
        "Invalid FIREBASE_SERVICE_ACCOUNT_JSON. Paste the complete service " +
          "account JSON object downloaded from the Firebase console " +
          "(Project Settings > Service Accounts).",
      );
    }
    return getFirestore();
  }
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) {
    throw new Error(
      "Missing Firebase credentials. Set FIREBASE_SERVICE_ACCOUNT_JSON or " +
        "GOOGLE_APPLICATION_CREDENTIALS (see .env.example).",
    );
  }
  if (!existsSync(keyPath)) {
    throw new Error(
      `Service account key not found at "${keyPath}". Download it from the ` +
        "Firebase console (Project Settings > Service Accounts) and check the " +
        "GOOGLE_APPLICATION_CREDENTIALS value in .env.",
    );
  }
  initializeApp({ credential: applicationDefault() });
  return getFirestore();
}

// Created at module load so a missing/invalid key fails fast on boot with a
// clear message instead of surfacing later as a confusing Firestore error.
export const db: Firestore = createDb();
