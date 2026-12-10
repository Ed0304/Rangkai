"use client";

import { FirebaseError } from "firebase/app";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SiteStrings } from "@/lib/site-strings";
import { SITE_STRINGS } from "@/lib/site-strings";
import { useAuth } from "@/components/auth/auth-provider";
import { useLanguage } from "@/components/language-provider";

interface AuthFormProps {
  mode: "login" | "register";
}

function friendlyMessage(err: unknown, strings: SiteStrings["auth"]): string {
  if (err instanceof FirebaseError) {
    switch (err.code) {
      case "auth/email-already-in-use":
        return strings.emailInUse;
      case "auth/invalid-credential":
      case "auth/wrong-password":
      case "auth/user-not-found":
        return strings.invalidCredential;
      case "auth/invalid-email":
        return strings.invalidEmail;
      case "auth/weak-password":
        return strings.weakPassword;
      case "auth/operation-not-allowed":
        return strings.notAllowed;
      case "auth/too-many-requests":
        return strings.tooMany;
      case "auth/network-request-failed":
        return strings.networkError;
      default:
        return err.message;
    }
  }
  return err instanceof Error ? err.message : strings.fallbackError;
}

export default function AuthForm({ mode }: AuthFormProps) {
  const { signIn, signUp, configError } = useAuth();
  const { language } = useLanguage();
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strings = SITE_STRINGS[language].auth;
  const title = mode === "login" ? strings.loginTitle : strings.registerTitle;
  const submitLabel = mode === "login" ? strings.loginSubmit : strings.registerSubmit;
  const switchPrompt =
    mode === "login" ? strings.switchToRegisterPrompt : strings.switchToLoginPrompt;
  const switchHref = mode === "login" ? "/register" : "/login";
  const switchLabel =
    mode === "login" ? strings.switchToRegisterLabel : strings.switchToLoginLabel;
  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-cloud px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-lagoon focus:ring-2 focus:ring-lagoon/30 focus:outline-none";

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const trimmedUsername = username.trim();
    if (mode === "register" && trimmedUsername.length < 3) {
      setError(strings.usernameTooShort);
      return;
    }
    setSubmitting(true);
    try {
      if (mode === "login") {
        await signIn(email.trim(), password);
      } else {
        await signUp(email.trim(), password, trimmedUsername);
      }
      router.push("/profile");
    } catch (err) {
      setError(friendlyMessage(err, strings));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-cloud">
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm"
        >
          <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900">
            {title}
          </h1>

          {configError !== null && (
            <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
              {configError}
            </p>
          )}
          {error !== null && (
            <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
              {error}
            </p>
          )}

          {mode === "register" && (
            <>
              <label htmlFor="register-username" className="mt-6 block text-sm font-medium text-slate-700">
                {strings.usernameLabel}
              </label>
              <input
                id="register-username"
                type="text"
                required
                minLength={3}
                maxLength={24}
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={strings.usernamePlaceholder}
                className={`${inputClass} mt-1`}
              />
            </>
          )}

          <label htmlFor={`${mode}-email`} className="mt-4 block text-sm font-medium text-slate-700">
            {strings.emailLabel}
          </label>
          <input
            id={`${mode}-email`}
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={strings.emailPlaceholder}
            className={`${inputClass} mt-1`}
          />

          <label htmlFor={`${mode}-password`} className="mt-4 block text-sm font-medium text-slate-700">
            {strings.passwordLabel}
          </label>
          <input
            id={`${mode}-password`}
            type="password"
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={strings.passwordPlaceholder}
            className={`${inputClass} mt-1`}
          />

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-xl bg-lagoon px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? strings.submitting : submitLabel}
          </button>

          <p className="mt-4 text-center text-sm text-slate-600">
            {switchPrompt}{" "}
            <Link href={switchHref} className="font-semibold text-lagoon hover:underline">
              {switchLabel}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
