// Real prediction client. Sends the recorded/uploaded clip to the Express
// /api/predict endpoint (authenticated) and maps the result onto the shared
// Prediction shape. Mock data lives in src/mocks/prediction.ts and is now
// used only by previews, never by the Studio.
/** Diagnostic-only metadata forwarded from the inference service. */
export interface PredictionDiagnostics {
  runnerUpLabel: number;
  runnerUpGloss: string;
  runnerUpGlossEn: string;
  runnerUpConfidence: number;
  /** Top-1 minus top-2 confidence. */
  margin: number;
  /** Experimental threshold verdict; never gates Studio behavior. */
  wouldAccept: boolean;
  thresholds: { minConfidence: number; minMargin: number };
  diagnosticMode: boolean;
}

export interface Prediction {
  /** Indonesian gloss for real predictions; localized mock word otherwise. */
  label: string;
  /** English gloss, present only on real model predictions. */
  glossEn?: string;
  /** 0–1 confidence score. */
  confidence: number;
  /** True for clearly labelled mock data, false for real model inference. */
  mocked: boolean;
  /** Present only on real model predictions. */
  diagnostics?: PredictionDiagnostics;
}

export class PredictApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "PredictApiError";
    this.status = status;
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function extensionForMime(type: string): string {
  if (type.includes("webm")) return ".webm";
  if (type.includes("quicktime")) return ".mov";
  return ".mp4";
}

// Webcam recordings arrive with a display name and no extension; give the
// upload a real filename so servers can validate it. Kept uploads reuse
// their original filename.
export function uploadFilename(name: string, type: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith(".mp4") || lower.endsWith(".webm") || lower.endsWith(".mov")) {
    return name;
  }
  return `clip${extensionForMime(type)}`;
}

interface ApiPrediction {
  label: number;
  gloss: string;
  glossEn: string;
  confidence: number;
  diagnostics: PredictionDiagnostics;
}

function isUnit(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function isApiDiagnostics(value: unknown): value is PredictionDiagnostics {
  if (typeof value !== "object" || value === null) return false;
  const d = value as Record<string, unknown>;
  const thresholds = d.thresholds as Record<string, unknown> | null;
  return (
    typeof d.runnerUpLabel === "number" &&
    typeof d.runnerUpGloss === "string" &&
    typeof d.runnerUpGlossEn === "string" &&
    isUnit(d.runnerUpConfidence) &&
    isUnit(d.margin) &&
    typeof d.wouldAccept === "boolean" &&
    typeof d.diagnosticMode === "boolean" &&
    thresholds !== null &&
    typeof thresholds === "object" &&
    isUnit(thresholds.minConfidence) &&
    isUnit(thresholds.minMargin)
  );
}

function isApiPrediction(value: unknown): value is ApiPrediction {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.label === "number" &&
    typeof v.gloss === "string" &&
    typeof v.glossEn === "string" &&
    typeof v.confidence === "number" &&
    isApiDiagnostics(v.diagnostics)
  );
}

export async function predictViaApi(
  video: Blob,
  filename: string,
  getToken: () => Promise<string>,
): Promise<Prediction> {
  const token = await getToken();
  const form = new FormData();
  form.append("video", video, filename);
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/predict`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    throw new PredictApiError(0, "Recognition service unreachable.");
  }
  if (!response.ok) {
    throw new PredictApiError(response.status, `Prediction failed (${response.status}).`);
  }
  const json: unknown = await response.json();
  if (!isApiPrediction(json)) {
    throw new PredictApiError(502, "Invalid prediction response.");
  }
  return {
    label: json.gloss,
    glossEn: json.glossEn,
    confidence: json.confidence,
    mocked: false,
    diagnostics: json.diagnostics,
  };
}
