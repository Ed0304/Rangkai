"""Phase 7.8 — unseen-signer evaluation.

Loads the frozen epoch-18 checkpoint and scores consented recordings from
previously unseen signers through the EXACT deployed pipeline
(`backend/fastapi/app.py`: 16 deterministic frames, short-side 256, 224
center crop, ImageNet norm, temporal mean of frame probabilities).

Input: a manifest CSV (see dataset/unseen_signer_eval/README.md) with
columns: video_file,label,signer_id,variant,conditions. Paths resolve
against the manifest's own folder.

Output (default rangkai-ai/artifacts/run_resnet18_baseline/unseen_signer_eval/):
  predictions.csv, per_class_metrics.csv, per_signer_metrics.csv, metrics.json

Acceptance is scored at the two Phase 7.7 candidate thresholds
(0.30/0.15 and 0.50/0.20) for analysis only. Runtime defaults are not
changed and no rejection is enabled. Never reads the sealed test set.

Run from the repo root:
  .venv/Scripts/python.exe rangkai-ai/evaluate_unseen_signers.py ^
      --manifest rangkai-ai/dataset/unseen_signer_eval/manifest.csv
"""

import argparse
import csv
import json
import os
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
os.environ["TEMP"] = str(ROOT / ".tmp-testapi")
os.environ["TMP"] = str(ROOT / ".tmp-testapi")
Path(ROOT / ".tmp-testapi").mkdir(exist_ok=True)
sys.path.insert(0, str(ROOT / "backend" / "fastapi"))
sys.path.insert(0, str(ROOT / "rangkai-ai"))

import cv2
import torch

import app as service

DEFAULT_OUT = (ROOT / "rangkai-ai" / "artifacts" / "run_resnet18_baseline"
               / "unseen_signer_eval")
# Phase 7.7 candidate thresholds: (min_confidence, min_margin).
CANDIDATES = {"conf030_margin015": (0.30, 0.15),
              "conf050_margin020": (0.50, 0.20)}
REQUIRED_COLUMNS = ("video_file", "label", "signer_id")


def fail(msg: str) -> int:
    print(f"ERROR: {msg}", flush=True)
    return 2


def acceptance(preds: list[dict], key: str) -> dict:
    acc = [p for p in preds if p[f"accepted_{key}"]]
    rej = [p for p in preds if not p[f"accepted_{key}"]]
    ca = sum(p["correct"] for p in acc)
    return {
        "accepted": len(acc),
        "rejected": len(rej),
        "correct_accepted": ca,
        "incorrect_accepted": len(acc) - ca,
        "correct_rejected": sum(1 - p["correct"] for p in rej),
        "coverage": len(acc) / len(preds),
        "accepted_accuracy": (ca / len(acc)) if acc else None,
    }


def main() -> int:
    ap = argparse.ArgumentParser(description="Unseen-signer evaluation (frozen model).")
    ap.add_argument("--manifest", required=True, type=Path)
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT)
    args = ap.parse_args()

    if not args.manifest.exists():
        return fail(f"manifest not found: {args.manifest}")
    with open(args.manifest, newline="") as fh:
        reader = csv.DictReader(fh)
        rows = list(reader)
        fieldnames = reader.fieldnames or []
    missing_cols = [c for c in REQUIRED_COLUMNS if c not in fieldnames]
    if missing_cols:
        return fail(f"manifest missing columns: {missing_cols}")
    if not rows:
        return fail("manifest lists no recordings; empirical unseen-signer "
                    "evaluation remains pending.")

    base = args.manifest.parent
    entries = []
    problems = []
    for i, r in enumerate(rows, start=2):
        path = base / r["video_file"]
        try:
            label = int(r["label"])
        except (TypeError, ValueError):
            problems.append(f"row {i}: bad label {r['label']!r}")
            continue
        if label not in range(32):
            problems.append(f"row {i}: label {label} outside 0-31")
            continue
        if not (r["signer_id"] or "").strip():
            problems.append(f"row {i}: empty signer_id")
            continue
        if not path.exists():
            problems.append(f"row {i}: video not found: {r['video_file']}")
            continue
        entries.append({"path": path, "rel": r["video_file"], "label": label,
                        "signer_id": r["signer_id"].strip(),
                        "variant": (r.get("variant") or "").strip(),
                        "conditions": (r.get("conditions") or "").strip()})
    if problems:
        return fail("invalid manifest:\n  - " + "\n  - ".join(problems))

    service._load_model()
    assert service._state.get("checkpoint_epoch") == 18, "frozen epoch-18 only"
    labels = service._state["labels"]

    preds = []
    t0 = time.time()
    for i, e in enumerate(entries):
        cap = cv2.VideoCapture(str(e["path"]))
        fps = cap.get(cv2.CAP_PROP_FPS)
        cap.release()
        tmp = Path(tempfile.NamedTemporaryFile(suffix=".mp4", delete=False).name)
        try:
            tmp.write_bytes(e["path"].read_bytes())
            frames = service._decode_all_frames(tmp)
        finally:
            tmp.unlink(missing_ok=True)
        batch = service._preprocess(frames).to(service._state["device"])
        with torch.no_grad():
            probs = service._state["model"].predict_video_proba(batch)[0].cpu()
        top2 = torch.topk(probs, 2)
        top1, top2i = int(top2.indices[0]), int(top2.indices[1])
        conf, conf2 = float(probs[top1].item()), float(probs[top2i].item())
        h, w = frames[0].shape[:2]
        row = {"video_file": e["rel"], "signer_id": e["signer_id"],
               "label": e["label"], "intended_gloss": labels[e["label"]]["gloss"],
               "variant": e["variant"], "conditions": e["conditions"],
               "width": w, "height": h, "fps": round(float(fps), 3),
               "frames": len(frames), "pred": top1,
               "pred_gloss": labels[top1]["gloss"], "confidence": conf,
               "runner_up": top2i, "runner_up_gloss": labels[top2i]["gloss"],
               "runner_up_confidence": conf2, "margin": conf - conf2,
               "correct": int(top1 == e["label"])}
        for key, (mc, mm) in CANDIDATES.items():
            row[f"accepted_{key}"] = int(service.decide_would_accept(
                conf, row["margin"],
                {"min_confidence": mc, "min_margin": mm}))
        preds.append(row)
        if (i + 1) % 20 == 0:
            print(f"  ... {i + 1}/{len(entries)} ({time.time() - t0:.0f}s)", flush=True)
    print(f"scored {len(preds)} recordings in {time.time() - t0:.0f}s", flush=True)

    n_correct = sum(p["correct"] for p in preds)
    metrics: dict = {
        "n_recordings": len(preds),
        "checkpoint_epoch": 18,
        "top1_accuracy": n_correct / len(preds),
        "thresholds": {k: {"min_confidence": mc, "min_margin": mm}
                       for k, (mc, mm) in CANDIDATES.items()},
        "acceptance": {k: acceptance(preds, k) for k in CANDIDATES},
        "per_class": {},
        "per_signer": {},
    }
    by_class: dict[int, list] = {}
    by_signer: dict[str, list] = {}
    for p in preds:
        by_class.setdefault(p["label"], []).append(p)
        by_signer.setdefault(p["signer_id"], []).append(p)
    for label in sorted(by_class):
        ps = by_class[label]
        metrics["per_class"][str(label)] = {
            "gloss": labels[label]["gloss"], "n": len(ps),
            "accuracy": sum(p["correct"] for p in ps) / len(ps),
            "acceptance": {k: acceptance(ps, k) for k in CANDIDATES},
        }
    for signer in sorted(by_signer):
        ps = by_signer[signer]
        metrics["per_signer"][signer] = {
            "n": len(ps),
            "accuracy": sum(p["correct"] for p in ps) / len(ps),
            "acceptance": {k: acceptance(ps, k) for k in CANDIDATES},
        }

    args.out_dir.mkdir(parents=True, exist_ok=True)
    with open(args.out_dir / "predictions.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(preds[0].keys()))
        w.writeheader()
        w.writerows(preds)
    with open(args.out_dir / "per_class_metrics.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["label", "gloss", "n", "accuracy"] + [
            f"{k}_{m}" for k in CANDIDATES for m in ("accepted", "accepted_accuracy")])
        for label in sorted(by_class):
            m = metrics["per_class"][str(label)]
            row = [label, m["gloss"], m["n"], round(m["accuracy"], 4)]
            for k in CANDIDATES:
                a = m["acceptance"][k]
                row += [a["accepted"], "" if a["accepted_accuracy"] is None
                        else round(a["accepted_accuracy"], 4)]
            w.writerow(row)
    with open(args.out_dir / "per_signer_metrics.csv", "w", newline="") as fh:
        w = csv.writer(fh)
        w.writerow(["signer_id", "n", "accuracy"] + [
            f"{k}_{m}" for k in CANDIDATES for m in ("accepted", "accepted_accuracy")])
        for signer in sorted(by_signer):
            m = metrics["per_signer"][signer]
            row = [signer, m["n"], round(m["accuracy"], 4)]
            for k in CANDIDATES:
                a = m["acceptance"][k]
                row += [a["accepted"], "" if a["accepted_accuracy"] is None
                        else round(a["accepted_accuracy"], 4)]
            w.writerow(row)
    with open(args.out_dir / "metrics.json", "w") as fh:
        json.dump(metrics, fh, indent=2)

    print(f"top-1 accuracy: {n_correct}/{len(preds)} = "
          f"{n_correct / len(preds):.4f}", flush=True)
    for k in CANDIDATES:
        a = metrics["acceptance"][k]
        aa = "n/a" if a["accepted_accuracy"] is None else f"{a['accepted_accuracy']:.4f}"
        print(f"{k}: accepted={a['accepted']} rejected={a['rejected']} "
              f"acc_accepted={aa} coverage={a['coverage']:.4f} "
              f"incorrect_accepted={a['incorrect_accepted']} "
              f"correct_rejected={a['correct_rejected']}", flush=True)
    print("per-signer:", {s: round(m['accuracy'], 4)
                          for s, m in metrics["per_signer"].items()}, flush=True)
    print(f"wrote {args.out_dir}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
