"use client";

import { useState } from "react";
import type { Language } from "@/lib/studio-strings";
import { STUDIO_STRINGS } from "@/lib/studio-strings";
import type { Prediction } from "@/lib/predictions";
import { predictMock } from "@/mocks/prediction";
import type { CapturedVideo } from "@/components/studio/webcam-capture";
import WebcamCapture from "@/components/studio/webcam-capture";
import VideoUpload from "@/components/studio/video-upload";
import type { PredictionStatus } from "@/components/studio/prediction-card";
import PredictionCard from "@/components/studio/prediction-card";
import MessageComposer from "@/components/studio/message-composer";
import LanguageToggle from "@/components/studio/language-toggle";

type SourceTab = "webcam" | "upload";

export default function StudioView() {
  const [language, setLanguage] = useState<Language>("en");
  const [tab, setTab] = useState<SourceTab>("webcam");
  const [webcamVideo, setWebcamVideo] = useState<CapturedVideo | null>(null);
  const [uploadedVideo, setUploadedVideo] = useState<CapturedVideo | null>(null);
  const [status, setStatus] = useState<PredictionStatus>("idle");
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [message, setMessage] = useState("");

  const strings = STUDIO_STRINGS[language];
  const activeVideo = tab === "webcam" ? webcamVideo : uploadedVideo;

  async function handleAnalyze() {
    if (activeVideo === null || status === "loading") return;
    setStatus("loading");
    try {
      // Mock only — swap to predictViaApi() from "@/lib/predictions"
      // when Express integration lands.
      const result = await predictMock();
      setPrediction(result);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  function handleAppend() {
    if (prediction === null) return;
    setMessage((prev) =>
      prev.trim().length === 0 ? prediction.label : `${prev.trimEnd()} ${prediction.label}`,
    );
  }

  function handleTabChange(next: SourceTab) {
    setTab(next);
    setStatus("idle");
    setPrediction(null);
  }

  const tabs: { value: SourceTab; label: string }[] = [
    { value: "webcam", label: strings.tabs.webcam },
    { value: "upload", label: strings.tabs.upload },
  ];

  return (
    <div className="bg-cloud">
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
              {strings.title}
            </h1>
            <p className="mt-2 max-w-xl text-slate-600">{strings.subtitle}</p>
          </div>
          <LanguageToggle language={language} strings={strings} onChange={setLanguage} />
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
              <WebcamCapture strings={strings} onVideoReady={setWebcamVideo} />
            </div>
            <div role="tabpanel" hidden={tab !== "upload"} className="mt-5">
              <VideoUpload strings={strings} onVideoReady={setUploadedVideo} />
            </div>
          </section>

          <PredictionCard
            strings={strings}
            status={status}
            prediction={prediction}
            canAnalyze={activeVideo !== null}
            onAnalyze={handleAnalyze}
            onAppend={handleAppend}
          />
        </div>

        <div className="mt-4">
          <MessageComposer
            strings={strings}
            message={message}
            onMessageChange={setMessage}
            onClear={() => setMessage("")}
          />
        </div>
      </div>
    </div>
  );
}
