import { existsSync } from "node:fs";
import dotenv from "dotenv";
import { applicationDefault, initializeApp } from "firebase-admin/app";
import { Firestore, getFirestore } from "firebase-admin/firestore";

// Load .env here, not just in index.ts: ES imports evaluate before any
// statement in index.ts runs, so this module must ensure env is loaded
// itself. Harmless if index.ts already called config() (no overrides).
dotenv.config();

// Initializes the Firebase Admin SDK once and exports the Firestore client.
// Credentials come from the GOOGLE_APPLICATION_CREDENTIALS env var, which must
// point at a service account JSON file. Set it in .env (see .env.example).
function createDb(): Firestore {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) {
    throw new Error(
      "Missing GOOGLE_APPLICATION_CREDENTIALS. Set it in .env to the path of " +
        "your Firebase service account JSON file (see .env.example).",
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
