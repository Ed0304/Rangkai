import { Auth, getAuth } from "firebase/auth";
import { FirebaseApp, getApps, initializeApp } from "firebase/app";

// Firebase client config. These values are public by design (they identify
// the project; they are not secrets), but they still live in environment
// variables instead of source. Copy .env.example to .env.local and fill in
// the values from Firebase console > Project Settings > Your apps.
//
// NOTE: every access below uses a static `process.env.NEXT_PUBLIC_*` reference
// on purpose. Next.js only inlines statically analyzable references into the
// browser bundle; dynamic lookups like `process.env[name]` always read as
// undefined on the client.
function readConfig(): { apiKey?: string; authDomain?: string; projectId?: string; appId?: string } {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };
}

// Pure check so components can derive config state during render.
export function getFirebaseConfigError(): string | null {
  const config = readConfig();
  const missing: string[] = [];
  if (!config.apiKey) missing.push("NEXT_PUBLIC_FIREBASE_API_KEY");
  if (!config.authDomain) missing.push("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN");
  if (!config.projectId) missing.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  if (!config.appId) missing.push("NEXT_PUBLIC_FIREBASE_APP_ID");
  if (missing.length === 0) return null;
  return (
    `Missing Firebase client config: ${missing.join(", ")}. ` +
    "Copy .env.example to .env.local and fill in the values."
  );
}

function createAuth(): Auth {
  const config = readConfig();
  const configError = getFirebaseConfigError();
  if (configError !== null) throw new Error(configError);
  const app: FirebaseApp =
    getApps().length > 0
      ? getApps()[0]
      : initializeApp({
          apiKey: config.apiKey as string,
          authDomain: config.authDomain as string,
          projectId: config.projectId as string,
          appId: config.appId as string,
        });
  return getAuth(app);
}

let cached: Auth | null = null;

// Lazy singleton: pages that never touch auth keep working without Firebase
// configured, and the error surfaces only where auth is actually used.
export function getFirebaseAuth(): Auth {
  if (cached === null) cached = createAuth();
  return cached;
}
