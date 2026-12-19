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
import {
  TelegramConflictError,
  TelegramNotFoundError,
  TelegramUpstreamError,
  TelegramValidationError,
  completePairingAndWelcome,
  createPairingToken,
  getTelegramStatus,
  parseStartUpdate,
  pairingDeepLink,
  queueTelegramSend,
  unlinkTelegram,
  webhookSecretValid,
} from "./services/telegram";

export const router = Router();

router.get("/health", (_req, res) => {
  res.json({ ok: true });
});

function handleServiceError(res: Response, err: unknown): void {
  if (err instanceof MessageValidationError) {
    res.status(400).json({ error: err.message });
  } else if (err instanceof MessageNotFoundError) {
    res.status(404).json({ error: err.message });
  } else if (err instanceof TelegramValidationError) {
    res.status(400).json({ error: err.message });
  } else if (err instanceof TelegramNotFoundError) {
    res.status(404).json({ error: err.message });
  } else if (err instanceof TelegramConflictError) {
    res.status(409).json({ error: err.message });
  } else if (err instanceof TelegramUpstreamError) {
    res.status(err.status).json({ error: err.message });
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

// Telegram messaging MVP: pairing links, connection status, sending, and
// the Telegram update webhook. Pairing and sending bind to the verified
// token UID; the destination chat ID always comes from Firestore, never
// from client input.
router.post("/messaging/telegram/pair", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const botUsername = process.env.TELEGRAM_BOT_USERNAME ?? "";
    if (botUsername.length === 0) {
      res.status(500).json({ error: "Telegram is not configured on this server." });
      return;
    }
    const { token, expiresAt } = await createPairingToken(req.user?.uid ?? "");
    res.status(201).json({ deepLink: pairingDeepLink(botUsername, token), expiresAt });
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.get("/messaging/telegram/status", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    res.json(await getTelegramStatus(req.user?.uid ?? ""));
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.delete("/messaging/telegram/unlink", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await unlinkTelegram(req.user?.uid ?? "");
    res.status(204).end();
  } catch (err) {
    handleServiceError(res, err);
  }
});

router.post("/messaging/telegram/send", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const result = await queueTelegramSend(
      { text: req.body?.text, confirmed: req.body?.confirmed },
      req.user?.uid ?? "",
    );
    res.json(result);
  } catch (err) {
    handleServiceError(res, err);
  }
});

// Sole Telegram update consumer: validates the secret-token header, then
// consumes /start pairing payloads. Always answers 200 after auth so
// Telegram does not retry malformed or stale updates.
router.post("/messaging/telegram/updates", async (req, res) => {
  try {
    if (!webhookSecretValid(req.header("X-Telegram-Bot-Api-Secret-Token"))) {
      res.status(401).json({ error: "Invalid webhook secret." });
      return;
    }
    const payload = parseStartUpdate(req.body);
    if (payload === null) {
      res.json({ ok: true, ignored: true });
      return;
    }
    const result = await completePairingAndWelcome(payload);
    res.json({ ok: true, paired: result.paired, reason: result.reason });
  } catch (err) {
    handleServiceError(res, err);
  }
});

// Must stay last: maps prediction-pipeline and upload errors to safe
// responses. Other routes handle errors inline and never reach it.
router.use(predictErrorHandler);