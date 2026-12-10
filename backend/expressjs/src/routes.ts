import { Response, Router } from "express";
import { AuthenticatedRequest, requireAuth } from "./middleware/requireAuth";
import {
  MessageNotFoundError,
  MessageValidationError,
  createMessage,
  deleteMessage,
  getMessageById,
  listMessages,
} from "./services/messages";

export const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true });
});

function handleServiceError(res: Response, err: unknown): void {
  if (err instanceof MessageValidationError) {
    res.status(400).json({ error: err.message });
  } else if (err instanceof MessageNotFoundError) {
    res.status(404).json({ error: err.message });
  } else {
    console.error("Unexpected service error:", err);
    res.status(500).json({ error: "Internal server error." });
  }
}

router.post("/messages", async (req, res) => {
  try {
    const message = await createMessage(req.body);
    res.status(201).json(message);
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.get("/messages", async (req, res) => {
  try {
    const limit =
      typeof req.query.limit === "string" ? Number(req.query.limit) : undefined;
    const messages =
      limit === undefined ? await listMessages() : await listMessages(limit);
    res.json(messages);
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.get("/messages/:id", async (req, res) => {
  try {
    const message = await getMessageById(req.params.id);
    res.json(message);
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.delete("/messages/:id", async (req, res) => {
  try {
    await deleteMessage(req.params.id);
    res.status(204).end();
  } catch (err) {
    handleServiceError(res, err);
  }
});

// Proof-of-wiring endpoint: returns the Firebase user verified from the
// caller's ID token. Requires `Authorization: Bearer <token>`.
router.get("/me", requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    uid: req.user?.uid,
    email: req.user?.email ?? null,
    displayName: req.user?.displayName ?? null,
  });
});

router.get("/profile", (_req, res) => {
  res.json({name:"John Doe", email: "john.doe@example.com"}); //Placeholder
});

router.post("/register", (_req, res) =>{
  res.json({message:"Account registered successfully"}) //Alert messages
});

router.patch("/profile", (_req, res) =>{
  res.json({message:"Profile updated successfully"}) //Alert messages
});