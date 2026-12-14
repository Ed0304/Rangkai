"use client";

import { useState } from "react";
import { STUDIO_STRINGS } from "@/lib/studio-strings";
import { useLanguage } from "@/components/language-provider";
import { useAuth } from "@/components/auth/auth-provider";
import type { Prediction } from "@/lib/predictions";
import { predictViaApi, uploadFilename } from "@/lib/predictions";
import { appendWord } from "@/lib/studio-message";
import { saveMessage } from "@/lib/messages";
import type { SaveState } from "@/components/studio/message-composer";
import { UserMessageHistory } from "@/components/studio/message-history";
import type { CapturedVideo } from "@/components/studio/webcam-capture";
import WebcamCapture from "@/components/studio/webcam-capture";
import VideoUpload from "@/components/studio/video-upload";
import type { PredictionStatus } from "@/components/studio/prediction-card";
import PredictionCard from "@/components/studio/prediction-card";
import MessageComposer from "@/components/studio/message-composer";

type SourceTab = "webcam" | "upload";

export default function StudioView() {
  const { language } = useLanguage();
  const { user } = useAuth();
  const [tab, setTab] = useState<SourceTab>("webcam");
  const [webcamVideo, setWebcamVideo] = useState<CapturedVideo | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<CapturedVideo | null>(null);
  const [status, setStatus] = useState<PredictionStatus>("idle");
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [appended, setAppended] = useState(false);
  const [message, setMessage] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [historyRefresh, setHistoryRefresh] = useState(0);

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
      setAppended(false);
    };
  }

  async function handleAnalyze() {
    if (activeVideo === null || status === "loading") return;
    if (user === null) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    setAppended(false);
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

  function handleAppend(word: string) {
    if (prediction === null || appended) return;
    setMessage((prev) => appendWord(prev, word));
    setAppended(true);
  }

  function handleTabChange(next: SourceTab) {
    setTab(next);
    setStatus("idle");
    setPrediction(null);
    setAppended(false);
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
        </div>

        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <section
            aria-label={strings.title}
            className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
          >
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
            appended={appended}
            onAnalyze={handleAnalyze}
            onAppend={handleAppend}
          />
        </div>

        <div className="mt-4">
          <MessageComposer
            strings={strings}
            message={message}
            onMessageChange={handleMessageChange}
            onClear={() => setMessage("")}
            canSave={canSave}
            saveState={user === null ? "signedOut" : saveState}
            onSave={handleSave}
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
