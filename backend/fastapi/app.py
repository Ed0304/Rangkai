"""Rangkai BISINDO inference service.

Serves the trained ResNet18 baseline (epoch-18 best checkpoint) over HTTP.
Preprocessing and aggregation are identical to training/evaluation:
16 deterministic frame indices, short-side 256 resize, 224 center crop,
ImageNet normalization, temporal mean of frame probabilities.

Run from the repo root:
  .venv/Scripts/python.exe -m uvicorn backend.fastapi.app:app --port 8000

Endpoints:
  GET  /health    service + model status
  POST /predict   multipart MP4 upload -> {label, gloss, gloss_en, confidence}
"""

import json
import sys
import tempfile
from pathlib import Path
from typing import Annotated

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

app = FastAPI(title="Rangkai BISINDO Inference")
_state: dict = {}


def _load_model() -> None:
    labels_path = RUN_DIR / "labels.json"
    weights_path = RUN_DIR / "best.pt"
    if not labels_path.exists():
        raise FileNotFoundError(f"Missing class map: {labels_path}")
    if not weights_path.exists():
        raise FileNotFoundError(f"Missing checkpoint: {weights_path}")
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
    })


@app.on_event("startup")
def _startup() -> None:
    _load_model()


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


@app.post("/predict")
async def predict(video: Annotated[UploadFile, File()]) -> dict:
    name = (video.filename or "").lower()
    if not name.endswith(".mp4"):
        raise HTTPException(status_code=400, detail="Only .mp4 uploads are accepted.")
    if video.content_type and video.content_type not in (
            "video/mp4", "application/mp4", "application/octet-stream"):
        raise HTTPException(status_code=400,
                            detail=f"Unsupported content type: {video.content_type}.")

    data = await video.read()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Empty upload.")
    if len(data) > MAX_VIDEO_BYTES:
        raise HTTPException(status_code=413,
                            detail=f"Video exceeds {MAX_VIDEO_BYTES // (1024 * 1024)} MB.")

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
        label = int(probs.argmax().item())
        entry = _state["labels"][label]
        return {
            "label": label,
            "gloss": entry["gloss"],
            "gloss_en": entry["english"],
            "confidence": round(float(probs[label].item()), 4),
            "frames_decoded": len(frames),
            "frames_used": NUM_FRAMES,
            "checkpoint_epoch": _state["checkpoint_epoch"],
        }
    finally:
        Path(tmp.name).unlink(missing_ok=True)
