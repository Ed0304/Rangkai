import { beforeEach, describe, expect, it, vi } from "vitest";
import { PredictApiError, predictViaApi, uploadFilename } from "./predictions";

describe("uploadFilename", () => {
  it("keeps real video filenames", () => {
    expect(uploadFilename("gesture.mp4", "video/mp4")).toBe("gesture.mp4");
    expect(uploadFilename("CLIP.WEBM", "video/webm")).toBe("CLIP.WEBM");
  });

  it("names extensionless webcam blobs by mime type", () => {
    expect(uploadFilename("Recording", "video/mp4")).toBe("clip.mp4");
    expect(uploadFilename("Recording", "video/webm")).toBe("clip.webm");
    expect(uploadFilename("Recording", "video/quicktime")).toBe("clip.mov");
    expect(uploadFilename("Recording", "")).toBe("clip.mp4");
  });
});

describe("predictViaApi", () => {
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

  const DIAGNOSTICS = {
    runnerUpLabel: 2,
    runnerUpGloss: "Cari",
    runnerUpGlossEn: "Search",
    runnerUpConfidence: 0.05,
    margin: 0.85,
    wouldAccept: true,
    thresholds: { minConfidence: 0.5, minMargin: 0.2 },
    diagnosticMode: true,
  };

  it("posts multipart video with a bearer token and maps the result", async () => {
    const seen: { url?: string; init?: RequestInit } = {};
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      seen.url = url;
      seen.init = init;
      return jsonResponse(200, {
        label: 0,
        gloss: "Air",
        glossEn: "Water",
        confidence: 0.9,
        diagnostics: DIAGNOSTICS,
      });
    }) as typeof fetch;

    const blob = new Blob(["bytes"], { type: "video/mp4" });
    const result = await predictViaApi(blob, "clip.mp4", async () => "token-123");

    expect(result).toEqual({
      label: "Air",
      glossEn: "Water",
      confidence: 0.9,
      mocked: false,
      diagnostics: DIAGNOSTICS,
    });
    expect(seen.url).toBe("http://localhost:4000/api/predict");
    expect(seen.init?.method).toBe("POST");
    expect((seen.init?.headers as Record<string, string>).Authorization).toBe("Bearer token-123");
    expect(seen.init?.body).toBeInstanceOf(FormData);
  });

  it.each([401, 413, 422, 503])("surfaces HTTP %s as PredictApiError", async (status) => {
    globalThis.fetch = (async () => jsonResponse(status, { error: "nope" })) as typeof fetch;
    const blob = new Blob(["bytes"], { type: "video/mp4" });
    const err = await predictViaApi(blob, "clip.mp4", async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PredictApiError);
    expect((err as PredictApiError).status).toBe(status);
  });

  it("maps network failure to status 0", async () => {
    globalThis.fetch = (async () => {
      throw new TypeError("fetch failed");
    }) as typeof fetch;
    const blob = new Blob(["bytes"], { type: "video/mp4" });
    const err = await predictViaApi(blob, "clip.mp4", async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PredictApiError);
    expect((err as PredictApiError).status).toBe(0);
  });

  it("rejects malformed success bodies", async () => {
    globalThis.fetch = (async () => jsonResponse(200, { label: "Air" })) as typeof fetch;
    const blob = new Blob(["bytes"], { type: "video/mp4" });
    const err = await predictViaApi(blob, "clip.mp4", async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PredictApiError);
    expect((err as PredictApiError).status).toBe(502);
  });

  it.each([
    ["missing diagnostics", { label: 0, gloss: "Air", glossEn: "Water", confidence: 0.9 }],
    ["non-boolean verdict", { label: 0, gloss: "Air", glossEn: "Water", confidence: 0.9,
      diagnostics: { ...DIAGNOSTICS, wouldAccept: "yes" } }],
    ["out-of-range margin", { label: 0, gloss: "Air", glossEn: "Water", confidence: 0.9,
      diagnostics: { ...DIAGNOSTICS, margin: 2 } }],
    ["missing thresholds", { label: 0, gloss: "Air", glossEn: "Water", confidence: 0.9,
      diagnostics: { ...DIAGNOSTICS, thresholds: undefined } }],
  ])("rejects success bodies with %s", async (_name, body) => {
    globalThis.fetch = (async () => jsonResponse(200, body)) as typeof fetch;
    const blob = new Blob(["bytes"], { type: "video/mp4" });
    const err = await predictViaApi(blob, "clip.mp4", async () => "t").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(PredictApiError);
    expect((err as PredictApiError).status).toBe(502);
  });
});
