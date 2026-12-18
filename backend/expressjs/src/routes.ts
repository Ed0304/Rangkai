import { Response, Router } from "express";
import { AuthenticatedRequest, requireAuth } from "./middleware/requireAuth";
import { referenceVideoHandler } from "./services/referenceVideos";
import {
  predictErrorHandler,
  predictHandler,
  predictUpload,
} from "./services/predict";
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

// Message endpoints are private: requireAuth verifies the caller and the
// owner UID comes only from the verified token, never from client input.
router.post("/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const message = await createMessage(req.body, req.user?.uid ?? "");
    res.status(201).json(message);
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.get("/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const limit =
      typeof req.query.limit === "string" ? Number(req.query.limit) : undefined;
    const messages =
      limit === undefined
        ? await listMessages(req.user?.uid ?? "")
        : await listMessages(req.user?.uid ?? "", limit);
    res.json(messages);
  } catch (err) {
    handleServiceError(res, err);
  }
});

function routeId(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

router.get("/messages/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const message = await getMessageById(routeId(req.params.id), req.user?.uid ?? "");
    res.json(message);
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.delete("/messages/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await deleteMessage(routeId(req.params.id), req.user?.uid ?? "");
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

// Authenticated gesture recognition: accepts one video upload (memory only,
// never written to disk) and forwards it to the FastAPI inference service.
// Requires `Authorization: Bearer <token>`.
router.post("/predict", requireAuth, predictUpload.single("video"), predictHandler);

// Public reference clips for the references page: streams the team
// member's recorded video for one label. Local files only; 404 when absent.
router.get("/reference-videos/:label", referenceVideoHandler);

// Must stay last: maps prediction-pipeline and upload errors to safe
// responses. Other routes handle errors inline and never reach it.
router.use(predictErrorHandler);