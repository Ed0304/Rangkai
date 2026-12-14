"use client";

import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import type { SavedMessage } from "@/lib/messages";
import { deleteMessage, listMessages } from "@/lib/messages";
import type { StudioStrings } from "@/lib/studio-strings";

export type HistoryStatus = "idle" | "loading" | "done" | "error";

interface MessageHistoryProps {
  strings: StudioStrings;
  status: HistoryStatus;
  items: SavedMessage[];
  deletingId: string | null;
  onRetry: () => void;
  onDelete: (id: string) => void;
}

export function UserMessageHistory({
  strings,
  user,
  refreshKey,
}: {
  strings: StudioStrings;
  user: User;
  refreshKey: number;
}) {
  const getToken = () => user.getIdToken();
  // Mounted keyed by account UID, so each user gets fresh state and no
  // history ever flashes across accounts. State only settles from async
  // request callbacks, never synchronously in the effect.
  const [items, setItems] = useState<SavedMessage[]>([]);
  const [status, setStatus] = useState<HistoryStatus>("loading");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listMessages(getToken).then(
      (loaded) => {
        if (cancelled) return;
        setItems(loaded);
        setStatus("done");
      },
      () => {
        if (cancelled) return;
        setStatus("error");
      },
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getToken is stable per mount; refreshKey drives refetch.
  }, [refreshKey]);

  async function handleRetry() {
    setStatus("loading");
    try {
      setItems(await listMessages(getToken));
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  async function handleDelete(id: string) {
    if (deletingId !== null) return;
    setDeletingId(id);
    try {
      await deleteMessage(id, getToken);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setStatus("error");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <MessageHistory
      strings={strings}
      status={status}
      items={items}
      deletingId={deletingId}
      onRetry={handleRetry}
      onDelete={handleDelete}
    />
  );
}

export default function MessageHistory({
  strings,
  status,
  items,
  deletingId,
  onRetry,
  onDelete,
}: MessageHistoryProps) {
  return (
    <section
      aria-label={strings.messages.historyTitle}
      className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-sm font-semibold tracking-wide text-slate-700 uppercase">
        {strings.messages.historyTitle}
      </h2>
      {status === "loading" && (
        <p className="mt-3 text-sm text-slate-500" role="status">
          {strings.messages.historyLoading}
        </p>
      )}
      {status === "error" && (
        <div className="mt-3">
          <p className="text-sm text-red-600" role="alert">
            {strings.messages.historyFailed}
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-lagoon-deep transition-colors hover:bg-cloud focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
          >
            {strings.messages.retry}
          </button>
        </div>
      )}
      {status === "done" && items.length === 0 && (
        <p className="mt-3 text-sm text-slate-500">{strings.messages.historyEmpty}</p>
      )}
      {status === "done" && items.length > 0 && (
        <ul className="mt-3 space-y-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 rounded-xl bg-cloud px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 wrap-break-word">
                  {item.text}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                disabled={deletingId === item.id}
                onClick={() => {
                  if (window.confirm(strings.messages.confirmDelete)) {
                    onDelete(item.id);
                  }
                }}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {strings.messages.delete}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
