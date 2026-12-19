import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  TelegramApiError,
  getTelegramStatus,
  pairTelegram,
  sendTelegram,
  unlinkTelegram,
  validateSendText,
} from "./telegram";

describe("telegram client", () => {
  const realFetch = globalThis.fetch;

  beforeEach(() => {
    globalThis.fetch = realFetch;
    vi.restoreAllMocks();
  });

  function jsonResponse(status: number, body: unknown) {
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    };
  }

  it("pairs with a bearer token and validates the deep link", async () => {
    const seen: { url?: string; init?: RequestInit } = {};
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      seen.url = url;
      seen.init = init;
      return jsonResponse(201, { deepLink: "https://t.me/b?start=t", expiresAt: "2026-01-01T00:00:00.000Z" });
    }) as typeof fetch;
    const result = await pairTelegram(async () => "token-123");
    expect(seen.url).toContain("/api/messaging/telegram/pair");
    expect(seen.init?.method).toBe("POST");
    expect((seen.init?.headers as Record<string, string>).Authorization).toBe("Bearer token-123");
    expect(result.deepLink).toContain("https://t.me/");
  });

  it("reads link status without exposing chat IDs", async () => {
    let url = "";
    globalThis.fetch = (async (seen: string) => {
      url = seen;
      return jsonResponse(200, { linked: true, linkedAt: "2026-01-01T00:00:00.000Z" });
    }) as typeof fetch;
    await expect(getTelegramStatus(async () => "t")).resolves.toEqual({
      linked: true,
      linkedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(url).toContain("/api/messaging/telegram/status");
  });

  it("sends confirmed trimmed text and maps the receipt", async () => {
    let body = "";
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      body = String(init.body);
      return jsonResponse(200, { status: "delivered", telegramMessageId: 9, idempotencyKey: "k" });
    }) as typeof fetch;
    const result = await sendTelegram("  halo  ", async () => "t");
    expect(JSON.parse(body)).toEqual({ text: "halo", confirmed: true });
    expect(result).toEqual({ status: "delivered", telegramMessageId: 9, idempotencyKey: "k" });
  });

  it("rejects empty and overlong text client-side without fetching", async () => {
    globalThis.fetch = vi.fn() as unknown as typeof fetch;
    await expect(sendTelegram("   ", async () => "t")).rejects.toBeInstanceOf(TelegramApiError);
    await expect(sendTelegram("x".repeat(4097), async () => "t")).rejects.toBeInstanceOf(TelegramApiError);
    expect(validateSendText("ok")).toBeNull();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it.each([400, 401, 404, 409, 429, 502, 503])("surfaces HTTP %s as TelegramApiError", async (status) => {
    let url = "";
    globalThis.fetch = (async (seen: string) => {
      url = seen;
      return jsonResponse(status, { error: "nope" });
    }) as typeof fetch;
    const err = await getTelegramStatus(async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TelegramApiError);
    expect((err as TelegramApiError).status).toBe(status);
    expect((err as TelegramApiError).message).toBe("nope");
    expect(url).toContain("/api/messaging/telegram/status");
  });

  it("maps network failure to status 0", async () => {
    let url = "";
    globalThis.fetch = (async (seen: string) => {
      url = seen;
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    const err = await getTelegramStatus(async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TelegramApiError);
    expect((err as TelegramApiError).status).toBe(0);
    expect(url).toContain("/api/messaging/telegram/status");
  });

  it("rejects malformed success bodies", async () => {
    let url = "";
    globalThis.fetch = (async (seen: string) => {
      url = seen;
      return jsonResponse(200, { linked: "yes" });
    }) as typeof fetch;
    await expect(getTelegramStatus(async () => "t")).rejects.toBeInstanceOf(TelegramApiError);
    expect(url).toContain("/api/messaging/telegram/status");
  });

  it("unlinks with DELETE", async () => {
    let method = "";
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      method = String(init.method);
      return jsonResponse(204, null);
    }) as typeof fetch;
    await unlinkTelegram(async () => "t");
    expect(method).toBe("DELETE");
  });
});
