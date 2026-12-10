import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { db } from "../config/firebase";

// All Firestore access for messages lives here. Route handlers call these
// functions and never touch the database directly. This file imports no
// Express code so the data layer stays independent of HTTP concerns.

const COLLECTION = "messages";
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_TEXT_LENGTH = 2000;
const MAX_PREDICTIONS = 50;

export interface PredictionMetaInput {
  label: string;
  confidence: number;
  mocked?: boolean;
}

export interface CreateMessageInput {
  text: string;
  predictions?: PredictionMetaInput[];
}

export interface PredictionMeta {
  label: string;
  confidence: number;
  mocked: boolean;
  createdAt: string;
}

export interface Message {
  id: string;
  text: string;
  words: string[];
  predictionCount: number;
  predictions: PredictionMeta[];
  createdAt: string;
  updatedAt: string;
}

export class MessageNotFoundError extends Error {
  constructor(id: string) {
    super(`Message "${id}" not found.`);
    this.name = "MessageNotFoundError";
  }
}

export class MessageValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MessageValidationError";
  }
}

function toIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === "string") return value;
  return new Date().toISOString();
}

function splitWords(text: string): string[] {
  return text.split(/\s+/).filter((word) => word.length > 0);
}

function validatePrediction(
  prediction: PredictionMetaInput,
  index: number,
): PredictionMeta {
  if (typeof prediction !== "object" || prediction === null) {
    throw new MessageValidationError(`Prediction at index ${index} must be an object.`);
  }
  if (typeof prediction.label !== "string" || prediction.label.trim().length === 0) {
    throw new MessageValidationError(
      `Prediction at index ${index} needs a non-empty "label".`,
    );
  }
  if (
    typeof prediction.confidence !== "number" ||
    prediction.confidence < 0 ||
    prediction.confidence > 1
  ) {
    throw new MessageValidationError(
      `Prediction at index ${index} needs a "confidence" between 0 and 1.`,
    );
  }
  return {
    label: prediction.label.trim(),
    confidence: prediction.confidence,
    mocked: prediction.mocked ?? false,
    createdAt: new Date().toISOString(),
  };
}

function validateCreateInput(input: CreateMessageInput): {
  text: string;
  predictions: PredictionMeta[];
} {
  if (typeof input !== "object" || input === null) {
    throw new MessageValidationError("Request body must be a JSON object.");
  }
  if (typeof input.text !== "string" || input.text.trim().length === 0) {
    throw new MessageValidationError('Field "text" must be a non-empty string.');
  }
  if (input.text.length > MAX_TEXT_LENGTH) {
    throw new MessageValidationError(
      `Field "text" must be at most ${MAX_TEXT_LENGTH} characters.`,
    );
  }
  const raw = input.predictions ?? [];
  if (!Array.isArray(raw)) {
    throw new MessageValidationError('Field "predictions" must be an array.');
  }
  if (raw.length > MAX_PREDICTIONS) {
    throw new MessageValidationError(
      `Field "predictions" must hold at most ${MAX_PREDICTIONS} entries.`,
    );
  }
  return {
    text: input.text.trim(),
    predictions: raw.map((prediction, index) => validatePrediction(prediction, index)),
  };
}

function toMessage(id: string, data: Record<string, unknown>): Message {
  const predictions = Array.isArray(data.predictions)
    ? (data.predictions as PredictionMeta[])
    : [];
  const text = typeof data.text === "string" ? data.text : "";
  return {
    id,
    text,
    words: Array.isArray(data.words) ? (data.words as string[]) : splitWords(text),
    predictionCount:
      typeof data.predictionCount === "number"
        ? data.predictionCount
        : predictions.length,
    predictions,
    createdAt: toIso(data.createdAt),
    updatedAt: toIso(data.updatedAt),
  };
}

export async function createMessage(input: CreateMessageInput): Promise<Message> {
  const { text, predictions } = validateCreateInput(input);
  const ref = await db.collection(COLLECTION).add({
    text,
    words: splitWords(text),
    predictionCount: predictions.length,
    predictions,
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });
  const snapshot = await ref.get();
  return toMessage(ref.id, snapshot.data() as Record<string, unknown>);
}

export async function listMessages(limit = DEFAULT_LIMIT): Promise<Message[]> {
  const bounded = Math.min(Math.max(1, Math.floor(limit) || DEFAULT_LIMIT), MAX_LIMIT);
  const snapshot = await db
    .collection(COLLECTION)
    .orderBy("createdAt", "desc")
    .limit(bounded)
    .get();
  return snapshot.docs.map((doc) =>
    toMessage(doc.id, doc.data() as Record<string, unknown>),
  );
}

export async function getMessageById(id: string): Promise<Message> {
  const snapshot = await db.collection(COLLECTION).doc(id).get();
  if (!snapshot.exists) throw new MessageNotFoundError(id);
  return toMessage(snapshot.id, snapshot.data() as Record<string, unknown>);
}

export async function deleteMessage(id: string): Promise<void> {
  const ref = db.collection(COLLECTION).doc(id);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw new MessageNotFoundError(id);
  await ref.delete();
}
