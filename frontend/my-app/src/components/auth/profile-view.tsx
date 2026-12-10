"use client";

import Link from "next/link";
import { useState } from "react";
import { SITE_STRINGS } from "@/lib/site-strings";
import { useAuth } from "@/components/auth/auth-provider";
import { useLanguage } from "@/components/language-provider";

type ApiState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; displayName: string | null; email: string | null }
  | { status: "error"; message: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export default function ProfileView() {
  const { user, profile, loading, configError, signOutUser } = useAuth();
  const { language } = useLanguage();
  const [api, setApi] = useState<ApiState>({ status: "idle" });
  const strings = SITE_STRINGS[language].profile;

  async function testApiConnection() {
    if (user === null) return;
    setApi({ status: "loading" });
    try {
      const token = await user.getIdToken();
      const response = await fetch(`${API_URL}/api/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        setApi({ status: "error", message: strings.badStatus(response.status) });
        return;
      }
      const data = (await response.json()) as {
        displayName: string | null;
        email: string | null;
      };
      setApi({ status: "ok", displayName: data.displayName, email: data.email });
    } catch {
      setApi({ status: "error", message: strings.unreachable(API_URL) });
    }
  }

  return (
    <div className="bg-cloud">
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
          <h1 className="text-center text-2xl font-bold tracking-tight text-slate-900">
            {strings.title}
          </h1>

          {loading && (
            <p className="mt-4 text-center text-sm text-slate-500">
              {strings.loading}
            </p>
          )}

          {!loading && configError !== null && (
            <p role="alert" className="mt-4 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
              {configError}
            </p>
          )}

          {!loading && configError === null && user === null && (
            <div className="mt-4 text-center">
              <p className="text-sm text-slate-600">
                {strings.notSignedIn}
              </p>
              <div className="mt-4 flex flex-col gap-2">
                <Link
                  href="/login"
                  className="rounded-xl bg-lagoon px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
                >
                  {strings.loginLink}
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl border border-lagoon/25 bg-white px-4 py-2.5 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
                >
                  {strings.registerLink}
                </Link>
              </div>
            </div>
          )}

          {!loading && user !== null && profile !== null && (
            <div className="mt-4">
              <dl className="rounded-2xl bg-cloud px-4 py-3 text-sm">
                <div className="flex justify-between gap-4 py-1">
                  <dt className="text-slate-500">{strings.usernameLabel}</dt>
                  <dd className="font-medium break-all text-slate-900">
                    {profile.displayName ?? strings.notSet}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-1">
                  <dt className="text-slate-500">{strings.emailLabel}</dt>
                  <dd className="font-medium break-all text-slate-900">{profile.email}</dd>
                </div>
              </dl>

              <button
                type="button"
                onClick={testApiConnection}
                disabled={api.status === "loading"}
                className="mt-4 w-full rounded-xl border border-lagoon/25 bg-white px-4 py-2.5 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-mint/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-60"
              >
                {api.status === "loading" ? strings.contacting : strings.testConnection}
              </button>
              {api.status === "ok" && (
                <p role="status" className="mt-2 rounded-xl bg-mint/60 px-4 py-2.5 text-sm text-lagoon-deep">
                  {strings.verified(api.displayName ?? api.email ?? strings.notSet)}
                </p>
              )}
              {api.status === "error" && (
                <p role="alert" className="mt-2 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
                  {api.message}
                </p>
              )}

              <button
                type="button"
                onClick={() => void signOutUser()}
                className="mt-2 w-full rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
              >
                {strings.logout}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
