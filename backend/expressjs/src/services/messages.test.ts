import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../config/firebase", () => ({ db: {} }));

import {
  createMessage,
  deleteMessage,
  getMessageById,
  listMessages,
  MessageNotFoundError,
  MessageValidationError,
} from "./messages";
import { db } from "../config/firebase";

const UID_A = "user-a-uid";
const UID_B = "user-b-uid";

function mockDb() {
  const mocked = db as unknown as {
    collection: ReturnType<typeof vi.fn>;
  };
  return mocked;
}

function seedDoc(id: string, data: Record<string, unknown>) {
  return {
    id,
    exists: true,
    data: () => data,
  };
}

describe("createMessage validation", () => {
  it("rejects empty text", async () => {
    await expect(createMessage({ text: "   " }, UID_A)).rejects.toBeInstanceOf(
      MessageValidationError,
    );
  });

  it("rejects overlong text", async () => {
    await expect(createMessage({ text: "x".repeat(2001) }, UID_A)).rejects.toBeInstanceOf(
      MessageValidationError,
    );
  });

  it("rejects non-array predictions", async () => {
    await expect(
      createMessage({ text: "hi", predictions: "nope" as never }, UID_A),
    ).rejects.toBeInstanceOf(MessageValidationError);
  });

  it("rejects out-of-range confidence", async () => {
    await expect(
      createMessage({ text: "hi", predictions: [{ label: "Air", confidence: 2 }] }, UID_A),
    ).rejects.toBeInstanceOf(MessageValidationError);
  });

  it("rejects a missing owner UID", async () => {
    await expect(createMessage({ text: "hi" }, "")).rejects.toBeInstanceOf(
      MessageValidationError,
    );
  });
});

describe("message ownership (User A vs User B)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("A creates with A's UID stamped server-side", async () => {
    const get = vi.fn().mockResolvedValue({
      data: () => ({
        ownerUid: UID_A,
        text: "Air",
        words: ["Air"],
        predictionCount: 0,
        predictions: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      }),
    });
    const add = vi.fn().mockResolvedValue({ id: "doc-1", get });
    mockDb().collection = vi.fn().mockReturnValue({ add });
    const message = await createMessage({ text: "Air" }, UID_A);
    expect(add).toHaveBeenCalledOnce();
    expect(add.mock.calls[0][0]).toMatchObject({ ownerUid: UID_A, text: "Air" });
    expect(message).toMatchObject({ id: "doc-1", ownerUid: UID_A });
  });

  it("ignores a spoofed owner UID in the request body", async () => {
    const get = vi.fn().mockResolvedValue({
      data: () => ({
        ownerUid: UID_A,
        text: "Air",
        words: ["Air"],
        predictionCount: 0,
        predictions: [],
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      }),
    });
    const add = vi.fn().mockResolvedValue({ id: "doc-1", get });
    mockDb().collection = vi.fn().mockReturnValue({ add });
    await createMessage({ text: "Air", ownerUid: UID_B } as never, UID_A);
    expect(add.mock.calls[0][0].ownerUid).toBe(UID_A);
  });

  it("A lists only A's records (query filtered by UID)", async () => {
    const where = vi.fn().mockReturnValue({ get: vi.fn().mockResolvedValue({ docs: [] }) });
    mockDb().collection = vi.fn().mockReturnValue({ where });
    await listMessages(UID_A, 10);
    expect(where).toHaveBeenCalledWith("ownerUid", "==", UID_A);
  });

  it("A reads A's record but B gets not-found for it", async () => {
    const data = {
      ownerUid: UID_A,
      text: "Air",
      words: ["Air"],
      predictionCount: 0,
      predictions: [],
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };
    const get = vi.fn().mockResolvedValue(seedDoc("doc-1", data));
    mockDb().collection = vi.fn().mockReturnValue({ doc: () => ({ get }) });
    await expect(getMessageById("doc-1", UID_A)).resolves.toMatchObject({ id: "doc-1" });
    await expect(getMessageById("doc-1", UID_B)).rejects.toBeInstanceOf(MessageNotFoundError);
  });

  it("B cannot delete A's record, and A can", async () => {
    const data = { ownerUid: UID_A, text: "Air" };
    const get = vi.fn().mockResolvedValue(seedDoc("doc-1", data));
    const del = vi.fn().mockResolvedValue(undefined);
    mockDb().collection = vi.fn().mockReturnValue({ doc: () => ({ get, delete: del }) });
    await expect(deleteMessage("doc-1", UID_B)).rejects.toBeInstanceOf(MessageNotFoundError);
    expect(del).not.toHaveBeenCalled();
    await deleteMessage("doc-1", UID_A);
    expect(del).toHaveBeenCalledOnce();
  });

  it("ownerless legacy records are unreadable to everyone", async () => {
    const get = vi.fn().mockResolvedValue(seedDoc("legacy-1", { text: "old" }));
    mockDb().collection = vi.fn().mockReturnValue({ doc: () => ({ get }) });
    await expect(getMessageById("legacy-1", UID_A)).rejects.toBeInstanceOf(
      MessageNotFoundError,
    );
    await expect(getMessageById("legacy-1", UID_B)).rejects.toBeInstanceOf(
      MessageNotFoundError,
    );
  });
});
