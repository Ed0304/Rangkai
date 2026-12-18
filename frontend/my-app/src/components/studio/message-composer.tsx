"use client";

import type { RefObject } from "react";
import type { StudioStrings } from "@/lib/studio-strings";

export type SaveState = "idle" | "saving" | "saved" | "error" | "signedOut";

interface MessageComposerProps {
  strings: StudioStrings;
  message: string;
  onMessageChange: (message: string) => void;
  onClear: () => void;
  canSave: boolean;
  saveState: SaveState;
  onSave: () => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  notice: string | null;
  canUndoAdd: boolean;
  onUndoAdd: () => void;
}

function splitWords(message: string): string[] {
  return message.split(/\s+/).filter((word) => word.length > 0);
}

export default function MessageComposer({
  strings,
  message,
  onMessageChange,
  onClear,
  canSave,
  saveState,
  onSave,
  textareaRef,
  notice,
  canUndoAdd,
  onUndoAdd,
}: MessageComposerProps) {
  const words = splitWords(message);

  function removeWordAt(index: number) {
    onMessageChange(words.filter((_, i) => i !== index).join(" "));
  }

  return (
    <section
      aria-labelledby="composer-heading"
      className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 id="composer-heading" className="text-lg font-semibold text-slate-900">
            {strings.composer.title}
          </h2>
          <p className="mt-1 text-xs text-slate-500">{strings.composer.guide}</p>
        </div>
        <button
          type="button"
          onClick={onClear}
          disabled={message.trim().length === 0}
          className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50"
        >
          {strings.composer.clear}
        </button>
      </div>

      {words.length > 0 ? (
        <ul aria-label={strings.composer.title} className="mt-4 flex flex-wrap gap-2">
          {words.map((word, index) => (
            <li
              key={`${word}-${index}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-mint py-1 pr-1.5 pl-3 text-sm font-medium text-lagoon-deep"
            >
              {word}
              <button
                type="button"
                onClick={() => removeWordAt(index)}
                aria-label={strings.composer.removeWord(word)}
                className="grid size-5 place-items-center rounded-full text-lagoon-deep transition-colors hover:bg-lagoon hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
              >
                <svg
                  aria-hidden="true"
                  className="size-3"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={3}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 text-sm text-slate-500">{strings.composer.empty}</p>
      )}

      <label htmlFor="studio-message" className="sr-only">
        {strings.composer.title}
      </label>
      <textarea
        id="studio-message"
        ref={textareaRef}
        value={message}
        onChange={(event) => onMessageChange(event.target.value)}
        placeholder={strings.composer.placeholder}
        rows={3}
        className="mt-4 w-full resize-y rounded-2xl border border-slate-200 bg-cloud px-4 py-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-lagoon focus:ring-2 focus:ring-lagoon/30 focus:outline-none"
      />
      <p className="mt-2 text-xs text-slate-500">
        {words.length} {strings.composer.words}
      </p>
      {notice !== null && (
        <p className="mt-2 text-sm font-medium text-lagoon-deep" role="status">
          {notice}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onUndoAdd}
          disabled={!canUndoAdd}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50"
        >
          {strings.composer.undoAdd}
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={!canSave}
          className="rounded-xl bg-lagoon px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-lagoon-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saveState === "saving" ? strings.messages.saving : strings.messages.save}
        </button>
        {saveState === "saved" && (
          <p className="text-sm font-medium text-lagoon-deep" role="status">
            {strings.messages.saved}
          </p>
        )}
        {saveState === "error" && (
          <p className="text-sm font-medium text-red-600" role="alert">
            {strings.messages.saveFailed}
          </p>
        )}
        {saveState === "signedOut" && (
          <p className="text-sm text-slate-500">{strings.messages.signInToSave}</p>
        )}
      </div>
    </section>
  );
}
