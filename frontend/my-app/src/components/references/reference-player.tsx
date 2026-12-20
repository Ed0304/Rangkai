"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface ReferencePlayerProps {
  src: string;
  mediaLabel: string;
  playLabel: string;
  pauseLabel: string;
  seekLabel: string;
  unavailableLabel: string;
}

// Minimal reference-clip player: play/pause plus seek. The clip is always
// muted — by player settings, with no volume control offered — because the
// recordings carry no meaningful audio.
export default function ReferencePlayer({
  src,
  mediaLabel,
  playLabel,
  pauseLabel,
  seekLabel,
  unavailableLabel,
}: ReferencePlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);

  // Enforce muting imperatively: the JSX muted attribute alone does not
  // reliably apply before playback starts in every browser.
  useEffect(() => {
    const video = videoRef.current;
    if (video !== null) {
      video.muted = true;
      video.defaultMuted = true;
    }
  }, []);

  const toggle = useCallback(() => {
    const video = videoRef.current;
    if (video === null) return;
    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  }, []);

  if (failed) {
    return (
      <p role="alert" className="mt-3 w-full rounded-xl bg-slate-100 px-4 py-6 text-center text-sm text-slate-500">
        {unavailableLabel}
      </p>
    );
  }

  return (
    <div className="mt-3 w-full">
      <video
        ref={videoRef}
        className="max-h-64 w-full rounded-xl bg-black"
        muted
        playsInline
        preload="none"
        src={src}
        aria-label={mediaLabel}
        onClick={toggle}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => setProgress(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onError={() => setFailed(true)}
      />
      <div className="mt-2 flex items-center gap-2">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? pauseLabel : playLabel}
          className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
        >
          <span aria-hidden="true">{playing ? "❚❚" : "▶"}</span>
        </button>
        <input
          type="range"
          min={0}
          max={duration}
          step={0.1}
          value={Number.isFinite(progress) ? progress : 0}
          onChange={(event) => {
            const video = videoRef.current;
            if (video !== null && Number.isFinite(video.duration)) {
              video.currentTime = Number(event.target.value);
            }
          }}
          aria-label={seekLabel}
          className="w-full accent-lagoon"
        />
      </div>
    </div>
  );
}
