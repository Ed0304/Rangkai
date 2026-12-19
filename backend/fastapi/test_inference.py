"""FastAPI inference verification suite (Phase 5).

Covers: readiness state, valid MP4 inference against known val labels,
invalid/empty/corrupt/oversized uploads, preprocessing equivalence with the
training pipeline, single model load, error-response safety, canonical
aggregation consistency (Phase 2), gate behavior, and threshold-grid columns.

Sync-only by design: this sandbox forbids socket creation, so neither uvicorn
nor Starlette TestClient (both need an asyncio event loop) can run here. The
suite exercises the exact functions the routes call (`health`,
`validate_upload`, `infer_video`) plus tensor equivalence with training.
A live-server smoke test remains for an unrestricted machine.

Uses VALIDATION-split videos only — the sealed test set is never touched.

Run from the repo root:
  .venv/Scripts/python.exe backend/fastapi/test_inference.py
"""

import csv
import os
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
os.environ["TEMP"] = str(ROOT / ".tmp-testapi")
os.environ["TMP"] = str(ROOT / ".tmp-testapi")
Path(ROOT / ".tmp-testapi").mkdir(exist_ok=True)
sys.path.insert(0, str(ROOT / "backend" / "fastapi"))
sys.path.insert(0, str(ROOT / "rangkai-ai"))

import cv2
import torch
from fastapi import HTTPException
from PIL import Image

import app as service
from src.dataset import BisindoVideoDataset, eval_video_transform
from src.model import aggregate_video_proba
from src.preprocessing import resize_short_side, sample_frame_indices
from src.train import run_epoch
from threshold_analysis_7_7 import build_threshold_grid
from torch.utils.data import DataLoader, Subset

DATASET = ROOT / "rangkai-ai" / "dataset"
PASS, FAIL = "PASS", "FAIL"
results: list[tuple[str, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((PASS if ok else FAIL, name))
    print(f"[{PASS if ok else FAIL}] {name} {detail}", flush=True)


def pick_val_videos(n: int = 3) -> list[dict]:
    with open(DATASET / "splits" / "val.csv", newline="") as fh:
        rows = list(csv.DictReader(fh))
    assert all(r["file"].startswith("raw/") for r in rows)
    chosen, seen = [], set()
    for r in rows:
        if r["label"] not in seen:
            chosen.append(r)
            seen.add(r["label"])
        if len(chosen) == n:
            break
    return chosen


def expect_http(fn, *args) -> tuple[int, str]:
    try:
        fn(*args)
    except HTTPException as exc:
        return exc.status_code, str(exc.detail)
    return 200, ""


def main() -> int:
    videos = pick_val_videos()
    print("test videos:", [(v["file"], v["label"], v["gloss"]) for v in videos], flush=True)

    # 1. Model load + readiness (what the lifespan startup runs).
    service._load_model()
    hb = service.health()
    check("health ok + loaded", hb["ok"] is True and hb["model_loaded"] is True, str(hb))
    check("checkpoint is epoch 18", hb.get("checkpoint_epoch") == 18)
    check("32 classes served", hb.get("num_classes") == 32)
    model_id = id(service._state["model"])

    # 2. Valid inference vs known val labels (+ latency).
    latencies = []
    for v in videos:
        data = (DATASET / v["file"]).read_bytes()
        service.validate_upload("clip.mp4", "video/mp4", len(data))
        t0 = time.time()
        out = service.infer_video(data)
        latencies.append(time.time() - t0)
        print(f"  INFER {v['file']} -> {out}", flush=True)
        check(f"infer {v['gloss']} keys",
              all(k in out for k in ("label", "gloss", "gloss_en", "confidence")))
        check(f"infer {v['gloss']} label=={v['label']}",
              out["label"] == int(v["label"]) and out["gloss"] == v["gloss"])
        check(f"infer {v['gloss']} confidence sane",
              isinstance(out["confidence"], float) and 0.0 < out["confidence"] <= 1.0,
              f"conf={out['confidence']}")
    print(f"  LATENCY mean={sum(latencies) / len(latencies):.2f}s "
          f"min={min(latencies):.2f}s max={max(latencies):.2f}s", flush=True)

    # 2b. Diagnostics (top-2 / margin / would_accept).
    data0 = (DATASET / videos[0]["file"]).read_bytes()
    out0 = service.infer_video(data0)
    print(f"  DIAG {videos[0]['file']} -> runner_up={out0['runner_up_label']} "
          f"margin={out0['margin']} would_accept={out0['would_accept']}", flush=True)
    check("diagnostics keys present",
          all(k in out0 for k in ("runner_up_label", "runner_up_gloss",
                                  "runner_up_gloss_en", "runner_up_confidence",
                                  "margin", "would_accept", "thresholds",
                                  "diagnostic_mode")))
    check("margin == confidence - runner_up_confidence",
          abs(out0["margin"] - (out0["confidence"] - out0["runner_up_confidence"])) < 0.001)
    check("runner-up differs from top-1", out0["runner_up_label"] != out0["label"])
    check("default thresholds echoed",
          out0["thresholds"] == {"min_confidence": 0.5, "min_margin": 0.2})
    check("diagnostic_mode true", out0["diagnostic_mode"] is True)
    check("existing fields unchanged",
          all(k in out0 for k in ("label", "gloss", "gloss_en", "confidence",
                                  "frames_decoded", "frames_used", "checkpoint_epoch"))
          and out0["label"] == int(videos[0]["label"]))
    check("would_accept true on a confident read", out0["would_accept"] is True)

    saved_thresholds = dict(service._state["thresholds"])
    try:
        service._state["thresholds"] = {"min_confidence": 0.99, "min_margin": 0.99}
        strict = service.infer_video(data0)
        check("would_accept false under strict thresholds",
              strict["would_accept"] is False
              and strict["label"] == out0["label"]
              and strict["confidence"] == out0["confidence"])
        service._state["thresholds"] = {"min_confidence": out0["confidence"] - 0.001,
                                            "min_margin": out0["margin"] - 0.001}
        near = service.infer_video(data0)
        check("just inside the boundary accepts", near["would_accept"] is True)
        service._state["thresholds"] = {"min_confidence": out0["confidence"] + 0.001,
                                            "min_margin": out0["margin"] + 0.001}
        outside = service.infer_video(data0)
        check("just outside the boundary rejects", outside["would_accept"] is False)
    finally:
        service._state["thresholds"] = saved_thresholds

    decide = service.decide_would_accept
    check("exact boundary equality accepts",
          decide(0.5, 0.2, {"min_confidence": 0.5, "min_margin": 0.2}) is True)
    check("single-epsilon misses reject",
          decide(0.4999, 0.2, {"min_confidence": 0.5, "min_margin": 0.2}) is False
          and decide(0.5, 0.1999, {"min_confidence": 0.5, "min_margin": 0.2}) is False)

    # 2c. Threshold configuration validation.
    old_conf = os.environ.get("RANGKAI_MIN_CONFIDENCE")
    old_margin = os.environ.get("RANGKAI_MIN_MARGIN")
    try:
        os.environ.pop("RANGKAI_MIN_CONFIDENCE", None)
        os.environ.pop("RANGKAI_MIN_MARGIN", None)
        check("threshold defaults 0.50/0.20",
              service.load_thresholds() == {"min_confidence": 0.5, "min_margin": 0.2})
        os.environ["RANGKAI_MIN_CONFIDENCE"] = "0.7"
        os.environ["RANGKAI_MIN_MARGIN"] = "0.1"
        check("custom thresholds parse",
              service.load_thresholds() == {"min_confidence": 0.7, "min_margin": 0.1})
        bad = 0
        for conf, margin in (("abc", "0.2"), ("0.5", "xyz"), ("1.5", "0.2"),
                             ("0.5", "-0.1"), ("nan", "0.2"), ("0.5", "inf")):
            os.environ["RANGKAI_MIN_CONFIDENCE"] = conf
            os.environ["RANGKAI_MIN_MARGIN"] = margin
            try:
                service.load_thresholds()
            except RuntimeError as exc:
                bad += "must be a number in [0, 1]" in str(exc)
        check("6 invalid configs fail clearly", bad == 6, f"({bad}/6)")
    finally:
        if old_conf is None:
            os.environ.pop("RANGKAI_MIN_CONFIDENCE", None)
        else:
            os.environ["RANGKAI_MIN_CONFIDENCE"] = old_conf
        if old_margin is None:
            os.environ.pop("RANGKAI_MIN_MARGIN", None)
        else:
            os.environ["RANGKAI_MIN_MARGIN"] = old_margin

    # 3. Model loads once (inference never reloads).
    check("same model object across inferences", id(service._state["model"]) == model_id)

    # 4. Upload gate statuses.
    check("wrong extension -> 400",
          expect_http(service.validate_upload, "n.txt", "text/plain", 5)[0] == 400)
    check("bad content type -> 400",
          expect_http(service.validate_upload, "c.mp4", "image/png", 5)[0] == 400)
    check("empty upload -> 400",
          expect_http(service.validate_upload, "e.mp4", "video/mp4", 0)[0] == 400)
    check("oversize 51MB -> 413",
          expect_http(service.validate_upload, "b.mp4", "video/mp4",
                      51 * 1024 * 1024)[0] == 413)
    status, _ = expect_http(service.infer_video, b"\x00notavideo" * 64)
    check("corrupt video -> 422", status == 422)

    # 4b. Genuine WebM (transcoded VP8, not a renamed MP4) decodes and matches.
    v0 = videos[0]
    mp4_bytes = (DATASET / v0["file"]).read_bytes()
    mp4_out = service.infer_video(mp4_bytes)
    cap = cv2.VideoCapture(str(DATASET / v0["file"]))
    wpath = Path(tempfile.gettempdir()) / "phase7-genuine.webm"
    vw = cv2.VideoWriter(str(wpath), cv2.VideoWriter_fourcc(*"VP80"), 30, (640, 360))
    while True:
        ok, frame = cap.read()
        if not ok:
            break
        vw.write(cv2.resize(frame, (640, 360)))
    cap.release()
    vw.release()
    webm_bytes = wpath.read_bytes()
    wpath.unlink()
    try:
        service.validate_upload("clip.webm", "video/webm", len(webm_bytes))
        webm_ok = True
    except Exception:  # noqa: BLE001
        webm_ok = False
    check("webm passes the upload gate", webm_ok)
    webm_out = service.infer_video(webm_bytes)
    print(f"  WEBM {v0['file']} -> {webm_out}", flush=True)
    check("genuine webm predicts the same label as mp4",
          webm_out["label"] == mp4_out["label"] == int(v0["label"]),
          f"(mp4={mp4_out['label']} webm={webm_out['label']})")

    # 5. Error safety: no internals leak.
    texts = " ".join([
        expect_http(service.validate_upload, "n.txt", "text/plain", 5)[1],
        expect_http(service.infer_video, b"\x00bad" * 64)[1],
    ])
    leaks = [s for s in ("Traceback", "D:\\", "D:/", "service-account", "kaggle",
                         ".env", "tmp-testapi", 'File "') if s in texts]
    check("errors leak no internals", not leaks, f"(hits={leaks}) details={texts!r}")

    # 6. Preprocessing equivalence with the training pipeline.
    raw = (DATASET / videos[0]["file"]).read_bytes()
    tmp = Path(tempfile.NamedTemporaryFile(suffix=".mp4", delete=False).name)
    tmp.write_bytes(raw)
    frames = service._decode_all_frames(tmp)
    tmp.unlink()
    check("decode finds >=16 frames", len(frames) >= 16, f"({len(frames)})")
    keep = sample_frame_indices(len(frames), 16)
    check("16 deterministic indices, endpoints covered",
          len(keep) == 16 and keep[0] == 0 and keep[-1] == len(frames) - 1
          and keep == sample_frame_indices(len(frames), 16), str(keep))
    via_service = service._preprocess(frames)
    manual = eval_video_transform([
        Image.fromarray(cv2.cvtColor(resize_short_side(frames[i]), cv2.COLOR_BGR2RGB))
        for i in keep]).unsqueeze(0)
    check("service tensor == training-pipeline tensor",
          via_service.shape == manual.shape and torch.equal(via_service, manual),
          str(tuple(via_service.shape)))
    check("tensor is normalized (not 0-1 pixels)",
          bool((via_service.min() < 0.0) and (via_service.max() <= 3.0)),
          f"min={via_service.min():.2f} max={via_service.max():.2f}")

    # 7. Phase 2: canonical aggregation consistency, gate, grid columns.
    ds = BisindoVideoDataset("val", seed=42)
    for v in videos:
        idx = next(i for i, e in enumerate(ds.videos)
                   if e["video_file"] == v["file"])
        batch = ds[idx]["video"].unsqueeze(0).to(service._state["device"])
        with torch.no_grad():
            probs = aggregate_video_proba(
                service._state["model"].forward_frame_logits(batch))[0].cpu()
        offline_label = int(probs.argmax())
        offline_conf = float(probs[offline_label])
        check(f"video probs normalized ({v['gloss']})",
              abs(float(probs.sum()) - 1.0) < 1e-5,
              f"sum={float(probs.sum()):.6f}")
        out = service.infer_video((DATASET / v["file"]).read_bytes())
        check(f"offline-vs-serving class match ({v['gloss']})",
              offline_label == out["label"])
        check(f"offline-vs-serving conf close ({v['gloss']})",
              abs(offline_conf - out["confidence"]) < 0.15,
              f"offline={offline_conf:.4f} serve={out['confidence']}")
    # run_epoch eval path uses the canonical rule end to end.
    idx0 = next(i for i, e in enumerate(ds.videos)
                if e["video_file"] == videos[0]["file"])
    loader = DataLoader(Subset(ds, [idx0]), batch_size=1)
    _, rpreds, _, _ = run_epoch(service._state["model"], loader,
                                service._state["device"], None)
    out0b = service.infer_video((DATASET / videos[0]["file"]).read_bytes())
    check("run_epoch eval matches serving label", rpreds[0] == out0b["label"])
    # Gate behavior incl. boundaries and low-confidence edges.
    gate = service.decide_would_accept
    th = {"min_confidence": 0.5, "min_margin": 0.2}
    check("gate accepts confident read", gate(0.9, 0.5, th) is True)
    check("gate boundary inclusive", gate(0.5, 0.2, th) is True)
    check("gate rejects low confidence", gate(0.4999, 0.2, th) is False)
    check("gate rejects low margin", gate(0.5, 0.1999, th) is False)
    check("gate rejects uniform read", gate(1 / 32, 0.0, th) is False)
    check("gate rejects zero read", gate(0.0, 0.0, th) is False)
    # Grid columns: asymmetric rejected mix catches a correct/incorrect swap.
    synth = [
        {"confidence": 0.9, "margin": 0.5, "correct": 1},
        {"confidence": 0.9, "margin": 0.5, "correct": 0},
        {"confidence": 0.1, "margin": 0.0, "correct": 1},
        {"confidence": 0.1, "margin": 0.0, "correct": 1},
        {"confidence": 0.1, "margin": 0.0, "correct": 0},
    ]
    grow = build_threshold_grid(synth, (0.5,), (0.2,))[0]
    check("grid columns correct",
          (grow["correct_accepted"], grow["incorrect_accepted"],
           grow["correct_rejected"], grow["incorrect_rejected"]) == (1, 1, 2, 1),
          str({k: grow[k] for k in ("correct_accepted", "incorrect_accepted",
                                    "correct_rejected", "incorrect_rejected")}))

    n_fail = sum(1 for s, _ in results if s == FAIL)
    print(f"RESULT: {len(results) - n_fail}/{len(results)} checks passed.", flush=True)
    return 1 if n_fail else 0


if __name__ == "__main__":
    raise SystemExit(main())
