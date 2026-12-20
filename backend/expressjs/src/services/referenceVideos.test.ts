import { describe, expect, it, vi } from "vitest";
import { referenceVideoFileName, referenceVideoHandler } from "./referenceVideos";

describe("referenceVideoFileName", () => {
  it("maps labels 0-31 to signer5 sample16 files", () => {
    expect(referenceVideoFileName(0)).toBe("signer5_label0_sample16.mp4");
    expect(referenceVideoFileName(17)).toBe("signer5_label17_sample16.mp4");
    expect(referenceVideoFileName(31)).toBe("signer5_label31_sample16.mp4");
  });

  it("rejects out-of-range and non-integer labels", () => {
    expect(referenceVideoFileName(-1)).toBeNull();
    expect(referenceVideoFileName(32)).toBeNull();
    expect(referenceVideoFileName(1.5)).toBeNull();
    expect(referenceVideoFileName(Number.NaN)).toBeNull();
  });
});

describe("referenceVideoHandler", () => {
  type HandlerRequest = Parameters<typeof referenceVideoHandler>[0];
  function mockReq(label: string): HandlerRequest {
    return { params: { label } } as unknown as HandlerRequest;
  }
  function mockRes() {
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      redirect: vi.fn().mockReturnThis(),
      sendFile: vi.fn().mockReturnThis(),
    };
    return res as unknown as {
      status: ReturnType<typeof vi.fn>;
      json: ReturnType<typeof vi.fn>;
      redirect: ReturnType<typeof vi.fn>;
      sendFile: ReturnType<typeof vi.fn>;
    } & Parameters<typeof referenceVideoHandler>[1];
  }

  it("redirects to the hosted clip when a base URL is configured", () => {
    vi.stubEnv("REFERENCE_VIDEOS_BASE_URL", "https://cdn.example.com/clips/");
    const req = mockReq("7");
    const res = mockRes();
    referenceVideoHandler(req, res);
    expect(res.redirect).toHaveBeenCalledWith("https://cdn.example.com/clips/signer5_label7_sample16.mp4");
    expect(res.sendFile).not.toHaveBeenCalled();
  });

  it("serves local files when no base URL is configured", () => {
    vi.stubEnv("REFERENCE_VIDEOS_BASE_URL", "");
    const req = mockReq("7");
    const res = mockRes();
    referenceVideoHandler(req, res);
    expect(res.redirect).not.toHaveBeenCalled();
    expect(res.sendFile).toHaveBeenCalledOnce();
    expect(String(res.sendFile.mock.calls[0][0])).toContain("signer5_label7_sample16.mp4");
  });

  it("rejects invalid labels before any redirect", () => {
    vi.stubEnv("REFERENCE_VIDEOS_BASE_URL", "https://cdn.example.com/clips");
    const req = mockReq("99");
    const res = mockRes();
    referenceVideoHandler(req, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.redirect).not.toHaveBeenCalled();
    expect(res.sendFile).not.toHaveBeenCalled();
  });
});
