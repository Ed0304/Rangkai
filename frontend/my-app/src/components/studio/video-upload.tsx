"use client";

import { useEffect, useRef, useState } from "react";
import type { StudioStrings } from "@/lib/studio-strings";
import type { CapturedVideo } from "./webcam-capture";

interface VideoUploadProps {
  strings: StudioStrings;
  onVideoReady: (video: CapturedVideo | null) => void;
}

const ALLOWED_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const ALLOWED_EXTENSIONS = [".mp4", ".webm", ".mov"];
const MAX_BYTES = 50 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function hasAllowedExtension(name: string): boolean {
  const lower = name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export default function VideoUpload({ strings, onVideoReady }: VideoUploadProps) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);
  const callbacksRef = useRef({ onVideoReady });

  useEffect(() => {
    callbacksRef.current.onVideoReady = onVideoReady;
  });

  useEffect(() => {
    return () => {
      if (previewUrlRef.current !== null) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  function clearSelection() {
    if (previewUrlRef.current !== null) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl(null);
    setFileName(null);
    setFileSize(null);
    if (inputRef.current !== null) inputRef.current.value = "";
    onVideoReady(null);
  }

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;

    const typeOk = file.type === "" || ALLOWED_TYPES.includes(file.type);
    if (!typeOk || !hasAllowedExtension(file.name)) {
      event.target.value = "";
      setError(strings.upload.invalidType);
      return;
    }
    if (file.size > MAX_BYTES) {
      event.target.value = "";
      setError(strings.upload.tooLarge);
      return;
    }

    if (previewUrlRef.current !== null) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    setFileName(file.name);
    setFileSize(file.size);
    callbacksRef.current.onVideoReady({ blob: file, url, name: file.name });
  }

  return (
    <div>
      <label
        htmlFor="studio-video-upload"
        className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-lagoon/30 bg-cloud px-6 py-10 text-center transition-colors hover:border-lagoon hover:bg-mint/40 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-lagoon"
      >
        <svg
          aria-hidden="true"
          className="size-8 text-lagoon"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.5}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z"
          />
        </svg>
        <span className="text-sm font-semibold text-lagoon-deep">
          {strings.upload.choose}
        </span>
        <span className="text-xs text-slate-500">{strings.upload.hint}</span>
      </label>
      <input
        ref={inputRef}
        id="studio-video-upload"
        type="file"
        accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
        onChange={handleChange}
        className="sr-only"
      />

      {error !== null && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {error}
        </p>
      )}

      {previewUrl !== null && fileName !== null && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              {strings.upload.preview}
            </h3>
            <button
              type="button"
              onClick={clearSelection}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              {strings.upload.remove}
            </button>
          </div>
          <p className="mt-2 truncate rounded-xl bg-cloud px-4 py-2.5 text-sm text-slate-700">
            <span className="font-medium">{strings.upload.selected}:</span>{" "}
            {fileName}
            {fileSize !== null && (
              <span className="text-slate-500"> · {formatBytes(fileSize)}</span>
            )}
          </p>
          <video
            src={previewUrl}
            controls
            playsInline
            aria-label={strings.upload.preview}
            className="mt-2 aspect-video w-full rounded-2xl bg-slate-900"
          />
          <p className="mt-2 text-sm font-medium text-lagoon-deep">
            {strings.upload.ready}
          </p>
        </div>
      )}

      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
        <svg
          aria-hidden="true"
          className="size-3.5 shrink-0"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
          />
        </svg>
        {strings.privacyNotice}
      </p>
    </div>
  );
}
