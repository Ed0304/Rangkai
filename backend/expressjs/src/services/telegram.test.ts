import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config/firebase", () => ({ db: {} }));

import {
  MAX_TEXT_LENGTH,
  TelegramConflictError,
  TelegramNotFoundError,
  TelegramUpstreamError,
  TelegramValidationError,
  completePairing,
  completePairingAndWelcome,
  createPairingToken,
  getTelegramStatus,
  parseStartUpdate,
  pairingDeepLink,
  queueTelegramSend,
  sendViaTelegramApi,
  unlinkTelegram,
  webhookSecretValid,
} from "./telegram";
import { db } from "../config/firebase";

const UID_A = "user-a-uid";
const UID_B = "user-b-uid";
const CHAT = "123456789";

function mockDb() {
  return db as unknown as {
    collection: ReturnType<typeof vi.fn>;
    runTransaction: ReturnType<typeof vi.fn>;
  };
}

function snap(data: Record<string, unknown> | null) {
  return {
    exists: data !== null,
    data: () => data,
  };
}

function docRef(id: string) {
  return { id };
}

function collectionWithDocs(docs: Record<string, Record<string, unknown> | null>) {
  return {
    doc: (id: string) => ({
      ...docRef(id),
      get: vi.fn().mockResolvedValue(snap(docs[id] ?? null)),
      set: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    }),
  };
}

const START_UPDATE = {
  update_id: 1,
  message: {
    message_id: 7,
    chat: { id: 123456789, type: "private" },
    from: { id: 123456789, first_name: "Ayu", username: "ayu_test" },
    text: "/start TOKEN_HERE",
  },
};

function startUpdateWith(token: string) {
  return {
    ...START_UPDATE,
    message: { ...START_UPDATE.message, text: `/start ${token}` },
  };
}

beforeEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("parseStartUpdate", () => {
  it("parses /start token with chat metadata", () => {
    expect(parseStartUpdate(startUpdateWith("abc123"))).toEqual({
      token: "abc123",
      chatId: CHAT,
      username: "ayu_test",
      firstName: "Ayu",
    });
  });

  it("accepts /start@botname form", () => {
    const update = {
      ...START_UPDATE,
      message: { ...START_UPDATE.message, text: "/start@rangkai_bot abc123" },
    };
    expect(parseStartUpdate(update)?.token).toBe("abc123");
  });

  it.each([
    ["plain text", { ...START_UPDATE.message, text: "hello" }],
    ["bare /start", { ...START_UPDATE.message, text: "/start" }],
    ["missing chat", { ...START_UPDATE.message, chat: undefined }],
    ["non-integer chat", { ...START_UPDATE.message, chat: { id: "x" } }],
  ])("ignores %s", (_label, message) => {
    expect(parseStartUpdate({ update_id: 1, message })).toBeNull();
  });

  it("ignores non-object updates", () => {
    expect(parseStartUpdate(null)).toBeNull();
    expect(parseStartUpdate("nope")).toBeNull();
  });
});

describe("webhookSecretValid", () => {
  it("accepts the configured secret and rejects the rest", () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "s3cret");
    expect(webhookSecretValid("s3cret")).toBe(true);
    expect(webhookSecretValid("wrong")).toBe(false);
    expect(webhookSecretValid(undefined)).toBe(false);
  });

  it("rejects everything when no secret is configured", () => {
    vi.stubEnv("TELEGRAM_WEBHOOK_SECRET", "");
    expect(webhookSecretValid("anything")).toBe(false);
  });
});

describe("pairing tokens", () => {
  it("stores a hashed single-use token bound to the UID", async () => {
    const set = vi.fn().mockResolvedValue(undefined);
    mockDb().collection = vi.fn().mockReturnValue({ doc: () => ({ set }) });
    const { token, expiresAt } = await createPairingToken(UID_A);
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Date.parse(expiresAt)).toBeGreaterThan(Date.now());
    expect(set).toHaveBeenCalledOnce();
    const stored = set.mock.calls[0][0] as Record<string, unknown>;
    expect(stored).toMatchObject({ uid: UID_A, used: false });
    expect(JSON.stringify(stored)).not.toContain(token);
  });

  it("rejects a missing owner UID", async () => {
    await expect(createPairingToken("")).rejects.toBeInstanceOf(TelegramValidationError);
  });

  it("builds a deep link inside Telegram's start-payload alphabet", () => {
    const link = pairingDeepLink("rangkai_bot", "abcDEF123-_");
    expect(link).toBe("https://t.me/rangkai_bot?start=abcDEF123-_");
  });
});

describe("completePairing", () => {
  function txWith(pairing: Record<string, unknown> | null, chatLink: Record<string, unknown> | null) {
    const sets: Array<[unknown, unknown]> = [];
    const deletes: unknown[] = [];
    const txGet = vi.fn().mockImplementation(async (ref: { id: string; kind: string }) => {
      if (ref.kind === "pairing") return snap(pairing);
      return snap(chatLink);
    });
    mockDb().collection = vi.fn().mockImplementation((name: string) => ({
      doc: (id: string) => ({ id, kind: name === "telegram_pairings" ? "pairing" : "other" }),
    }));
    mockDb().runTransaction = vi.fn().mockImplementation(async (fn: (tx: unknown) => unknown) =>
      fn({
        get: txGet,
        set: vi.fn().mockImplementation((ref: unknown, data: unknown) => {
          sets.push([ref, data]);
        }),
        update: vi.fn().mockImplementation((ref: unknown, data: unknown) => {
          sets.push([ref, data]);
        }),
        delete: vi.fn().mockImplementation((ref: unknown) => {
          deletes.push(ref);
        }),
      }),
    );
    return { sets, deletes };
  }

  const payload = { token: "tok", chatId: CHAT, username: "ayu_test", firstName: "Ayu" };
  const fresh = { uid: UID_A, used: false, expiresAt: new Date(Date.now() + 600_000).toISOString() };

  it("links chat ID to the token owner's UID", async () => {
    const { sets } = txWith(fresh, null);
    const result = await completePairing(payload);
    expect(result).toEqual({ paired: true, reason: "paired" });
    const written = sets.map(([, data]) => data) as Array<Record<string, unknown>>;
    expect(written).toContainEqual(expect.objectContaining({ chatId: CHAT }));
    expect(written).toContainEqual(expect.objectContaining({ uid: UID_A }));
    expect(written).toContainEqual(expect.objectContaining({ used: true }));
  });

  it("rejects unknown tokens", async () => {
    txWith(null, null);
    await expect(completePairing(payload)).resolves.toEqual({
      paired: false,
      reason: "unknown-token",
    });
  });

  it("rejects expired tokens", async () => {
    txWith({ ...fresh, expiresAt: new Date(Date.now() - 1000).toISOString() }, null);
    await expect(completePairing(payload)).resolves.toEqual({
      paired: false,
      reason: "expired",
    });
  });

  it("rejects reused tokens", async () => {
    txWith({ ...fresh, used: true }, null);
    await expect(completePairing(payload)).resolves.toEqual({
      paired: false,
      reason: "used",
    });
  });

  it("rejects a chat ID linked to another account", async () => {
    txWith(fresh, { uid: UID_B });
    await expect(completePairing(payload)).resolves.toEqual({
      paired: false,
      reason: "chat-taken",
    });
  });
});

describe("completePairingAndWelcome", () => {
  const payload = { token: "tok", chatId: CHAT };
  const fresh = { uid: UID_A, used: false, expiresAt: new Date(Date.now() + 600_000).toISOString() };

  function txWith(pairing: Record<string, unknown> | null) {
    mockDb().collection = vi.fn().mockImplementation((name: string) => ({
      doc: (id: string) => ({ id, kind: name === "telegram_pairings" ? "pairing" : "other" }),
    }));
    mockDb().runTransaction = vi.fn().mockImplementation(async (fn: (tx: unknown) => unknown) =>
      fn({
        get: vi.fn().mockImplementation(async (ref: { kind: string }) =>
          snap(ref.kind === "pairing" ? pairing : null),
        ),
        set: vi.fn(),
        update: vi.fn(),
      }),
    );
  }

  beforeEach(() => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-bot-token");
  });

  it("sends the welcome message after a successful pairing", async () => {
    txWith(fresh);
    const fetchFn = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: { message_id: 1 } }),
    });
    const result = await completePairingAndWelcome(payload, { fetchFn });
    expect(result).toEqual({ paired: true, reason: "paired" });
    const [url, options] = fetchFn.mock.calls[0] as [string, { body: string }];
    expect(url).toBe("https://api.telegram.org/bottest-bot-token/sendMessage");
    const body = JSON.parse(options.body) as Record<string, string>;
    expect(body.chat_id).toBe(CHAT);
    expect(body.text).toContain("tertaut");
    expect(body.text).toContain("linked");
  });

  it("sends nothing when pairing fails", async () => {
    txWith(null);
    const fetchFn = vi.fn();
    const result = await completePairingAndWelcome(payload, { fetchFn });
    expect(result).toEqual({ paired: false, reason: "unknown-token" });
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("keeps the pairing when the welcome send fails", async () => {
    txWith(fresh);
    const down = vi.fn().mockRejectedValue(new TypeError("down"));
    await expect(completePairingAndWelcome(payload, { fetchFn: down })).resolves.toEqual({
      paired: true,
      reason: "paired",
    });
    const rejected = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ ok: false, error_code: 403 }),
    });
    await expect(completePairingAndWelcome(payload, { fetchFn: rejected })).resolves.toEqual({
      paired: true,
      reason: "paired",
    });
  });
});

describe("status and unlink", () => {
  it("reports linked state without exposing the chat ID", async () => {
    mockDb().collection = vi.fn().mockReturnValue(
      collectionWithDocs({ [UID_A]: { chatId: CHAT, linkedAt: "2026-01-01T00:00:00.000Z" } }),
    );
    const status = await getTelegramStatus(UID_A);
    expect(status).toEqual({ linked: true, linkedAt: "2026-01-01T00:00:00.000Z" });
    expect(JSON.stringify(status)).not.toContain(CHAT);
  });

  it("reports unlinked for unknown users", async () => {
    mockDb().collection = vi.fn().mockReturnValue(collectionWithDocs({}));
    await expect(getTelegramStatus(UID_A)).resolves.toEqual({ linked: false, linkedAt: null });
  });

  it("unlink removes both link documents", async () => {
    const linkDelete = vi.fn().mockResolvedValue(undefined);
    const chatDelete = vi.fn().mockResolvedValue(undefined);
    mockDb().collection = vi.fn().mockReturnValue({
      doc: (id: string) => ({
        get: id === UID_A
          ? vi.fn().mockResolvedValue(snap({ chatId: CHAT }))
          : vi.fn().mockResolvedValue(snap(null)),
        delete: id === UID_A ? linkDelete : chatDelete,
      }),
    });
    await unlinkTelegram(UID_A);
    expect(linkDelete).toHaveBeenCalledOnce();
    expect(chatDelete).toHaveBeenCalledOnce();
  });

  it("unlink is idempotent when nothing is linked", async () => {
    const linkDelete = vi.fn().mockResolvedValue(undefined);
    mockDb().collection = vi.fn().mockReturnValue({
      doc: () => ({ get: vi.fn().mockResolvedValue(snap(null)), delete: linkDelete }),
    });
    await expect(unlinkTelegram(UID_A)).resolves.toBeUndefined();
    expect(linkDelete).not.toHaveBeenCalled();
  });
});

describe("queueTelegramSend", () => {
  beforeEach(() => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-bot-token");
  });

  function linkStore(linked: boolean) {
    return vi.fn().mockImplementation((name: string) => {
      if (name === "telegram_links") return collectionWithDocs(linked ? { [UID_A]: { chatId: CHAT } } : {});
      if (name === "telegram_sends") {
        return {
          doc: () => ({
            set: vi.fn().mockResolvedValue(undefined),
            update: vi.fn().mockResolvedValue(undefined),
          }),
          where: vi.fn().mockReturnValue({ get: vi.fn().mockResolvedValue({ docs: [] }) }),
        };
      }
      return collectionWithDocs({});
    });
  }

  it("delivers through the Telegram API and records the receipt", async () => {
    const set = vi.fn().mockResolvedValue(undefined);
    const update = vi.fn().mockResolvedValue(undefined);
    mockDb().collection = vi.fn().mockImplementation((name: string) => {
      if (name === "telegram_links") return collectionWithDocs({ [UID_A]: { chatId: CHAT } });
      if (name === "telegram_sends") {
        return {
          doc: () => ({ set, update }),
          where: vi.fn().mockReturnValue({ get: vi.fn().mockResolvedValue({ docs: [] }) }),
        };
      }
      return collectionWithDocs({});
    });
    const fetchFn = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: { message_id: 42 } }),
    });
    const result = await queueTelegramSend({ text: "halo", confirmed: true }, UID_A, { fetchFn });
    expect(result).toMatchObject({ status: "delivered", telegramMessageId: 42 });
    expect(result.idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    const [url, options] = fetchFn.mock.calls[0] as [string, { body: string }];
    expect(url).toBe("https://api.telegram.org/bottest-bot-token/sendMessage");
    const body = JSON.parse(options.body as string) as Record<string, string>;
    expect(body).toMatchObject({ chat_id: CHAT, text: "halo" });
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ uid: UID_A, status: "pending" }),
    );
    expect(update).toHaveBeenCalledWith({ status: "delivered", messageId: 42 });
  });

  it("rejects unconfirmed, empty, and overlong text", async () => {
    mockDb().collection = linkStore(true);
    const fetchFn = vi.fn();
    await expect(queueTelegramSend({ text: "halo", confirmed: false }, UID_A, { fetchFn })).rejects.toBeInstanceOf(
      TelegramValidationError,
    );
    await expect(queueTelegramSend({ text: "   ", confirmed: true }, UID_A, { fetchFn })).rejects.toBeInstanceOf(
      TelegramValidationError,
    );
    await expect(
      queueTelegramSend({ text: "x".repeat(MAX_TEXT_LENGTH + 1), confirmed: true }, UID_A, { fetchFn }),
    ).rejects.toBeInstanceOf(TelegramValidationError);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("refuses to send for unlinked users", async () => {
    mockDb().collection = linkStore(false);
    const fetchFn = vi.fn();
    await expect(queueTelegramSend({ text: "halo", confirmed: true }, UID_A, { fetchFn })).rejects.toBeInstanceOf(
      TelegramNotFoundError,
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it.each([["missing chat ID", {}], ["empty chat ID", { chatId: "" }], ["non-string chat ID", { chatId: 123 }]])(
    "refuses to send with an invalid mapping (%s)",
    async (_label, link) => {
      mockDb().collection = vi.fn().mockImplementation((name: string) => {
        if (name === "telegram_links") return collectionWithDocs({ [UID_A]: link });
        return linkStore(true)(name);
      });
      const fetchFn = vi.fn();
      await expect(queueTelegramSend({ text: "halo", confirmed: true }, UID_A, { fetchFn })).rejects.toBeInstanceOf(
        TelegramNotFoundError,
      );
      expect(fetchFn).not.toHaveBeenCalled();
    },
  );

  it("rejects sends after unlink removes the mapping", async () => {
    let linked = true;
    const store = vi.fn().mockImplementation((name: string) => {
      if (name === "telegram_links") {
        return {
          doc: (id: string) => ({
            get: vi.fn().mockResolvedValue(snap(linked && id === UID_A ? { chatId: CHAT } : null)),
            delete: vi.fn().mockImplementation(() => {
              if (id === UID_A) linked = false;
              return Promise.resolve(undefined);
            }),
          }),
        };
      }
      if (name === "telegram_sends") {
        return {
          doc: () => ({ set: vi.fn().mockResolvedValue(undefined), update: vi.fn().mockResolvedValue(undefined) }),
          where: vi.fn().mockReturnValue({ get: vi.fn().mockResolvedValue({ docs: [] }) }),
        };
      }
      return { doc: () => ({ delete: vi.fn().mockResolvedValue(undefined) }) };
    });
    mockDb().collection = store;
    await unlinkTelegram(UID_A);
    const fetchFn = vi.fn();
    await expect(queueTelegramSend({ text: "halo", confirmed: true }, UID_A, { fetchFn })).rejects.toBeInstanceOf(
      TelegramNotFoundError,
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("blocks an in-flight duplicate of the same text", async () => {
    const { createHash } = await import("node:crypto");
    const hash = createHash("sha256").update("halo", "utf8").digest("hex");
    mockDb().collection = vi.fn().mockImplementation((name: string) => {
      if (name === "telegram_links") return collectionWithDocs({ [UID_A]: { chatId: CHAT } });
      if (name === "telegram_sends") {
        return {
          doc: () => ({ set: vi.fn(), update: vi.fn() }),
          where: vi.fn().mockReturnValue({
            get: vi.fn().mockResolvedValue({
              docs: [
                { data: () => ({ status: "pending", createdAt: new Date().toISOString(), uid: UID_A, textHash: hash }) },
              ],
            }),
          }),
        };
      }
      return collectionWithDocs({});
    });
    await expect(queueTelegramSend({ text: "halo", confirmed: true }, UID_A, { fetchFn: vi.fn() })).rejects.toBeInstanceOf(
      TelegramConflictError,
    );
  });

  it("enforces the hourly per-user send cap", async () => {
    const recent = Array.from({ length: 20 }, (_, i) => ({
      data: () => ({ status: "delivered", createdAt: new Date().toISOString(), uid: UID_A, textHash: `h${i}` }),
    }));
    mockDb().collection = vi.fn().mockImplementation((name: string) => {
      if (name === "telegram_links") return collectionWithDocs({ [UID_A]: { chatId: CHAT } });
      if (name === "telegram_sends") {
        return {
          doc: () => ({ set: vi.fn(), update: vi.fn() }),
          where: vi.fn().mockReturnValue({ get: vi.fn().mockResolvedValue({ docs: recent }) }),
        };
      }
      return collectionWithDocs({});
    });
    await expect(queueTelegramSend({ text: "fresh text", confirmed: true }, UID_A, { fetchFn: vi.fn() })).rejects.toBeInstanceOf(
      TelegramConflictError,
    );
  });

  it("records Telegram rejections instead of throwing", async () => {
    mockDb().collection = linkStore(true);
    const fetchFn = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ ok: false, error_code: 403, description: "Forbidden: bot was blocked by the user" }),
    });
    const result = await queueTelegramSend({ text: "halo", confirmed: true }, UID_A, { fetchFn });
    expect(result).toMatchObject({ status: "failed", telegramMessageId: null });
    expect(JSON.stringify(result)).not.toContain("blocked");
  });

  it("leaves the send pending on timeout instead of retrying", async () => {
    const update = vi.fn().mockResolvedValue(undefined);
    mockDb().collection = vi.fn().mockImplementation((name: string) => {
      if (name === "telegram_links") return collectionWithDocs({ [UID_A]: { chatId: CHAT } });
      if (name === "telegram_sends") {
        return {
          doc: () => ({ set: vi.fn().mockResolvedValue(undefined), update }),
          where: vi.fn().mockReturnValue({ get: vi.fn().mockResolvedValue({ docs: [] }) }),
        };
      }
      return collectionWithDocs({});
    });
    const slow = vi.fn().mockRejectedValue(new DOMException("aborted", "AbortError"));
    await expect(queueTelegramSend({ text: "halo", confirmed: true }, UID_A, { fetchFn: slow })).rejects.toMatchObject({
      status: 504,
    });
    expect(slow).toHaveBeenCalledOnce();
    expect(update).not.toHaveBeenCalled();
  });
});

describe("sendViaTelegramApi", () => {
  beforeEach(() => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "test-bot-token");
  });

  it("throws when the bot token is not configured", async () => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    await expect(sendViaTelegramApi(CHAT, "halo", { fetchFn: vi.fn() })).rejects.toBeInstanceOf(TelegramUpstreamError);
  });

  it("returns failures for Telegram rejections at any HTTP status", async () => {
    const blocked = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ ok: false, error_code: 403, description: "bot was blocked" }),
    });
    await expect(sendViaTelegramApi(CHAT, "halo", { fetchFn: blocked })).resolves.toEqual({
      ok: false,
      messageId: null,
    });
    const badToken = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ ok: false, error_code: 401, description: "Unauthorized" }),
    });
    await expect(sendViaTelegramApi(CHAT, "halo", { fetchFn: badToken })).resolves.toEqual({
      ok: false,
      messageId: null,
    });
  });

  it("maps network errors to 503 and timeouts to 504", async () => {
    const down = vi.fn().mockRejectedValue(new TypeError("down"));
    await expect(sendViaTelegramApi(CHAT, "halo", { fetchFn: down })).rejects.toMatchObject({ status: 503 });
    const slow = vi.fn().mockRejectedValue(new DOMException("aborted", "AbortError"));
    await expect(sendViaTelegramApi(CHAT, "halo", { fetchFn: slow })).rejects.toMatchObject({ status: 504 });
  });

  it("rejects malformed Telegram envelopes without leaking the token", async () => {
    const fetchFn = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ nope: 1 }) });
    const err = await sendViaTelegramApi(CHAT, "halo", { fetchFn }).catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 502 });
    expect((err as Error).message).not.toContain("test-bot-token");
  });
});
