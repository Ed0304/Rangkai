"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import type { StudioStrings } from "@/lib/studio-strings";
import {
  TelegramApiError,
  getTelegramStatus,
  pairTelegram,
  sendTelegram,
  unlinkTelegram,
} from "@/lib/telegram";

type LinkState = "loading" | "linked" | "unlinked" | "error";
type SendState = "idle" | "sending" | "delivered" | "failed";

interface TelegramPanelProps {
  strings: StudioStrings["telegram"];
  user: User | null;
  message: string;
}

// Telegram connection + confirmed-send panel for the Studio. Pairing runs
// through a single-use deep link; sending only fires on an explicit click,
// never automatically, and the button stays disabled while a send is in
// flight so double clicks cannot duplicate delivery. Mounted keyed by
// account UID (see StudioView), so each user gets fresh state and no link
// status ever flashes across accounts.
export default function TelegramPanel({ strings, user, message }: TelegramPanelProps) {
  const [linkState, setLinkState] = useState<LinkState>(user === null ? "unlinked" : "loading");
  const [pairing, setPairing] = useState<{ deepLink: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sendState, setSendState] = useState<SendState>("idle");
  const [error, setError] = useState<string | null>(null);
  const signedOut = user === null;
  const getToken = () => (user as User).getIdToken();

  function loadStatus() {
    if (user === null) {
      setLinkState("unlinked");
      return;
    }
    setLinkState("loading");
    setError(null);
    getTelegramStatus(getToken).then(
      (status) => {
        setLinkState(status.linked ? "linked" : "unlinked");
        if (status.linked) setPairing(null);
      },
      (err: unknown) => {
        setLinkState("error");
        setError(err instanceof TelegramApiError ? err.message : "Request failed.");
      },
    );
  }

  useEffect(() => {
    // State only settles from async request callbacks, never synchronously
    // in the effect (same pattern as UserMessageHistory).
    if (user === null) return;
    getTelegramStatus(getToken).then(
      (status) => {
        setLinkState(status.linked ? "linked" : "unlinked");
        if (status.linked) setPairing(null);
      },
      (err: unknown) => {
        setLinkState("error");
        setError(err instanceof TelegramApiError ? err.message : "Request failed.");
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mounted keyed by account; check-again button refetches.
  }, []);

  async function handleConnect() {
    if (user === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      const link = await pairTelegram(getToken);
      setPairing({ deepLink: link.deepLink });
    } catch (err) {
      setError(err instanceof TelegramApiError ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnlink() {
    if (user === null || busy) return;
    setBusy(true);
    setError(null);
    try {
      await unlinkTelegram(getToken);
      setPairing(null);
      setSendState("idle");
      setLinkState("unlinked");
    } catch (err) {
      setError(err instanceof TelegramApiError ? err.message : "Request failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSend() {
    if (user === null || sendState === "sending") return;
    if (message.trim().length === 0 || linkState !== "linked") return;
    setSendState("sending");
    setError(null);
    try {
      const result = await sendTelegram(message, getToken);
      setSendState(result.status === "delivered" ? "delivered" : "failed");
    } catch {
      setSendState("failed");
      setError(strings.failed);
    }
  }

  const canSend =
    !signedOut && linkState === "linked" && message.trim().length > 0 && sendState !== "sending";

  return (
    <section aria-label={strings.title} className="rounded-3xl border border-ink/10 bg-white p-4 shadow-soft">
      <h2 className="text-caption font-semibold uppercase tracking-wide text-ink/60">{strings.title}</h2>
      <p className="mt-1 text-body text-ink/70">{strings.guide}</p>

      {signedOut ? (
        <p className="mt-3 text-body text-ink/70">{strings.signInRequired}</p>
      ) : linkState === "loading" ? (
        <p role="status" className="mt-3 text-body text-ink/60">
          {strings.connecting}
        </p>
      ) : linkState === "linked" ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lagoon/10 px-3 py-1 text-caption font-semibold text-lagoon">
            <span aria-hidden className="h-2 w-2 rounded-full bg-lagoon" />
            {strings.connected}
          </span>
          <button
            type="button"
            onClick={() => void handleUnlink()}
            disabled={busy}
            className="rounded-2xl border border-ink/15 px-3 py-1.5 text-caption font-semibold text-ink/70 transition hover:border-ink/30 disabled:opacity-50"
          >
            {busy ? strings.unlinking : strings.unlink}
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {pairing === null ? (
            <button
              type="button"
              onClick={() => void handleConnect()}
              disabled={busy || linkState === "error"}
              className="rounded-2xl bg-lagoon px-4 py-2 text-body font-semibold text-white transition hover:bg-lagoon/90 disabled:opacity-50"
            >
              {busy ? strings.connecting : strings.connect}
            </button>
          ) : (
            <>
              <a
                href={pairing.deepLink}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-2xl bg-lagoon px-4 py-2 text-body font-semibold text-white transition hover:bg-lagoon/90"
              >
                {strings.openTelegram}
              </a>
              <p className="text-caption text-ink/60">{strings.pairingHint}</p>
              <button
                type="button"
                onClick={() => void loadStatus()}
                className="rounded-2xl border border-ink/15 px-3 py-1.5 text-caption font-semibold text-ink/70 transition hover:border-ink/30"
              >
                {strings.checkAgain}
              </button>
            </>
          )}
          {linkState === "error" && (
            <button
              type="button"
              onClick={() => void loadStatus()}
              className="rounded-2xl border border-ink/15 px-3 py-1.5 text-caption font-semibold text-ink/70 transition hover:border-ink/30"
            >
              {strings.retry}
            </button>
          )}
        </div>
      )}

      <div className="mt-4 border-t border-ink/10 pt-3">
        {linkState === "linked" && !signedOut ? (
          <>
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={!canSend}
              className="rounded-2xl bg-lagoon px-4 py-2 text-body font-semibold text-white transition hover:bg-lagoon/90 disabled:opacity-50"
            >
              {sendState === "sending" ? strings.sending : strings.confirmSend}
            </button>
            {sendState === "delivered" && (
              <p role="status" className="mt-2 text-body font-semibold text-lagoon">
                {strings.delivered}
              </p>
            )}
            {sendState === "failed" && (
              <p role="alert" className="mt-2 text-body font-semibold text-berry">
                {error ?? strings.failed}
              </p>
            )}
          </>
        ) : (
          !signedOut && <p className="text-caption text-ink/60">{strings.notLinkedHint}</p>
        )}
      </div>

      {error !== null && sendState !== "failed" && (
        <p role="alert" className="mt-2 text-body text-berry">
          {error}
        </p>
      )}
    </section>
  );
}
