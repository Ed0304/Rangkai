import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config/firebase", () => ({ db: {} }));
vi.mock("firebase-admin/auth", () => ({ getAuth: vi.fn() }));

import { getAuth } from "firebase-admin/auth";
import { AuthenticatedRequest, requireAuth } from "./requireAuth";

function mockRes() {
  const state = { statusCode: 0, body: undefined as unknown };
  return {
    res: {
      status: (code: number) => {
        state.statusCode = code;
        return { json: (body: unknown) => void (state.body = body) };
      },
    },
    state,
  };
}

describe("requireAuth", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("rejects a missing Authorization header", async () => {
    const { res, state } = mockRes();
    const next = vi.fn();
    await requireAuth({ headers: {} } as AuthenticatedRequest, res as never, next);
    expect(state.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects a non-Bearer scheme", async () => {
    const { res, state } = mockRes();
    const next = vi.fn();
    await requireAuth(
      { headers: { authorization: "Basic abc" } } as AuthenticatedRequest,
      res as never,
      next,
    );
    expect(state.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("rejects an invalid token", async () => {
    vi.mocked(getAuth).mockReturnValue({
      verifyIdToken: vi.fn().mockRejectedValue(new Error("bad token")),
    } as never);
    const { res, state } = mockRes();
    const next = vi.fn();
    await requireAuth(
      { headers: { authorization: "Bearer bad" } } as AuthenticatedRequest,
      res as never,
      next,
    );
    expect(state.statusCode).toBe(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("attaches the verified user and continues", async () => {
    vi.mocked(getAuth).mockReturnValue({
      verifyIdToken: vi.fn().mockResolvedValue({ uid: "uid-1", email: "a@x.com", name: "A" }),
    } as never);
    const { res } = mockRes();
    const next = vi.fn();
    const req = { headers: { authorization: "Bearer good" } } as AuthenticatedRequest;
    await requireAuth(req, res as never, next);
    expect(next).toHaveBeenCalledOnce();
    expect(req.user).toEqual({ uid: "uid-1", email: "a@x.com", displayName: "A" });
  });
});
