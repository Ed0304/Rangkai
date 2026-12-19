#!/bin/sh
# Railway boot script for the FastAPI inference service. Run from the repo
# root: sh backend/fastapi/start.sh
#
# The checkpoint (best.pt) and labels are git-ignored, so a fresh host has
# no weights. If WEIGHTS_URL / LABELS_URL are set, fetch them into the run
# directory the app expects; otherwise boot directly (local dev, where the
# files already exist) and let the app fail loudly if they are missing.
set -e

RUN_DIR="rangkai-ai/artifacts/run_resnet18_baseline"

if [ ! -f "$RUN_DIR/best.pt" ] && [ -n "$WEIGHTS_URL" ]; then
  mkdir -p "$RUN_DIR"
  echo "Downloading model weights..."
  curl -fsSL "$WEIGHTS_URL" -o "$RUN_DIR/best.pt"
fi

if [ ! -f "$RUN_DIR/labels.json" ] && [ -n "$LABELS_URL" ]; then
  mkdir -p "$RUN_DIR"
  echo "Downloading labels..."
  curl -fsSL "$LABELS_URL" -o "$RUN_DIR/labels.json"
fi

exec uvicorn backend.fastapi.app:app --host 0.0.0.0 --port "$PORT"
