// Authenticated message client: save the composed text and read the
// caller's own history. Ownership is enforced server-side from the Firebase
// token; this client never sends any UID.
export interface SavedMessage {
  id: string;
  text: string;
  words: string[];
  createdAt: string;
  updatedAt: string;
}

export class MessagesApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "MessagesApiError";
    this.status = status;
  }
}

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function authorized(
  path: string,
  getToken: () => Promise<string>,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getToken();
  try {
    return await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new MessagesApiError(0, "Message service unreachable.");
  }
}

function isSavedMessage(value: unknown): value is SavedMessage {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.text === "string" &&
    Array.isArray(v.words) &&
    typeof v.createdAt === "string" &&
    typeof v.updatedAt === "string"
  );
}

export async function saveMessage(
  text: string,
  getToken: () => Promise<string>,
): Promise<SavedMessage> {
  const response = await authorized(
    "/api/messages",
    getToken,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    },
  );
  if (!response.ok) {
    throw new MessagesApiError(response.status, `Save failed (${response.status}).`);
  }
  const json: unknown = await response.json();
  if (!isSavedMessage(json)) {
    throw new MessagesApiError(502, "Invalid save response.");
  }
  return json;
}

export async function listMessages(
  getToken: () => Promise<string>,
): Promise<SavedMessage[]> {
  const response = await authorized("/api/messages", getToken);
  if (!response.ok) {
    throw new MessagesApiError(response.status, `Load failed (${response.status}).`);
  }
  const json: unknown = await response.json();
  if (!Array.isArray(json) || !json.every(isSavedMessage)) {
    throw new MessagesApiError(502, "Invalid history response.");
  }
  return json;
}

export async function deleteMessage(
  id: string,
  getToken: () => Promise<string>,
): Promise<void> {
  const response = await authorized(`/api/messages/${encodeURIComponent(id)}`, getToken, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new MessagesApiError(response.status, `Delete failed (${response.status}).`);
  }
}
