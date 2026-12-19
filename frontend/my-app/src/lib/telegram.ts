// Typed client for the Telegram messaging endpoints. Same conventions as
// lib/messages.ts: relative /api base, caller-supplied Firebase ID tokens,
// safe errors without response-body leakage.

export class TelegramApiError extends Error {
  status: number;
  payload?: unknown;

  constructor(status: number, message: string, payload?: unknown) {
    super(message);
    this.name = "TelegramApiError";
    this.status = status;
    this.payload = payload;
  }
}

export interface TelegramPairing {
  deepLink: string;
  expiresAt: string;
}

export interface TelegramStatus {
  linked: boolean;
  linkedAt: string | null;
}

export interface TelegramSendResult {
  status: "delivered" | "failed";
  telegramMessageId: number | null;
  idempotencyKey: string;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

export const MAX_SEND_LENGTH = 4096;

export function validateSendText(text: string): string | null {
  if (text.trim().length === 0) return "Message text must not be empty.";
  if (text.trim().length > MAX_SEND_LENGTH) {
    return `Message text must be at most ${MAX_SEND_LENGTH} characters.`;
  }
  return null;
}

async function request<T>(path: string, getToken: () => Promise<string>, init?: RequestInit): Promise<T> {
  const token = await getToken();
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        ...(init?.headers ?? {}),
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new TelegramApiError(0, "Network request failed.");
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      typeof data === "object" && data !== null && "error" in data && typeof (data as { error: unknown }).error === "string"
        ? (data as { error: string }).error
        : `Request failed with status ${res.status}.`;
    throw new TelegramApiError(res.status, message);
  }
  return data as T;
}

function isPairing(value: unknown): value is TelegramPairing {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.deepLink === "string" && typeof v.expiresAt === "string";
}

function isStatus(value: unknown): value is TelegramStatus {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.linked === "boolean" && (v.linkedAt === null || typeof v.linkedAt === "string");
}

function isSendResult(value: unknown): value is TelegramSendResult {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    (v.status === "delivered" || v.status === "failed") &&
    (v.telegramMessageId === null || typeof v.telegramMessageId === "number") &&
    typeof v.idempotencyKey === "string"
  );
}

export async function pairTelegram(getToken: () => Promise<string>): Promise<TelegramPairing> {
  const data = await request<unknown>("/api/messaging/telegram/pair", getToken, { method: "POST" });
  if (!isPairing(data)) throw new TelegramApiError(500, "Unexpected pairing response.");
  return data;
}

export async function getTelegramStatus(getToken: () => Promise<string>): Promise<TelegramStatus> {
  const data = await request<unknown>("/api/messaging/telegram/status", getToken);
  if (!isStatus(data)) throw new TelegramApiError(500, "Unexpected status response.");
  return data;
}

export async function unlinkTelegram(getToken: () => Promise<string>): Promise<void> {
  await request<unknown>("/api/messaging/telegram/unlink", getToken, { method: "DELETE" });
}

export async function sendTelegram(
  text: string,
  getToken: () => Promise<string>,
): Promise<TelegramSendResult> {
  const invalid = validateSendText(text);
  if (invalid) throw new TelegramApiError(400, invalid);
  const data = await request<unknown>("/api/messaging/telegram/send", getToken, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    // confirmed:true records the explicit Confirm-and-Send click; the
    // server rejects anything else.
    body: JSON.stringify({ text: text.trim(), confirmed: true }),
  });
  if (!isSendResult(data)) throw new TelegramApiError(500, "Unexpected send response.");
  return data;
}
