import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { db } from "../config/firebase";

// Telegram pairing, linking, and sending data layer. Route handlers call
// these functions and never touch Firestore or the Telegram API directly.
// This file imports no Express code so the data layer stays independent
// of HTTP concerns. The bot token is read from server env
// (TELEGRAM_BOT_TOKEN), used only in the sendMessage URL, and never
// logged, persisted, or returned. Message bodies are passed through to
// Telegram, never logged and never persisted.

const PAIRINGS = "telegram_pairings";
const LINKS = "telegram_links";
const LINKS_BY_CHAT = "telegram_links_by_chat";
const SENDS = "telegram_sends";

export const PAIRING_TTL_MINUTES = readPositiveInt(process.env.TELEGRAM_PAIRING_TTL_MINUTES, 15);
export const MAX_TEXT_LENGTH = 4096; // Telegram Bot API text limit.
export const SENDS_PER_HOUR = readPositiveInt(process.env.TELEGRAM_SENDS_PER_HOUR, 20);
export const IN_FLIGHT_MS = 2 * 60 * 1000;
export const TELEGRAM_TIMEOUT_MS = readPositiveInt(process.env.TELEGRAM_TIMEOUT_MS, 30_000);

function readPositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export class TelegramValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TelegramValidationError";
  }
}

export class TelegramNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TelegramNotFoundError";
  }
}

export class TelegramConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TelegramConflictError";
  }
}

export class TelegramUpstreamError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "TelegramUpstreamError";
    this.status = status;
  }
}

export interface PairingLink {
  deepLink: string;
  expiresAt: string;
}

export interface TelegramStatus {
  linked: boolean;
  linkedAt: string | null;
}

export interface SendResult {
  status: "delivered" | "failed";
  telegramMessageId: number | null;
  idempotencyKey: string;
}

function tokenHash(token: string): string {
  // Only the hash is persisted: a leaked pairing document must not be
  // usable as a pairing token.
  return createHash("sha256").update(token, "utf8").digest("hex");
}

function textHash(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export async function createPairingToken(ownerUid: string): Promise<{ token: string; expiresAt: string }> {
  if (typeof ownerUid !== "string" || ownerUid.length === 0) {
    throw new TelegramValidationError("Owner UID is required.");
  }
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + PAIRING_TTL_MINUTES * 60 * 1000);
  await db.collection(PAIRINGS).doc(tokenHash(token)).set({
    uid: ownerUid,
    used: false,
    createdAt: FieldValue.serverTimestamp(),
    expiresAt: expiresAt.toISOString(),
  });
  return { token, expiresAt: expiresAt.toISOString() };
}

export function pairingDeepLink(botUsername: string, token: string): string {
  // Token charset is base64url (A–Z a–z 0–9 - _), inside Telegram's 64-char
  // start-payload alphabet, so no further encoding is needed.
  return `https://t.me/${botUsername}?start=${token}`;
}

function isExpired(expiresAt: unknown): boolean {
  if (typeof expiresAt !== "string") return true;
  const parsed = Date.parse(expiresAt);
  return Number.isNaN(parsed) || parsed <= Date.now();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export interface StartPayload {
  token: string;
  chatId: string;
  username?: string;
  firstName?: string;
}

// Parses a Telegram Bot API Update into a /start pairing attempt. Returns
// null for non-start updates (joins, callbacks, plain text) so callers can
// acknowledge them without pairing work.
export function parseStartUpdate(update: unknown): StartPayload | null {
  if (!isRecord(update)) return null;
  const message = update.message;
  if (!isRecord(message)) return null;
  const text = message.text;
  if (typeof text !== "string") return null;
  const match = /^\/(start)(?:@\S+)?(?:\s+(\S+))?/.exec(text.trim());
  if (!match || !match[2]) return null;
  const chat = message.chat;
  if (!isRecord(chat)) return null;
  const chatId = chat.id;
  if (typeof chatId !== "number" || !Number.isInteger(chatId)) return null;
  const from = message.from;
  const payload: StartPayload = { token: match[2], chatId: String(chatId) };
  if (isRecord(from)) {
    if (typeof from.username === "string" && from.username.length > 0) {
      payload.username = from.username;
    }
    if (typeof from.first_name === "string" && from.first_name.length > 0) {
      payload.firstName = from.first_name;
    }
  }
  return payload;
}

export function webhookSecretValid(provided: string | undefined): boolean {
  const expected = process.env.TELEGRAM_WEBHOOK_SECRET ?? "";
  if (expected.length === 0 || provided === undefined) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface PairingResult {
  paired: boolean;
  reason: "paired" | "unknown-token" | "expired" | "used" | "chat-taken";
}

// Consumes a pairing token and links the chat ID to the token owner's UID.
// Single-use and expiry are enforced inside one transaction; a chat ID can
// only ever map to one UID.
export async function completePairing(payload: StartPayload): Promise<PairingResult> {
  const pairingRef = db.collection(PAIRINGS).doc(tokenHash(payload.token));
  const chatRef = db.collection(LINKS_BY_CHAT).doc(payload.chatId);
  return db.runTransaction(async (tx) => {
    const pairingSnap = await tx.get(pairingRef);
    if (!pairingSnap.exists) return { paired: false as const, reason: "unknown-token" as const };
    const pairing = pairingSnap.data() as { uid?: unknown; used?: unknown; expiresAt?: unknown };
    if (typeof pairing.uid !== "string" || pairing.uid.length === 0) {
      return { paired: false as const, reason: "unknown-token" as const };
    }
    if (pairing.used === true) return { paired: false as const, reason: "used" as const };
    if (isExpired(pairing.expiresAt)) return { paired: false as const, reason: "expired" as const };
    const chatSnap = await tx.get(chatRef);
    if (chatSnap.exists) {
      const owner = (chatSnap.data() as { uid?: unknown }).uid;
      if (owner !== pairing.uid) return { paired: false as const, reason: "chat-taken" as const };
    }
    tx.set(db.collection(LINKS).doc(pairing.uid), {
      chatId: payload.chatId,
      username: payload.username ?? null,
      firstName: payload.firstName ?? null,
      linkedAt: FieldValue.serverTimestamp(),
    });
    tx.set(chatRef, { uid: pairing.uid });
    tx.update(pairingRef, { used: true });
    return { paired: true as const, reason: "paired" as const };
  });
}

// Static bilingual welcome: the bot speaks first only here, right after a
// successful pairing. No user data is interpolated.
export const PAIRING_WELCOME_MESSAGE =
  "Halo! Akun Rangkai Anda sudah tertaut. Pesan yang Anda konfirmasi di Studio Penerjemah akan tiba di chat ini.\n\n" +
  "Hello! Your Rangkai account is linked. Messages you confirm in Translation Studio will arrive in this chat.";

// Pairs, then welcomes. The welcome is best-effort: if Telegram rejects
// it, the pairing (already committed) still stands.
export async function completePairingAndWelcome(
  payload: StartPayload,
  options: TelegramCallOptions = {},
): Promise<PairingResult> {
  const result = await completePairing(payload);
  if (result.paired) {
    await sendViaTelegramApi(payload.chatId, PAIRING_WELCOME_MESSAGE, options).catch(() => null);
  }
  return result;
}

export async function getTelegramStatus(ownerUid: string): Promise<TelegramStatus> {
  if (ownerUid.length === 0) throw new TelegramValidationError("Owner UID is required.");
  const snap = await db.collection(LINKS).doc(ownerUid).get();
  if (!snap.exists) return { linked: false, linkedAt: null };
  const data = snap.data() as { linkedAt?: unknown };
  return { linked: true, linkedAt: isoDate(data.linkedAt) };
}

function isoDate(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (isRecord(value) && typeof value.toDate === "function") {
    const date = (value.toDate as () => unknown)();
    if (date instanceof Date) return date.toISOString();
  }
  return null;
}

// Removes the UID link and its reverse chat mapping. Idempotent: unlinking
// an unlinked user succeeds so retries and double clicks are harmless.
export async function unlinkTelegram(ownerUid: string): Promise<void> {
  if (ownerUid.length === 0) throw new TelegramValidationError("Owner UID is required.");
  const ref = db.collection(LINKS).doc(ownerUid);
  const snap = await ref.get();
  if (!snap.exists) return;
  const chatId = (snap.data() as { chatId?: unknown }).chatId;
  await ref.delete();
  if (typeof chatId === "string" && chatId.length > 0) {
    await db.collection(LINKS_BY_CHAT).doc(chatId).delete();
  }
}

export interface TelegramSendResponse {
  ok: boolean;
  messageId: number | null;
}

export interface TelegramCallOptions {
  fetchFn?: typeof fetch;
}

// Sends one message through the official Telegram Bot API. Backend-only:
// the bot token comes from server env, never from client input. Telegram
// rejections (ok:false at any HTTP status) are returned, not thrown, so
// the caller records them as failed deliveries. Telegram's error details
// are dropped: they can name chats and endpoints. Only transport-level
// problems (unreachable, timeout, malformed envelope) throw, mapped to
// safe status codes.
export async function sendViaTelegramApi(
  chatId: string,
  text: string,
  options: TelegramCallOptions = {},
): Promise<TelegramSendResponse> {
  const token = process.env.TELEGRAM_BOT_TOKEN ?? "";
  if (token.length === 0) {
    throw new TelegramUpstreamError(500, "Messaging is not configured on this server.");
  }
  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TELEGRAM_TIMEOUT_MS);
  try {
    const res = await fetchFn(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, disable_web_page_preview: true }),
      signal: controller.signal,
    });
    const data: unknown = await res.json().catch(() => null);
    if (!isRecord(data) || typeof data.ok !== "boolean") {
      throw new TelegramUpstreamError(502, "Messaging service returned an invalid response.");
    }
    if (!data.ok) {
      return { ok: false, messageId: null };
    }
    const result = data.result;
    const messageId = isRecord(result) ? result.message_id : undefined;
    return { ok: true, messageId: typeof messageId === "number" ? messageId : null };
  } catch (err) {
    if (err instanceof TelegramUpstreamError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new TelegramUpstreamError(504, "Messaging service timed out.");
    }
    throw new TelegramUpstreamError(503, "Messaging service is unreachable.");
  } finally {
    clearTimeout(timeout);
  }
}

// Validates an explicit user-confirmed send, enforces rate limits and the
// in-flight duplicate guard, then delivers via the Telegram Bot API
// exactly once per call. Never retries after a timeout: Telegram may
// already have accepted it.
export async function queueTelegramSend(
  input: { text: unknown; confirmed: unknown },
  ownerUid: string,
  options: TelegramCallOptions = {},
): Promise<SendResult> {
  if (ownerUid.length === 0) throw new TelegramValidationError("Owner UID is required.");
  if (input.confirmed !== true) {
    throw new TelegramValidationError("Explicit confirmation is required before sending.");
  }
  if (typeof input.text !== "string" || input.text.trim().length === 0) {
    throw new TelegramValidationError("Message text must not be empty.");
  }
  const text = input.text.trim();
  if (text.length > MAX_TEXT_LENGTH) {
    throw new TelegramValidationError(`Message text must be at most ${MAX_TEXT_LENGTH} characters.`);
  }
  const linkSnap = await db.collection(LINKS).doc(ownerUid).get();
  if (!linkSnap.exists) {
    throw new TelegramNotFoundError("Telegram is not linked for this user.");
  }
  const chatId = (linkSnap.data() as { chatId?: unknown }).chatId;
  if (typeof chatId !== "string" || chatId.length === 0) {
    throw new TelegramNotFoundError("Telegram is not linked for this user.");
  }
  const hash = textHash(text);
  const recent = await db.collection(SENDS).where("uid", "==", ownerUid).get();
  const now = Date.now();
  let deliveredThisHour = 0;
  for (const doc of recent.docs) {
    const data = doc.data() as { status?: unknown; createdAt?: unknown; textHash?: unknown; uid?: unknown };
    if (data.uid !== ownerUid) continue;
    const createdMs = typeof data.createdAt === "string" ? Date.parse(data.createdAt) : NaN;
    if (Number.isNaN(createdMs)) continue;
    if (data.status === "pending" && data.textHash === hash && now - createdMs < IN_FLIGHT_MS) {
      throw new TelegramConflictError("This message is already being sent.");
    }
    if (data.status === "delivered" && now - createdMs < 3_600_000) deliveredThisHour += 1;
  }
  if (deliveredThisHour >= SENDS_PER_HOUR) {
    throw new TelegramConflictError("Hourly send limit reached. Try again later.");
  }
  const idempotencyKey = randomUUID();
  const sendRef = db.collection(SENDS).doc(idempotencyKey);
  await sendRef.set({ uid: ownerUid, textHash: hash, status: "pending", createdAt: new Date(now).toISOString() });
  const sent = await sendViaTelegramApi(chatId, text, options);
  const status = sent.ok ? "delivered" : "failed";
  await sendRef.update({ status, messageId: sent.messageId });
  return { status, telegramMessageId: sent.messageId, idempotencyKey };
}
