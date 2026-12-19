"""Phase 7.7 — validation-set threshold analysis (analysis-only).

Reuses the exact deployed inference path (backend/fastapi/app.py):
16 deterministic frame indices, short-side 256, 224 center crop, ImageNet
norm, temporal mean of frame probabilities. Evaluates each of the 224
validation videos ONCE, then reuses the stored video-level probabilities
for every threshold combination. Unrounded floats throughout.

Writes to rangkai-ai/artifacts/run_resnet18_baseline/threshold_analysis_7_7/:
  validation_predictions.csv, threshold_grid_results.csv

Never touches the sealed test split. Changes no runtime behavior.

Run from the repo root:
  .venv/Scripts/python.exe rangkai-ai/threshold_analysis_7_7.py
"""

import csv
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
os.environ["TEMP"] = str(ROOT / ".tmp-testapi")
os.environ["TMP"] = str(ROOT / ".tmp-testapi")
Path(ROOT / ".tmp-testapi").mkdir(exist_ok=True)
sys.path.insert(0, str(ROOT / "backend" / "fastapi"))
sys.path.insert(0, str(ROOT / "rangkai-ai"))

import torch

import app as service

DATASET = ROOT / "rangkai-ai" / "dataset"
OUT_DIR = (ROOT / "rangkai-ai" / "artifacts" / "run_resnet18_baseline"
           / "threshold_analysis_7_7")

CONF_GRID = (0.30, 0.40, 0.50, 0.60, 0.70, 0.80, 0.90)
MARGIN_GRID = (0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40)
DEFAULT_CONF, DEFAULT_MARGIN = 0.50, 0.20


def build_threshold_grid(preds: list[dict], conf_grid: tuple,
                         margin_grid: tuple) -> list[dict]:
    """Pure threshold sweep over stored video-level predictions.

    Each pred: {"confidence": float, "margin": float, "correct": 0/1}.
    Phase 2 fix: correct_rejected/incorrect_rejected were swapped
    (the old code summed incorrect videos into correct_rejected).
    Column invariants are asserted per row so a recurrence fails loudly.
    """
    n_total = len(preds)
    n_incorrect = sum(1 - p["correct"] for p in preds)
    grid = []
    for mc in conf_grid:
        for mm in margin_grid:
            acc = [p for p in preds
                   if p["confidence"] >= mc and p["margin"] >= mm]
            rej = [p for p in preds if p not in acc]
            ca = sum(p["correct"] for p in acc)
            ia = len(acc) - ca
            cr = sum(p["correct"] for p in rej)
            ir = len(rej) - cr
            assert ca + ia + cr + ir == n_total, (mc, mm)
            assert ia + ir == n_incorrect, (mc, mm)
            assert ca + cr == n_total - n_incorrect, (mc, mm)
            grid.append({
                "min_confidence": mc,
                "min_margin": mm,
                "total": n_total,
                "accepted": len(acc),
                "rejected": len(rej),
                "correct_accepted": ca,
                "incorrect_accepted": ia,
                "correct_rejected": cr,
                "incorrect_rejected": ir,
                "coverage": len(acc) / n_total,
                "accepted_accuracy": (ca / len(acc)) if acc else None,
                "baseline_accuracy": (n_total - n_incorrect) / n_total,
                "correct_retention": (ca / (n_total - n_incorrect))
                if n_incorrect < n_total else None,
            })
    return grid


def main() -> int:
    with open(DATASET / "splits" / "val.csv", newline="") as fh:
        rows = list(csv.DictReader(fh))
    assert len(rows) == 224, f"expected 224 val videos, got {len(rows)}"
    assert {int(r["label"]) for r in rows} == set(range(32)), "all 32 classes required"

    service._load_model()
    assert service._state.get("checkpoint_epoch") == 18, "frozen epoch-18 only"
    labels = service._state["labels"]

    preds = []
    t0 = time.time()
    for i, r in enumerate(rows):
        data = (DATASET / r["file"]).read_bytes()
        tmp = _spill(data)  # same decode path as infer_video
        try:
            frames = service._decode_all_frames(tmp)
        finally:
            tmp.unlink(missing_ok=True)
        batch = service._preprocess(frames).to(service._state["device"])
        with torch.no_grad():
            probs = service._state["model"].predict_video_proba(batch)[0].cpu()
        top2 = torch.topk(probs, 2)
        top1, top2i = int(top2.indices[0]), int(top2.indices[1])
        conf = float(probs[top1].item())
        conf2 = float(probs[top2i].item())
        preds.append({
            "video_file": r["file"],
            "label": int(r["label"]),
            "gloss": r["gloss"],
            "signer": int(r["signer"]),
            "pred": top1,
            "pred_gloss": labels[top1]["gloss"],
            "confidence": conf,
            "runner_up": top2i,
            "runner_up_gloss": labels[top2i]["gloss"],
            "runner_up_confidence": conf2,
            "margin": conf - conf2,
            "correct": int(top1 == int(r["label"])),
        })
        if (i + 1) % 50 == 0:
            print(f"  ... {i + 1}/224 ({time.time() - t0:.0f}s)", flush=True)
    print(f"inferred 224 videos in {time.time() - t0:.0f}s", flush=True)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(OUT_DIR / "validation_predictions.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(preds[0].keys()))
        w.writeheader()
        w.writerows(preds)

    n_total = len(preds)
    n_correct = sum(p["correct"] for p in preds)
    print(f"BASELINE accuracy: {n_correct}/{n_total} = {n_correct / n_total:.4f}", flush=True)

    grid = build_threshold_grid(preds, CONF_GRID, MARGIN_GRID)
    with open(OUT_DIR / "threshold_grid_results.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(grid[0].keys()))
        w.writeheader()
        for row in grid:
            row = dict(row)
            row["accepted_accuracy"] = ("" if row["accepted_accuracy"] is None
                                        else row["accepted_accuracy"])
            row["correct_retention"] = ("" if row["correct_retention"] is None
                                        else row["correct_retention"])
            w.writerow(row)

    d = next(g for g in grid
             if g["min_confidence"] == DEFAULT_CONF and g["min_margin"] == DEFAULT_MARGIN)
    print(f"DEFAULT 0.50/0.20: accepted={d['accepted']} rejected={d['rejected']} "
          f"acc_accepted={d['accepted_accuracy']:.4f} coverage={d['coverage']:.4f} "
          f"retention={d['correct_retention']:.4f}", flush=True)
    print("GRID min_conf,min_margin,accepted,acc_accepted,coverage,retention", flush=True)
    for g in grid:
        aa = "n/a" if g["accepted_accuracy"] is None else f"{g['accepted_accuracy']:.4f}"
        print(f"  {g['min_confidence']:.2f},{g['min_margin']:.2f},{g['accepted']},{aa},"
              f"{g['coverage']:.4f},{g['correct_retention']:.4f}", flush=True)

    # Default-threshold diagnostics: accepted errors and rejected-but-correct.
    acc_default = [p for p in preds
                   if p["confidence"] >= DEFAULT_CONF and p["margin"] >= DEFAULT_MARGIN]
    print("ACCEPTED ERRORS at default (true -> pred, conf, margin):", flush=True)
    for p in acc_default:
        if not p["correct"]:
            print(f"  {p['gloss']} -> {p['pred_gloss']} conf={p['confidence']:.4f} "
                  f"margin={p['margin']:.4f} {p['video_file']}", flush=True)
    print("REJECTED-BUT-CORRECT at default (gloss, conf, margin):", flush=True)
    for p in preds:
        if p["correct"] and not (p["confidence"] >= DEFAULT_CONF
                                 and p["margin"] >= DEFAULT_MARGIN):
            print(f"  {p['gloss']} conf={p['confidence']:.4f} margin={p['margin']:.4f} "
                  f"{p['video_file']}", flush=True)
    return 0


def _spill(data: bytes) -> Path:
    import tempfile

    tmp = Path(tempfile.NamedTemporaryFile(suffix=".mp4", delete=False).name)
    tmp.write_bytes(data)
    return tmp


if __name__ == "__main__":
    raise SystemExit(main())
