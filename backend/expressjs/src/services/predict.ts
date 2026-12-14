import { NextFunction, Request, Response } from "express";
import multer from "multer";

// Forwards Studio video uploads to the FastAPI inference service and maps
// the result to a safe frontend shape. Uploads stay in memory (never touch
// disk) and FastAPI stays behind Express: its address and errors never reach
// the browser.

export const PREDICT_MAX_BYTES = 50 * 1024 * 1024; // 50 MB, matches FastAPI
export const FASTAPI_TIMEOUT_MS = 120_000;

const ACCEPTED_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export class PredictError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "PredictError";
    this.status = status;
  }
}

export interface PredictFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

export interface PredictionDiagnostics {
  runnerUpLabel: number;
  runnerUpGloss: string;
  runnerUpGlossEn: string;
  runnerUpConfidence: number;
  margin: number;
  wouldAccept: boolean;
  thresholds: { minConfidence: number; minMargin: number };
  diagnosticMode: boolean;
}

export interface PredictionResult {
  label: number;
  gloss: string;
  glossEn: string;
  confidence: number;
  /** Diagnostic-only metadata, forwarded as received. Never recalculated. */
  diagnostics: PredictionDiagnostics;
}

export function validatePredictFile(file: PredictFile | undefined): asserts file is PredictFile {
  if (file === undefined || file.size === 0) {
    throw new PredictError(400, "No video file uploaded.");
  }
  if (!ACCEPTED_VIDEO_TYPES.includes(file.mimetype)) {
    throw new PredictError(400, "Only MP4, WebM, or MOV videos are accepted.");
  }
  if (file.size > PREDICT_MAX_BYTES) {
    throw new PredictError(413, "Video exceeds 50 MB.");
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isUnit(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1;
}

function isLabel(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 31;
}

export function mapPredictResponse(json: unknown): PredictionResult {
  const invalid = new PredictError(
    502, "Recognition service returned an invalid response.");
  if (!isRecord(json)) throw invalid;
  const { label, gloss, gloss_en: glossEn, confidence } = json;
  if (!isLabel(label)) throw invalid;
  if (typeof gloss !== "string" || gloss.length === 0) throw invalid;
  if (typeof glossEn !== "string" || glossEn.length === 0) throw invalid;
  if (!isUnit(confidence)) throw invalid;
  const {
    runner_up_label: runnerUpLabel,
    runner_up_gloss: runnerUpGloss,
    runner_up_gloss_en: runnerUpGlossEn,
    runner_up_confidence: runnerUpConfidence,
    margin,
    would_accept: wouldAccept,
    thresholds,
    diagnostic_mode: diagnosticMode,
  } = json;
  if (!isLabel(runnerUpLabel)) throw invalid;
  if (typeof runnerUpGloss !== "string" || runnerUpGloss.length === 0) throw invalid;
  if (typeof runnerUpGlossEn !== "string" || runnerUpGlossEn.length === 0) throw invalid;
  if (!isUnit(runnerUpConfidence)) throw invalid;
  if (!isUnit(margin)) throw invalid;
  if (typeof wouldAccept !== "boolean") throw invalid;
  if (typeof diagnosticMode !== "boolean") throw invalid;
  if (!isRecord(thresholds)) throw invalid;
  const { min_confidence: minConfidence, min_margin: minMargin } = thresholds;
  if (!isUnit(minConfidence)) throw invalid;
  if (!isUnit(minMargin)) throw invalid;
  // Only the validated fields pass through; upstream extras are dropped.
  // wouldAccept is forwarded as received, never recalculated here.
  return {
    label,
    gloss,
    glossEn,
    confidence,
    diagnostics: {
      runnerUpLabel,
      runnerUpGloss,
      runnerUpGlossEn,
      runnerUpConfidence,
      margin,
      wouldAccept,
      thresholds: { minConfidence, minMargin },
      diagnosticMode,
    },
  };
}

async function safeUpstreamDetail(res: { json(): Promise<unknown> }): Promise<string> {
  try {
    const body: unknown = await res.json();
    if (isRecord(body) && typeof body.detail === "string" && body.detail.length > 0) {
      return body.detail;
    }
  } catch {
    // Fall through to the generic message below.
  }
  return "Request rejected by the recognition service.";
}

export type FetchFn = typeof fetch;

export async function forwardToFastApi(
  file: PredictFile,
  fastApiUrl: string,
  timeoutMs: number = FASTAPI_TIMEOUT_MS,
  fetchFn: FetchFn = fetch,
): Promise<PredictionResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const form = new FormData();
    // Forward the original filename and type: FastAPI accepts MP4, WebM,
    // and MOV by extension and verifies the container by decoding it.
    // The Uint8Array copy satisfies BlobPart's ArrayBuffer typing.
    form.append(
      "video",
      new Blob([new Uint8Array(file.buffer)], { type: file.mimetype }),
      file.originalname,
    );
    let res: globalThis.Response;
    try {
      res = await fetchFn(`${fastApiUrl}/predict`, {
        method: "POST",
        body: form,
        signal: controller.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        throw new PredictError(504, "Recognition service timed out.");
      }
      throw new PredictError(503, "Recognition service unavailable.");
    }
    if (res.status === 400 || res.status === 413 || res.status === 422) {
      throw new PredictError(res.status, await safeUpstreamDetail(res));
    }
    if (!res.ok) {
      throw new PredictError(502, "Recognition service failed.");
    }
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      throw new PredictError(502, "Recognition service returned an invalid response.");
    }
    return mapPredictResponse(json);
  } finally {
    clearTimeout(timer);
  }
}

export const predictUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PREDICT_MAX_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ACCEPTED_VIDEO_TYPES.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new PredictError(400, "Only MP4, WebM, or MOV videos are accepted."));
    }
  },
});

export async function predictHandler(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    validatePredictFile(req.file as PredictFile | undefined);
    const fastApiUrl = process.env.FASTAPI_URL;
    if (!fastApiUrl) {
      console.error("FASTAPI_URL is not configured.");
      res.status(500).json({ error: "Prediction failed." });
      return;
    }
    const result = await forwardToFastApi(req.file as PredictFile, fastApiUrl);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// Maps prediction-pipeline errors to safe responses. Registered after all
// routes; existing routes handle their own errors inline and never reach it.
export function predictErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (err instanceof PredictError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      res.status(413).json({ error: "Video exceeds 50 MB." });
    } else {
      res.status(400).json({ error: "Invalid upload." });
    }
    return;
  }
  next(err);
}
