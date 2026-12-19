"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { STUDIO_STRINGS } from "@/lib/studio-strings";
import {
  getGuideSeenServerSnapshot,
  getGuideSeenSnapshot,
  markGuideSeen,
  subscribeGuideSeen,
} from "@/lib/guide-storage";
import { useLanguage } from "@/components/language-provider";
import { useAuth } from "@/components/auth/auth-provider";
import type { Prediction } from "@/lib/predictions";
import { predictViaApi, uploadFilename } from "@/lib/predictions";
import type { InsertedRange } from "@/lib/studio-message";
import {
  canUndoInsertion,
  insertWordAt,
  undoInsertion,
} from "@/lib/studio-message";
import { saveMessage } from "@/lib/messages";
import TelegramPanel from "@/components/studio/telegram-panel";
import type { SaveState } from "@/components/studio/message-composer";
import { UserMessageHistory } from "@/components/studio/message-history";
import type { CapturedVideo } from "@/components/studio/webcam-capture";
import WebcamCapture from "@/components/studio/webcam-capture";
import VideoUpload from "@/components/studio/video-upload";
import type { PredictionStatus } from "@/components/studio/prediction-card";
import PredictionCard from "@/components/studio/prediction-card";
import MessageComposer from "@/components/studio/message-composer";
import StudioGuide from "@/components/studio/studio-guide";
import LiveCapture from "@/components/studio/live-capture";
import LiveStatus from "@/components/studio/live-status";
import type { LiveState } from "@/lib/live-session";
import {
  initialLiveState,
  resetLiveState,
  stepLiveSession,
} from "@/lib/live-session";

type SourceTab = "webcam" | "upload";
type StudioMode = "clip" | "live";

export default function StudioView() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [tab, setTab] = useState<SourceTab>("webcam");
  const [mode, setMode] = useState<StudioMode>("clip");
  // Server snapshot shows the guide; the store re-reads persisted state
  // after hydration with no mismatch (same pattern as the language).
  const guideSeen = useSyncExternalStore(
    subscribeGuideSeen,
    getGuideSeenSnapshot,
    getGuideSeenServerSnapshot,
  );
  const [guideReopened, setGuideReopened] = useState(false);
  const guideOpen = !guideSeen || guideReopened;

  function handleDismissGuide() {
    markGuideSeen();
    setGuideReopened(false);
  }
  const [liveRunning, setLiveRunning] = useState(false);
  const [liveCandidate, setLiveCandidate] = useState<{ word: string; count: number } | null>(null);
  const [liveHolds, setLiveHolds] = useState<string[]>([]);
  const [liveCommitted, setLiveCommitted] = useState<string[]>([]);
  const [liveError, setLiveError] = useState<string | null>(null);
  const liveStateRef = useRef<LiveState>(initialLiveState());
  const liveQueueRef = useRef<Blob[]>([]);
  const livePumpingRef = useRef(false);
  const liveRunningRef = useRef(false);
  const [webcamVideo, setWebcamVideo] = useState<CapturedVideo | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<CapturedVideo | null>(null);
  const [status, setStatus] = useState<PredictionStatus>("idle");
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [message, setMessage] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [historyRefresh, setHistoryRefresh] = useState(0);
  const [lastInsert, setLastInsert] = useState<InsertedRange | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  // Guards accidental double-clicks; deliberate repeats stay allowed.
  const lastAddAt = useRef(0);

  const strings = STUDIO_STRINGS[language];
  const activeVideo = tab === "webcam" ? webcamVideo : uploadedVideo;

  const canSave =
    user !== null &&
    saveState !== "saving" &&
    message.trim().length > 0 &&
    message.trim() !== savedSnapshot;

  async function handleSave() {
    if (!canSave || user === null) return;
    const currentUser = user;
    const text = message.trim();
    setSaveState("saving");
    try {
      const saved = await saveMessage(text, () => currentUser.getIdToken());
      setSavedSnapshot(saved.text.trim());
      setSaveState("saved");
      setHistoryRefresh((key) => key + 1);
    } catch {
      setSaveState("error");
    }
  }

  function handleMessageChange(value: string) {
    setMessage(value);
    setNotice(null);
    // Any edit after a save re-arms the button; unchanged text stays saved.
    if (saveState === "saved" && value.trim() !== savedSnapshot) {
      setSaveState("idle");
    }
    if (saveState === "error") {
      setSaveState("idle");
    }
  }

  function handleVideoReady(setter: (video: CapturedVideo | null) => void) {
    return (video: CapturedVideo | null) => {
      setter(video);
      setLastInsert(null);
      setNotice(null);
    };
  }

  async function handleAnalyze() {
    if (activeVideo === null || status === "loading") return;
    if (user === null) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    setLastInsert(null);
    setNotice(null);
    try {
      const currentUser = user;
      const result = await predictViaApi(
        activeVideo.blob,
        uploadFilename(activeVideo.name, activeVideo.blob.type),
        () => currentUser.getIdToken(),
      );
      setPrediction(result);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  function insertWord(word: string) {
    // One trigger inserts at most once; a second trigger within the window
    // is treated as accidental (double-click or live/manual collision).
    const now = Date.now();
    if (now - lastAddAt.current < 500) return;
    lastAddAt.current = now;
    const area = composerRef.current;
    const start = area?.selectionStart ?? message.length;
    const end = area?.selectionEnd ?? message.length;
    const insertion = insertWordAt(message, word, start, end);
    if (insertion === null) return;
    setMessage(insertion.text);
    setLastInsert(insertion.range);
    const cursor = insertion.cursor;
    if (area !== null) {
      requestAnimationFrame(() => {
        area.focus();
        area.setSelectionRange(cursor, cursor);
      });
    }
    setNotice(strings.composer.addedToMessage);
  }

  function handleAdd(word: string) {
    if (prediction === null) return;
    insertWord(word);
  }

  function handleUndoAdd() {
    if (lastInsert === null) return;
    const restored = undoInsertion(message, lastInsert);
    if (restored === null) return;
    setMessage(restored);
    setLastInsert(null);
    setNotice(null);
  }

  function handleClear() {
    if (message.trim().length === 0) return;
    if (window.confirm(strings.composer.confirmClear)) {
      setMessage("");
      setLastInsert(null);
      setNotice(null);
    }
  }

  function handleTabChange(next: SourceTab) {
    setTab(next);
    setStatus("idle");
    setPrediction(null);
    setLastInsert(null);
    setNotice(null);
  }

  function stopLiveSession() {
    liveRunningRef.current = false;
    liveQueueRef.current = [];
    liveStateRef.current = resetLiveState();
    setLiveRunning(false);
    setLiveCandidate(null);
    setLiveHolds([]);
    setLiveError(null);
  }

  function handleModeChange(next: StudioMode) {
    if (next === mode) return;
    stopLiveSession();
    setMode(next);
  }

  function handleLiveReset() {
    liveStateRef.current = resetLiveState();
    setLiveCandidate(null);
  }

  function handleLiveRunningChange(running: boolean) {
    if (running) {
      liveStateRef.current = resetLiveState();
      liveQueueRef.current = [];
      setLiveCandidate(null);
      setLiveHolds([]);
      setLiveCommitted([]);
      setLiveError(null);
      liveRunningRef.current = true;
      setLiveRunning(true);
      return;
    }
    stopLiveSession();
  }

  async function pumpLiveQueue() {
    if (livePumpingRef.current) return;
    livePumpingRef.current = true;
    try {
      while (liveQueueRef.current.length > 0 && liveRunningRef.current) {
        // Fresh per chunk: the handler identity refreshes every render.
        // An in-flight pump keeps the user it started with.
        const currentUser = user;
        if (currentUser === null) {
          liveQueueRef.current = [];
          setLiveError(strings.live.needsSignIn);
          return;
        }
        const blob = liveQueueRef.current.shift();
        if (blob === undefined) return;
        try {
          const result = await predictViaApi(
            blob,
            uploadFilename(`live-${Date.now()}`, blob.type),
            () => currentUser.getIdToken(),
          );
          if (!liveRunningRef.current) return;
          const step = stepLiveSession(liveStateRef.current, {
            word: result.label,
            confidence: result.confidence,
            wouldAccept: result.diagnostics?.wouldAccept ?? false,
          });
          liveStateRef.current = step.state;
          if (step.event.type === "committed") {
            insertWord(step.event.scan.word);
            setLiveCommitted((prev) => [...prev, step.event.scan.word].slice(-20));
            setLiveCandidate(null);
          } else if (step.event.type === "held") {
            setLiveHolds((prev) => [step.event.scan.word, ...prev].slice(0, 3));
          } else if (step.state.candidate !== null) {
            setLiveCandidate({ word: step.state.candidate, count: step.state.candidateCount });
          }
        } catch {
          if (!liveRunningRef.current) return;
          setLiveError(strings.live.failed);
        }
      }
    } finally {
      livePumpingRef.current = false;
    }
  }

  function handleLiveChunk(blob: Blob) {
    if (!liveRunningRef.current) return;
    liveQueueRef.current.push(blob);
    void pumpLiveQueue();
  }

  const tabs: { value: SourceTab; label: string }[] = [
    { value: "webcam", label: strings.tabs.webcam },
    { value: "upload", label: strings.tabs.upload },
  ];

  return (
    <div className="bg-cloud">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            {strings.title}
          </h1>
          <p className="mt-2 max-w-xl text-slate-600">{strings.subtitle}</p>
          <p className="mt-4 max-w-xl rounded-2xl border border-dashed border-lagoon/30 bg-white px-5 py-3 text-sm text-slate-600">
            {strings.readinessNote}
          </p>
          {!guideOpen && (
            <button
              type="button"
              onClick={() => setGuideReopened(true)}
              className="mt-3 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon"
            >
              {strings.guide.reopen}
            </button>
          )}
        </div>

        {guideOpen && <StudioGuide strings={strings} onDismiss={handleDismissGuide} />}

        <div className="mt-8 flex gap-1 rounded-2xl bg-white p-1 shadow-sm">
          {(
            [
              { value: "clip", label: strings.live.clipMode },
              { value: "live", label: strings.live.liveMode },
            ] as { value: StudioMode; label: string }[]
          ).map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={mode === item.value}
              onClick={() => handleModeChange(item.value)}
              className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon ${
                mode === item.value
                  ? "bg-lagoon text-white shadow-sm"
                  : "text-slate-500 hover:text-lagoon-deep"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {mode === "clip" ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section
              aria-label={strings.title}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
            <p className="mb-3 text-xs font-medium tracking-wide text-slate-500 uppercase">
              {strings.steps.clip[0]}
            </p>
            <div role="tablist" aria-label={strings.title} className="flex gap-1 rounded-2xl bg-cloud p-1">
              {tabs.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.value}
                  onClick={() => handleTabChange(item.value)}
                  className={`flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-lagoon ${
                    tab === item.value
                      ? "bg-white text-lagoon-deep shadow-sm"
                      : "text-slate-500 hover:text-lagoon-deep"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div role="tabpanel" hidden={tab !== "webcam"} className="mt-5">
              <WebcamCapture strings={strings} onVideoReady={handleVideoReady(setWebcamVideo)} />
            </div>
            <div role="tabpanel" hidden={tab !== "upload"} className="mt-5">
              <VideoUpload strings={strings} onVideoReady={handleVideoReady(setUploadedVideo)} />
            </div>
          </section>

            <PredictionCard
              key={prediction === null ? "none" : `${prediction.label}-${prediction.confidence}`}
              strings={strings}
              status={status}
              prediction={prediction}
              canAnalyze={activeVideo !== null}
              onAnalyze={handleAnalyze}
              onAdd={handleAdd}
            />
          </div>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <section
              aria-label={strings.live.liveMode}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <LiveCapture onChunk={handleLiveChunk} onRunningChange={handleLiveRunningChange} strings={strings} />
            </section>
            <LiveStatus
              strings={strings}
              running={liveRunning}
              candidate={liveCandidate?.word ?? null}
              candidateCount={liveCandidate?.count ?? 0}
              holds={liveHolds}
              committed={liveCommitted}
              error={liveError}
              onReset={handleLiveReset}
            />
          </div>
        )}

        <div className="mt-4">
          <MessageComposer
            strings={strings}
            message={message}
            onMessageChange={handleMessageChange}
            onClear={handleClear}
            canSave={canSave}
            saveState={user === null ? "signedOut" : saveState}
            onSave={handleSave}
            textareaRef={composerRef}
            notice={notice}
            canUndoAdd={lastInsert !== null && canUndoInsertion(message, lastInsert)}
            onUndoAdd={handleUndoAdd}
          />
        </div>

        <div className="mt-4">
          <TelegramPanel
            key={user?.uid ?? "signed-out"}
            strings={strings.telegram}
            user={user}
            message={message}
          />
        </div>

        {user !== null && (
          <div className="mt-4">
            <UserMessageHistory
              key={user.uid}
              strings={strings}
              user={user}
              refreshKey={historyRefresh}
            />
          </div>
        )}
      </div>
    </div>
  );
}
