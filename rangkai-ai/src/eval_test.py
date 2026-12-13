"""ONE-TIME sealed test evaluation for the ResNet18 baseline.

Loads the exact best-validation checkpoint, evaluates all 256 test videos
with the frozen preprocessing configuration, and saves results under
artifacts/run_resnet18_baseline/test_eval/ (separate from train/val files).

Run once from the repo root:
  .venv/Scripts/python.exe rangkai-ai/src/eval_test.py

Do NOT use test results for tuning, retraining, or model selection.
"""

import json
import os
import sys
from pathlib import Path

_PROJECT_ROOT = Path(__file__).resolve().parent.parent
os.environ.setdefault("TORCH_HOME", str(_PROJECT_ROOT / ".cache" / "torch"))
os.environ.setdefault("MPLCONFIGDIR", str(_PROJECT_ROOT / ".cache" / "matplotlib"))
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")
sys.path.insert(0, str(_PROJECT_ROOT))

import torch
from sklearn.metrics import classification_report

from src.evaluate import format_breakdown, signer_breakdown
from src.model import NUM_CLASSES, VideoClassifier
from src.train import (make_split_loader, run_epoch, save_confusion_matrix,
                       set_seed, summarize)

RUN_DIR = _PROJECT_ROOT / "artifacts" / "run_resnet18_baseline"
OUT_DIR = RUN_DIR / "test_eval"
BATCH_SIZE = 8
SEED = 42


def main() -> int:
    set_seed(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"device: {device}", flush=True)

    best_path = RUN_DIR / "best.pt"
    if not best_path.exists():
        print(f"Missing checkpoint: {best_path}")
        return 1
    best = torch.load(best_path, map_location=device, weights_only=False)
    print(f"checkpoint: {best_path} (epoch {best['epoch']}, "
          f"val F1 {best['val_metrics']['macro_f1']:.4f})", flush=True)
    assert best["config"]["num_classes"] == NUM_CLASSES

    model = VideoClassifier(NUM_CLASSES).to(device)
    model.load_state_dict(best["model_state"])
    model.eval()

    loader = make_split_loader("test", BATCH_SIZE, SEED)
    print(f"test videos: {len(loader.dataset)}", flush=True)
    assert len(loader.dataset) == 256, "Test split must be exactly 256 videos."

    test_loss, preds, labels, signers = run_epoch(model, loader, device, None)
    metrics = summarize(labels, preds)
    print(f"test_loss={test_loss:.4f} acc={metrics['accuracy']:.4f} "
          f"macro_f1={metrics['macro_f1']:.4f}", flush=True)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with open(RUN_DIR / "labels.json") as fh:
        glosses = [entry["gloss"] for entry in json.load(fh)]

    per_class = classification_report(labels, preds,
                                      labels=list(range(NUM_CLASSES)),
                                      target_names=glosses, digits=4,
                                      output_dict=True, zero_division=0)
    records = [{"signer": s, "label": l, "pred": p}
               for s, l, p in zip(signers, labels, preds)]
    by_signer = signer_breakdown(records)

    with open(OUT_DIR / "test_metrics.json", "w") as fh:
        json.dump({"checkpoint_epoch": best["epoch"],
                   "checkpoint_val_macro_f1": best["val_metrics"]["macro_f1"],
                   "n_videos": len(labels), "test_loss": test_loss,
                   **metrics}, fh, indent=2)
    with open(OUT_DIR / "per_class_metrics.json", "w") as fh:
        json.dump(per_class, fh, indent=2)
    with open(OUT_DIR / "per_signer_metrics.json", "w") as fh:
        json.dump(by_signer, fh, indent=2)
    with open(OUT_DIR / "diagnostics.txt", "w") as fh:
        fh.write(format_breakdown(by_signer) + "\n")
    with open(OUT_DIR / "predictions.csv", "w") as fh:
        fh.write("video_file,label,pred,correct,signer\n")
        ds = loader.dataset
        files = ds.videos if hasattr(ds, "videos") else None
        for i, (l, p, s) in enumerate(zip(labels, preds, signers)):
            name = files[i]["video_file"] if files else str(i)
            fh.write(f"{name},{l},{p},{int(l == p)},{s}\n")
    save_confusion_matrix(labels, preds, glosses, OUT_DIR)
    print(f"Saved test evaluation to {OUT_DIR}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
