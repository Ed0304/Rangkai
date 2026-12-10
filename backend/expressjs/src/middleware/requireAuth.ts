import { NextFunction, Request, Response } from "express";
import { getAuth } from "firebase-admin/auth";
import "../config/firebase";

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  displayName?: string;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

// Verifies the Firebase ID token from `Authorization: Bearer <token>` and
// attaches the verified user to the request. Rejects missing/invalid tokens
// with 401 so protected routes only run for authenticated callers.
export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing Authorization Bearer token." });
    return;
  }
  const token = header.slice("Bearer ".length).trim();
  if (token.length === 0) {
    res.status(401).json({ error: "Missing Authorization Bearer token." });
    return;
  }
  try {
    const decoded = await getAuth().verifyIdToken(token);
    req.user = { uid: decoded.uid, email: decoded.email, displayName: decoded.name };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token." });
  }
}
