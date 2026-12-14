import multer from "multer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FASTAPI_TIMEOUT_MS,
  FetchFn,
  forwardToFastApi,
  mapPredictResponse,
  predictErrorHandler,
  predictHandler,
  PredictError,
  PredictFile,
  validatePredictFile,
} from "./predict";

const INTERNAL_URL = "http://internal-host:9999";

function makeFile(overrides: Partial<PredictFile> = {}): PredictFile {
  return {
    buffer: Buffer.from("fake-video-bytes"),
    originalname: "clip.mp4",
    mimetype: "video/mp4",
    size: 17,
    ...overrides,
  };
}

const FASTAPI_BODY = {
  label: 0,
  gloss: "Air",
  gloss_en: "Water",
  confidence: 0.635,
  frames_decoded: 65,
  frames_used: 16,
  checkpoint_epoch: 18,
  runner_up_label: 2,
  runner_up_gloss: "Cari",
  runner_up_gloss_en: "Search",
  runner_up_confidence: 0.056,
  margin: 0.579,
  would_accept: true,
  thresholds: { min_confidence: 0.5, min_margin: 0.2 },
  diagnostic_mode: true,
};

const MAPPED_BODY = {
  label: 0,
  gloss: "Air",
  glossEn: "Water",
  confidence: 0.635,
  diagnostics: {
    runnerUpLabel: 2,
    runnerUpGloss: "Cari",
    runnerUpGlossEn: "Search",
    runnerUpConfidence: 0.056,
    margin: 0.579,
    wouldAccept: true,
    thresholds: { minConfidence: 0.5, minMargin: 0.2 },
    diagnosticMode: true,
  },
};

function stubFetch(handler: (url: string, init: RequestInit) => unknown): FetchFn {
  return (async (url: string, init: RequestInit) => handler(url, init)) as FetchFn;
}

function okResponse(body: unknown = FASTAPI_BODY) {
  return { ok: true, status: 200, json: async () => body };
}

describe("validatePredictFile", () => {
  it("rejects a missing file", () => {
    expect(() => validatePredictFile(undefined)).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
  });
  it("rejects an empty file", () => {
    expect(() => validatePredictFile(makeFile({ size: 0 }))).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
  });
  it.each(["video/mp4", "video/webm", "video/quicktime"])("accepts %s", (mimetype) => {
    expect(() => validatePredictFile(makeFile({ mimetype }))).not.toThrow();
  });
  it("rejects non-video types", () => {
    expect(() => validatePredictFile(makeFile({ mimetype: "image/png" }))).toThrowError(
      expect.objectContaining({ status: 400 }),
    );
  });
  it("rejects oversized uploads", () => {
    expect(() =>
      validatePredictFile(makeFile({ size: 51 * 1024 * 1024 })),
    ).toThrowError(expect.objectContaining({ status: 413 }));
  });
});

describe("mapPredictResponse", () => {
  it("maps the FastAPI contract and drops extras", () => {
    expect(mapPredictResponse(FASTAPI_BODY)).toEqual(MAPPED_BODY);
  });
  it("forwards would_accept as received without recalculating", () => {
    // Margin 0.01 would fail the 0.2 threshold, yet the mapper must keep
    // the upstream verdict untouched: the rule lives in FastAPI only.
    const body = { ...FASTAPI_BODY, margin: 0.01, would_accept: true };
    expect(mapPredictResponse(body).diagnostics).toMatchObject({
      margin: 0.01,
      wouldAccept: true,
    });
  });
  it.each([
    ["non-object", 42],
    ["missing fields", { label: 0 }],
    ["label out of range", { ...FASTAPI_BODY, label: 32 }],
    ["non-integer label", { ...FASTAPI_BODY, label: 1.5 }],
    ["empty gloss", { ...FASTAPI_BODY, gloss: "" }],
    ["missing gloss_en", { ...FASTAPI_BODY, gloss_en: undefined }],
    ["confidence above 1", { ...FASTAPI_BODY, confidence: 2 }],
    ["negative confidence", { ...FASTAPI_BODY, confidence: -0.1 }],
    ["NaN confidence", { ...FASTAPI_BODY, confidence: NaN }],
    ["missing diagnostics", { label: 0, gloss: "Air", gloss_en: "Water", confidence: 0.6 }],
    ["runner-up out of range", { ...FASTAPI_BODY, runner_up_label: 99 }],
    ["empty runner-up gloss", { ...FASTAPI_BODY, runner_up_gloss: "" }],
    ["negative runner-up confidence", { ...FASTAPI_BODY, runner_up_confidence: -0.2 }],
    ["margin above 1", { ...FASTAPI_BODY, margin: 1.5 }],
    ["NaN margin", { ...FASTAPI_BODY, margin: NaN }],
    ["non-boolean would_accept", { ...FASTAPI_BODY, would_accept: "yes" }],
    ["missing thresholds", { ...FASTAPI_BODY, thresholds: undefined }],
    ["threshold out of range", { ...FASTAPI_BODY, thresholds: { min_confidence: 2, min_margin: 0.2 } }],
    ["non-boolean diagnostic_mode", { ...FASTAPI_BODY, diagnostic_mode: 1 }],
  ])("rejects %s with 502", (_name, body) => {
    expect(() => mapPredictResponse(body)).toThrowError(
      expect.objectContaining({ status: 502 }),
    );
  });
});

describe("forwardToFastApi", () => {
  const file = makeFile();

  it("posts multipart video and returns the mapped result", async () => {
    const seen: { url?: string; init?: RequestInit } = {};
    const fetchFn = stubFetch((url, init) => {
      seen.url = url;
      seen.init = init;
      return okResponse();
    });
    const webm = makeFile({ originalname: "gesture.webm", mimetype: "video/webm" });
    const result = await forwardToFastApi(webm, INTERNAL_URL, 1000, fetchFn);
    expect(result).toEqual(MAPPED_BODY);
    expect(seen.url).toBe(`${INTERNAL_URL}/predict`);
    expect(seen.init?.method).toBe("POST");
    expect(seen.init?.body).toBeInstanceOf(FormData);
    const part = (seen.init?.body as FormData).get("video") as File;
    expect(part.name).toBe("gesture.webm");
    expect(part.type).toBe("video/webm");
  });

  it.each([400, 413, 422])("passes upstream %s through with its detail", async (status) => {
    const fetchFn = stubFetch(() => ({
      ok: false,
      status,
      json: async () => ({ detail: "upstream says no" }),
    }));
    await expect(forwardToFastApi(file, INTERNAL_URL, 1000, fetchFn)).rejects.toMatchObject({
      status,
      message: "upstream says no",
    });
  });

  it("replaces non-string upstream details with a generic message", async () => {
    const fetchFn = stubFetch(() => ({
      ok: false,
      status: 422,
      json: async () => ({ detail: { weird: true } }),
    }));
    await expect(forwardToFastApi(file, INTERNAL_URL, 1000, fetchFn)).rejects.toMatchObject({
      status: 422,
      message: "Request rejected by the recognition service.",
    });
  });

  it("maps upstream 500 to 502", async () => {
    const fetchFn = stubFetch(() => ({ ok: false, status: 500, json: async () => ({}) }));
    await expect(forwardToFastApi(file, INTERNAL_URL, 1000, fetchFn)).rejects.toMatchObject({
      status: 502,
    });
  });

  it("maps invalid upstream JSON to 502", async () => {
    const fetchFn = stubFetch(() => ({
      ok: true,
      status: 200,
      json: async () => {
        throw new Error("bad json");
      },
    }));
    await expect(forwardToFastApi(file, INTERNAL_URL, 1000, fetchFn)).rejects.toMatchObject({
      status: 502,
    });
  });

  it("maps connection failure to 503", async () => {
    const fetchFn = stubFetch(() => {
      throw new TypeError("fetch failed");
    });
    await expect(forwardToFastApi(file, INTERNAL_URL, 1000, fetchFn)).rejects.toMatchObject({
      status: 503,
    });
  });

  it("maps timeout to 504", async () => {
    const fetchFn = stubFetch((_url, init) => {
      const signal = init.signal as AbortSignal;
      return new Promise((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError")));
      });
    });
    await expect(forwardToFastApi(file, INTERNAL_URL, 20, fetchFn)).rejects.toMatchObject({
      status: 504,
    });
  });

  it("never leaks the FastAPI address in errors", async () => {
    const failing: FetchFn[] = [
      stubFetch(() => {
        throw new TypeError(`fetch failed for ${INTERNAL_URL}`);
      }),
      stubFetch(() => ({ ok: false, status: 500, json: async () => ({}) })),
    ];
    for (const fetchFn of failing) {
      const err: unknown = await forwardToFastApi(file, INTERNAL_URL, 1000, fetchFn).catch(
        (e: unknown) => e,
      );
      expect(err).toBeInstanceOf(PredictError);
      expect((err as PredictError).message).not.toContain("internal-host");
    }
  });
});

describe("predictHandler", () => {
  const realFetch = globalThis.fetch;

  function mockRes() {
    const res = { statusCode: 0, body: undefined as unknown };
    return {
      res: {
        status: (code: number) => {
          res.statusCode = code;
          return { json: (body: unknown) => void (res.body = body) };
        },
        json: (body: unknown) => void (res.body = body),
      },
      state: res,
    };
  }

  beforeEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.FASTAPI_URL;
  });

  it("passes a missing file to error handling with 400", async () => {
    const { res } = mockRes();
    const next = vi.fn();
    await predictHandler({ file: undefined } as never, res as never, next);
    expect(next).toHaveBeenCalledOnce();
    expect(next.mock.calls[0][0]).toMatchObject({ status: 400 });
  });

  it("returns a generic 500 when FASTAPI_URL is missing", async () => {
    const { res, state } = mockRes();
    const next = vi.fn();
    await predictHandler({ file: makeFile() } as never, res as never, next);
    expect(state.statusCode).toBe(500);
    expect(state.body).toEqual({ error: "Prediction failed." });
    expect(next).not.toHaveBeenCalled();
  });

  it("forwards and returns the mapped prediction", async () => {
    process.env.FASTAPI_URL = INTERNAL_URL;
    globalThis.fetch = stubFetch(() => okResponse()) as typeof fetch;
    const { res, state } = mockRes();
    const next = vi.fn();
    await predictHandler({ file: makeFile() } as never, res as never, next);
    expect(state.body).toEqual(MAPPED_BODY);
    expect(next).not.toHaveBeenCalled();
  });

  it("uses the configured timeout", () => {
    expect(FASTAPI_TIMEOUT_MS).toBe(120_000);
  });
});

describe("predictErrorHandler", () => {
  function mockRes() {
    const res = { statusCode: 0, body: undefined as unknown };
    return {
      res: {
        status: (code: number) => {
          res.statusCode = code;
          return { json: (body: unknown) => void (res.body = body) };
        },
      },
      state: res,
    };
  }

  it("renders PredictError with its status", () => {
    const { res, state } = mockRes();
    const next = vi.fn();
    predictErrorHandler(new PredictError(422, "bad clip"), {} as never, res as never, next);
    expect(state.statusCode).toBe(422);
    expect(state.body).toEqual({ error: "bad clip" });
    expect(next).not.toHaveBeenCalled();
  });

  it("maps Multer LIMIT_FILE_SIZE to 413", () => {
    const { res, state } = mockRes();
    predictErrorHandler(new multer.MulterError("LIMIT_FILE_SIZE"), {} as never, res as never, vi.fn());
    expect(state.statusCode).toBe(413);
  });

  it("maps other Multer errors to 400", () => {
    const { res, state } = mockRes();
    predictErrorHandler(new multer.MulterError("LIMIT_FILE_COUNT"), {} as never, res as never, vi.fn());
    expect(state.statusCode).toBe(400);
  });

  it("passes unrelated errors down the chain", () => {
    const { res } = mockRes();
    const next = vi.fn();
    const err = new Error("boom");
    predictErrorHandler(err, {} as never, res as never, next);
    expect(next).toHaveBeenCalledWith(err);
  });
});
