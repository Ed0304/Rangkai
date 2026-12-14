"""Rangkai BISINDO inference service.

Serves the trained ResNet18 baseline (epoch-18 best checkpoint) over HTTP.
Preprocessing and aggregation are identical to training/evaluation:
16 deterministic frame indices, short-side 256 resize, 224 center crop,
ImageNet normalization, temporal mean of frame probabilities.

Run from the repo root:
  .venv/Scripts/python.exe -m uvicorn backend.fastapi.app:app --port 8000

Endpoints:
  GET  /health    service + model status
  POST /predict   multipart video upload (MP4/WebM/MOV, sniffed by content)
                  -> {label, gloss, gloss_en, confidence}
"""

import json
import os
import sys
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

# Writable per-project torch cache (home may not be writable, e.g. sandboxes
# and containers). Must precede the torch import below.
os.environ.setdefault(
    "TORCH_HOME",
    str(Path(__file__).resolve().parent.parent.parent
        / "rangkai-ai" / ".cache" / "torch"))

import cv2
import torch
from fastapi import FastAPI, File, HTTPException, UploadFile
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "rangkai-ai"))

from src.dataset import eval_video_transform  # noqa: E402
from src.model import NUM_CLASSES, VideoClassifier  # noqa: E402
from src.preprocessing import NUM_FRAMES, sample_frame_indices  # noqa: E402

RUN_DIR = ROOT / "rangkai-ai" / "artifacts" / "run_resnet18_baseline"
MAX_VIDEO_BYTES = 50 * 1024 * 1024  # 50 MB; dataset clips average ~1.3 MB

_state: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    _load_model()  # once per service start, never per request
    yield
    _state.clear()


app = FastAPI(title="Rangkai BISINDO Inference", lifespan=lifespan)


def _read_threshold(name: str, default: float) -> float:
    raw = os.environ.get(name)
    if raw is None or raw == "":
        return default
    try:
        value = float(raw)
    except ValueError:
        raise RuntimeError(
            f"Invalid {name}={raw!r}: must be a number in [0, 1].") from None
    if not (0.0 <= value <= 1.0) or value != value:  # NaN fails the comparison
        raise RuntimeError(
            f"Invalid {name}={raw!r}: must be a number in [0, 1].")
    return value


def load_thresholds() -> dict:
    """Experimental diagnostic thresholds; invalid config fails at startup."""
    return {
        "min_confidence": _read_threshold("RANGKAI_MIN_CONFIDENCE", 0.50),
        "min_margin": _read_threshold("RANGKAI_MIN_MARGIN", 0.20),
    }


def _load_model() -> None:
    labels_path = RUN_DIR / "labels.json"
    weights_path = RUN_DIR / "best.pt"
    if not labels_path.exists():
        raise FileNotFoundError(f"Missing class map: {labels_path}")
    if not weights_path.exists():
        raise FileNotFoundError(f"Missing checkpoint: {weights_path}")
    thresholds = load_thresholds()
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    ckpt = torch.load(weights_path, map_location=device, weights_only=False)
    model = VideoClassifier(NUM_CLASSES).to(device)
    model.load_state_dict(ckpt["model_state"])
    model.eval()
    with open(labels_path) as fh:
        labels = json.load(fh)
    _state.update({
        "model": model,
        "device": device,
        "labels": {entry["label"]: entry for entry in labels},
        "checkpoint_epoch": ckpt.get("epoch"),
        "thresholds": thresholds,
    })


@app.get("/health")
def health() -> dict:
    return {
        "ok": True,
        "model_loaded": "model" in _state,
        "device": str(_state.get("device", "unloaded")),
        "checkpoint_epoch": _state.get("checkpoint_epoch"),
        "num_classes": NUM_CLASSES,
    }


def _decode_all_frames(path: Path) -> list:
    cap = cv2.VideoCapture(str(path))
    if not cap.isOpened():
        raise ValueError("Cannot open video file.")
    frames = []
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            frames.append(frame)
    finally:
        cap.release()
    if not frames:
        raise ValueError("No decodable frames in video.")
    return frames


def _preprocess(frames: list) -> torch.Tensor:
    from src.preprocessing import resize_short_side

    keep = sample_frame_indices(len(frames), NUM_FRAMES)
    pil_frames = []
    for i in keep:
        resized = resize_short_side(frames[i])
        pil_frames.append(Image.fromarray(cv2.cvtColor(resized, cv2.COLOR_BGR2RGB)))
    return eval_video_transform(pil_frames).unsqueeze(0)  # (1, 16, 3, 224, 224)


ALLOWED_EXTENSIONS = (".mp4", ".webm", ".mov")
ALLOWED_CONTENT_TYPES = ("video/mp4", "video/webm", "video/quicktime",
                         "application/mp4", "application/octet-stream")


def validate_upload(filename: str | None, content_type: str | None, n_bytes: int) -> None:
    """Sync upload gate (status codes asserted by test_inference.py)."""
    if not (filename or "").lower().endswith(ALLOWED_EXTENSIONS):
        raise HTTPException(status_code=400,
                            detail="Only .mp4, .webm, or .mov uploads are accepted.")
    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400,
                            detail=f"Unsupported content type: {content_type}.")
    if n_bytes == 0:
        raise HTTPException(status_code=400, detail="Empty upload.")
    if n_bytes > MAX_VIDEO_BYTES:
        raise HTTPException(status_code=413,
                            detail=f"Video exceeds {MAX_VIDEO_BYTES // (1024 * 1024)} MB.")


def decide_would_accept(confidence: float, margin: float, thresholds: dict) -> bool:
    """Diagnostic acceptance rule (informational only; never gates output)."""
    return bool(confidence >= thresholds["min_confidence"]
                and margin >= thresholds["min_margin"])


def infer_video(data: bytes) -> dict:
    """Sync decode -> preprocess -> predict used by POST /predict."""
    tmp = tempfile.NamedTemporaryFile(suffix=".mp4", delete=False)
    try:
        tmp.write(data)
        tmp.close()
        try:
            frames = _decode_all_frames(Path(tmp.name))
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc))
        batch = _preprocess(frames).to(_state["device"])
        model: VideoClassifier = _state["model"]
        with torch.no_grad():
            probs = model.predict_video_proba(batch)[0]
        # Diagnostic-only top-2/margin from the aggregated video-level
        # probabilities. would_accept is informational: the top-1 prediction
        # below is returned unchanged regardless of its value.
        top2 = torch.topk(probs, 2)
        label = int(top2.indices[0].item())
        runner_up = int(top2.indices[1].item())
        entry = _state["labels"][label]
        runner_entry = _state["labels"][runner_up]
        confidence = float(probs[label].item())
        runner_up_confidence = float(probs[runner_up].item())
        margin = confidence - runner_up_confidence
        thresholds = _state["thresholds"]
        would_accept = decide_would_accept(confidence, margin, thresholds)
        return {
            "label": label,
            "gloss": entry["gloss"],
            "gloss_en": entry["english"],
            "confidence": round(confidence, 4),
            "frames_decoded": len(frames),
            "frames_used": NUM_FRAMES,
            "checkpoint_epoch": _state["checkpoint_epoch"],
            "runner_up_label": runner_up,
            "runner_up_gloss": runner_entry["gloss"],
            "runner_up_gloss_en": runner_entry["english"],
            "runner_up_confidence": round(runner_up_confidence, 4),
            "margin": round(margin, 4),
            "would_accept": bool(would_accept),
            "thresholds": {"min_confidence": thresholds["min_confidence"],
                           "min_margin": thresholds["min_margin"]},
            "diagnostic_mode": True,
        }
    finally:
        Path(tmp.name).unlink(missing_ok=True)


@app.post("/predict")
async def predict(video: Annotated[UploadFile, File()]) -> dict:
    data = await video.read()
    validate_upload(video.filename, video.content_type, len(data))
    return infer_video(data)
