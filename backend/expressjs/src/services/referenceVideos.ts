import path from "path";
import { Request, Response } from "express";

// Serves the team member's recorded reference clips (signer 5, one per
// class) to the public references page. Local dataset files only — this
// endpoint exists for local/demo use and 404s when a file is absent.

export const REFERENCE_SIGNER = 5;
export const REFERENCE_SAMPLE = 16;
export const NUM_LABELS = 32;

export function referenceVideoFileName(label: number): string | null {
  if (!Number.isInteger(label) || label < 0 || label >= NUM_LABELS) {
    return null;
  }
  return `signer${REFERENCE_SIGNER}_label${label}_sample${REFERENCE_SAMPLE}.mp4`;
}

export function referenceVideosDir(): string {
  if (process.env.REFERENCE_VIDEOS_DIR) {
    return process.env.REFERENCE_VIDEOS_DIR;
  }
  // src/services/*.ts and dist/services/*.js both sit four levels below
  // the repo root, so this resolves identically under tsx and node.
  return path.resolve(
    __dirname,
    "..",
    "..",
    "..",
    "..",
    "rangkai-ai",
    "dataset",
    "raw",
    "wl-bisindo",
  );
}

export function referenceVideoHandler(req: Request, res: Response): void {
  const label = Number(req.params.label);
  const fileName = referenceVideoFileName(label);
  if (fileName === null) {
    res.status(400).json({ error: "Label must be an integer 0-31." });
    return;
  }
  // sendFile handles Range requests, so browsers can seek the video.
  res.sendFile(path.join(referenceVideosDir(), fileName), (err) => {
    if (err && !res.headersSent) {
      res.status(404).json({ error: "Reference video not found." });
    }
  });
}
