import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteMessage, listMessages, MessagesApiError, saveMessage } from "./messages";

const SAVED = {
  id: "doc-1",
  ownerUid: "uid-1",
  text: "Air Makan",
  words: ["Air", "Makan"],
  predictionCount: 0,
  predictions: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("message client", () => {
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
    } as Response;
  }

  it("saves with a bearer token and returns the stored message", async () => {
    const seen: { url?: string; init?: RequestInit } = {};
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      seen.url = url;
      seen.init = init;
      return jsonResponse(201, SAVED);
    }) as typeof fetch;

    const result = await saveMessage("Air Makan", async () => "token-1");

    expect(result).toMatchObject({ id: "doc-1", text: "Air Makan" });
    expect(seen.url).toBe("http://localhost:4000/api/messages");
    expect(seen.init?.method).toBe("POST");
    expect((seen.init?.headers as Record<string, string>).Authorization).toBe("Bearer token-1");
    expect(seen.init?.body).toBe(JSON.stringify({ text: "Air Makan" }));
  });

  it("never sends any owner UID in the save body", async () => {
    let body = "";
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      body = init.body as string;
      return jsonResponse(201, SAVED);
    }) as typeof fetch;

    await saveMessage("Air", async () => "token-1");
    expect(body).not.toContain("ownerUid");
    expect(body).not.toContain("uid");
  });

  it("lists history with a bearer token", async () => {
    globalThis.fetch = (async () => jsonResponse(200, [SAVED])) as typeof fetch;
    const items = await listMessages(async () => "token-1");
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe("doc-1");
  });

  it("deletes by id with a bearer token", async () => {
    const seen: { url?: string; init?: RequestInit } = {};
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      seen.url = url;
      seen.init = init;
      return { ok: true, status: 204 } as Response;
    }) as typeof fetch;

    await deleteMessage("doc-1", async () => "token-1");
    expect(seen.url).toBe("http://localhost:4000/api/messages/doc-1");
    expect(seen.init?.method).toBe("DELETE");
  });

  it.each([401, 404, 500])("surfaces HTTP %s as MessagesApiError", async (status) => {
    globalThis.fetch = (async () => jsonResponse(status, { error: "x" })) as typeof fetch;
    const err = await saveMessage("Air", async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MessagesApiError);
    expect((err as MessagesApiError).status).toBe(status);
  });

  it("maps network failure to status 0", async () => {
    globalThis.fetch = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    const err = await listMessages(async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MessagesApiError);
    expect((err as MessagesApiError).status).toBe(0);
  });

  it("rejects malformed history bodies", async () => {
    globalThis.fetch = (async () => jsonResponse(200, [{ id: "x" }])) as typeof fetch;
    const err = await listMessages(async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(MessagesApiError);
    expect((err as MessagesApiError).status).toBe(502);
  });
});
