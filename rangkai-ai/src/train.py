"""ResNet18 baseline training for 32-class WL-BISINDO recognition.

Approved configuration: AdamW (lr 1e-4), temporal-mean-probability
cross-entropy, batch size 8 videos, max 30 epochs, seed 42,
ReduceLROnPlateau, early stopping on validation macro F1.

The test split is never loaded here — no test evaluation during training or
model selection.

Usage (from repo root):
  sanity:  .venv/Scripts/python.exe rangkai-ai/src/train.py --sanity
  full:    .venv/Scripts/python.exe rangkai-ai/src/train.py
  resume:  .venv/Scripts/python.exe rangkai-ai/src/train.py --resume rangkai-ai/artifacts/<run>/last.pt
"""

import argparse
import copy
import json
import os
import random
import shutil
import sys
import time
from pathlib import Path

# Writable per-project caches (the sandbox/user home may not be writable).
# Must be set before torch/matplotlib resolve their cache directories.
_PROJECT_ROOT = Path(__file__).resolve().parent.parent
os.environ.setdefault("TORCH_HOME", str(_PROJECT_ROOT / ".cache" / "torch"))
os.environ.setdefault("MPLCONFIGDIR", str(_PROJECT_ROOT / ".cache" / "matplotlib"))
# Single-threaded CPU math: DataLoader workers each import a BLAS runtime,
# and the default per-process thread pools exhaust host memory (observed as
# repeating OpenBLAS allocation failures with an idle GPU). GPU work is
# unaffected. Must precede the numpy/torch imports below.
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")
os.environ.setdefault("MKL_NUM_THREADS", "1")
os.environ.setdefault("OMP_NUM_THREADS", "1")

import numpy as np
import torch
import torch.nn.functional as F  # noqa: F401 (re-exported for probes)
from sklearn.metrics import (accuracy_score, classification_report,
                             confusion_matrix, f1_score, precision_score,
                             recall_score)
from torch import nn
from torch.utils.data import DataLoader, Subset

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DATASET_DIR = ROOT / "dataset"
ARTIFACTS_DIR = ROOT / "artifacts"
sys.path.insert(0, str(ROOT))

from src.dataset import BisindoVideoDataset, seed_worker  # noqa: E402
from src.model import NUM_CLASSES, VideoClassifier  # noqa: E402

SEED = 42
MAX_EPOCHS = 30
BATCH_SIZE = 8
LEARNING_RATE = 1e-4
WEIGHT_DECAY = 1e-2
PLATEAU_FACTOR = 0.5
PLATEAU_PATIENCE = 3
EARLY_STOP_PATIENCE = 7
NUM_WORKERS = 2


def set_seed(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


def make_split_loader(split: str, batch_size: int, seed: int,
                      limit: int | None = None,
                      num_workers: int = NUM_WORKERS) -> DataLoader:
    ds: torch.utils.data.Dataset = BisindoVideoDataset(split, seed=seed)
    if limit is not None:
        ds = Subset(ds, list(range(min(limit, len(ds)))))
    gen = torch.Generator()
    gen.manual_seed(seed)
    return DataLoader(ds, batch_size=batch_size, shuffle=(split == "train"),
                      num_workers=num_workers,
                      persistent_workers=num_workers > 0,
                      pin_memory=torch.cuda.is_available(),
                      worker_init_fn=seed_worker, generator=gen)


def run_epoch(model: nn.Module, loader: DataLoader, device: torch.device,
              optimizer: torch.optim.Optimizer | None) -> tuple[float, list[int], list[int], list[int]]:
    training = optimizer is not None
    model.train(training)
    criterion = nn.NLLLoss()
    total_loss, total_n = 0.0, 0
    preds, labels, signers = [], [], []
    context = torch.enable_grad() if training else torch.no_grad()
    with context:
        for i, batch in enumerate(loader):
            video = batch["video"].to(device, non_blocking=True)
            target = batch["label"].to(device, non_blocking=True)
            log_probs = model(video)
            loss = criterion(log_probs, target)
            if training and (i + 1) % 25 == 0:
                print(f"  batch {i + 1}/{len(loader)} loss={loss.item():.4f}",
                      flush=True)
            if training:
                assert optimizer is not None
                optimizer.zero_grad(set_to_none=True)
                loss.backward()
                optimizer.step()
            n = target.size(0)
            total_loss += loss.item() * n
            total_n += n
            if training:
                preds += log_probs.argmax(dim=-1).cpu().tolist()
            else:
                # Canonical eval decision (Phase 2): the same mean-of-probs
                # rule serving uses, via the shared model method. Training
                # loss above still uses mean log-probs (frozen objective).
                preds += (model.predict_video_proba(video)
                          .argmax(dim=-1).cpu().tolist())
            labels += batch["label"].tolist()
            signers += batch["signer"].tolist()
    return total_loss / total_n, preds, labels, signers


def summarize(labels: list[int], preds: list[int]) -> dict:
    return {
        "accuracy": accuracy_score(labels, preds),
        "macro_precision": precision_score(labels, preds, average="macro", zero_division=0),
        "macro_recall": recall_score(labels, preds, average="macro", zero_division=0),
        "macro_f1": f1_score(labels, preds, average="macro", zero_division=0),
    }


def save_plots(history: list[dict], run_dir: Path) -> None:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    epochs = [h["epoch"] for h in history]
    fig, ax = plt.subplots()
    ax.plot(epochs, [h["train_loss"] for h in history], label="train loss")
    ax.plot(epochs, [h["val_loss"] for h in history], label="val loss")
    ax.set_xlabel("epoch")
    ax.set_ylabel("loss")
    ax.legend()
    fig.tight_layout()
    fig.savefig(run_dir / "curves_loss.png", dpi=120)
    plt.close(fig)

    fig, ax = plt.subplots()
    ax.plot(epochs, [h["val_accuracy"] for h in history], label="val accuracy")
    ax.plot(epochs, [h["val_macro_f1"] for h in history], label="val macro F1")
    ax.set_xlabel("epoch")
    ax.set_ylabel("score")
    ax.set_ylim(0.0, 1.0)
    ax.legend()
    fig.tight_layout()
    fig.savefig(run_dir / "curves_val.png", dpi=120)
    plt.close(fig)


def save_confusion_matrix(labels: list[int], preds: list[int],
                          glosses: list[str], run_dir: Path) -> None:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    cm = confusion_matrix(labels, preds, labels=list(range(NUM_CLASSES)))
    fig, ax = plt.subplots(figsize=(10, 8))
    im = ax.matshow(cm)
    fig.colorbar(im, ax=ax)
    ax.set_xlabel("predicted")
    ax.set_ylabel("true")
    ax.set_xticks(range(NUM_CLASSES), glosses, rotation=90, fontsize=6)
    ax.set_yticks(range(NUM_CLASSES), glosses, fontsize=6)
    fig.tight_layout()
    fig.savefig(run_dir / "confusion_matrix.png", dpi=150)
    plt.close(fig)


def gpu_report() -> dict:
    report: dict = {"cuda_available": torch.cuda.is_available()}
    if torch.cuda.is_available():
        report["device_name"] = torch.cuda.get_device_name(0)
        report["peak_allocated_mb"] = round(torch.cuda.max_memory_allocated(0) / 1e6, 1)
        report["peak_reserved_mb"] = round(torch.cuda.max_memory_reserved(0) / 1e6, 1)
    return report


def train_once(args: argparse.Namespace, config: dict, run_dir: Path,
               device: torch.device, start_epoch: int,
               model: VideoClassifier, optimizer: torch.optim.Optimizer,
               scheduler: torch.optim.lr_scheduler.ReduceLROnPlateau,
               history: list[dict], best_f1: float, best_epoch: int,
               epochs_no_improve: int) -> dict:
    train_loader = make_split_loader("train", args.batch_size, SEED, args.train_limit,
                                     args.num_workers)
    val_loader = make_split_loader("val", args.batch_size, SEED, args.val_limit,
                                   args.num_workers)
    print(f"train videos: {len(train_loader.dataset)}  val videos: {len(val_loader.dataset)}",
          flush=True)

    for epoch in range(start_epoch, args.max_epochs):
        t0 = time.time()
        train_loss, _, _, _ = run_epoch(model, train_loader, device, optimizer)
        val_loss, val_preds, val_labels, _ = run_epoch(model, val_loader, device, None)
        metrics = summarize(val_labels, val_preds)
        lr = optimizer.param_groups[0]["lr"]
        entry = {"epoch": epoch + 1, "train_loss": train_loss, "val_loss": val_loss,
                 "val_accuracy": metrics["accuracy"],
                 "val_macro_precision": metrics["macro_precision"],
                 "val_macro_recall": metrics["macro_recall"],
                 "val_macro_f1": metrics["macro_f1"], "lr": lr,
                 "epoch_time_s": round(time.time() - t0, 1)}
        history.append(entry)
        improved = metrics["macro_f1"] > best_f1 + 1e-4
        if improved:
            best_f1, best_epoch, epochs_no_improve = metrics["macro_f1"], epoch + 1, 0
            torch.save({"epoch": epoch + 1, "model_state": model.state_dict(),
                        "config": config, "val_metrics": metrics},
                       run_dir / "best.pt")
        else:
            epochs_no_improve += 1
        torch.save({"epoch": epoch + 1, "model_state": model.state_dict(),
                    "optimizer_state": optimizer.state_dict(),
                    "scheduler_state": scheduler.state_dict(),
                    "config": config, "history": history, "best_f1": best_f1,
                    "best_epoch": best_epoch,
                    "epochs_no_improve": epochs_no_improve}, run_dir / "last.pt")
        with open(run_dir / "history.json", "w") as fh:
            json.dump(history, fh, indent=2)
        scheduler.step(metrics["macro_f1"])
        print(f"epoch {epoch + 1}/{args.max_epochs} "
              f"train_loss={train_loss:.4f} val_loss={val_loss:.4f} "
              f"val_acc={metrics['accuracy']:.4f} val_f1={metrics['macro_f1']:.4f} "
              f"lr={lr:.2e} ({entry['epoch_time_s']}s)"
              f"{'  [best]' if improved else ''}", flush=True)
        if epochs_no_improve >= EARLY_STOP_PATIENCE:
            print(f"Early stopping: no val macro F1 improvement for "
                  f"{EARLY_STOP_PATIENCE} epochs.", flush=True)
            break
    return {"best_f1": best_f1, "best_epoch": best_epoch}


def main() -> int:
    parser = argparse.ArgumentParser(description="ResNet18 WL-BISINDO baseline training.")
    parser.add_argument("--run-name", default="run_resnet18_baseline")
    parser.add_argument("--batch-size", type=int, default=BATCH_SIZE)
    parser.add_argument("--num-workers", type=int, default=NUM_WORKERS)
    parser.add_argument("--max-epochs", type=int, default=MAX_EPOCHS)
    parser.add_argument("--lr", type=float, default=LEARNING_RATE)
    parser.add_argument("--resume", default=None,
                        help="Path to last.pt to resume training.")
    parser.add_argument("--sanity", action="store_true",
                        help="Tiny 2-epoch run on 16 train / 32 val videos.")
    parser.add_argument("--train-limit", type=int, default=None)
    parser.add_argument("--val-limit", type=int, default=None)
    args = parser.parse_args()
    if args.sanity:
        args.run_name = "run_sanity"
        args.max_epochs = 2
        args.train_limit = 16
        args.val_limit = 32

    set_seed(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"device: {device}", flush=True)
    if torch.cuda.is_available():
        print(f"gpu: {torch.cuda.get_device_name(0)}", flush=True)
        torch.cuda.reset_peak_memory_stats(0)

    run_dir = ARTIFACTS_DIR / args.run_name
    run_dir.mkdir(parents=True, exist_ok=True)
    config = {"architecture": "resnet18_imagenet_pretrained", "num_classes": NUM_CLASSES,
              "num_frames": 16, "optimizer": "adamw", "lr": args.lr,
              "weight_decay": WEIGHT_DECAY, "batch_size_videos": args.batch_size,
              "num_workers": args.num_workers,
              "max_epochs": args.max_epochs, "seed": SEED,
              "scheduler": {"name": "ReduceLROnPlateau", "mode": "max",
                            "monitor": "val_macro_f1", "factor": PLATEAU_FACTOR,
                            "patience": PLATEAU_PATIENCE},
              "early_stopping": {"monitor": "val_macro_f1",
                                 "patience": EARLY_STOP_PATIENCE},
              "aggregation": "temporal_mean_of_frame_probabilities",
              "loss": "NLLLoss_on_mean_frame_log_probs"}
    with open(run_dir / "config.json", "w") as fh:
        json.dump(config, fh, indent=2)
    shutil.copy(DATASET_DIR / "labels.json", run_dir / "labels.json")

    model = VideoClassifier(NUM_CLASSES).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr,
                                  weight_decay=WEIGHT_DECAY)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
        optimizer, mode="max", factor=PLATEAU_FACTOR, patience=PLATEAU_PATIENCE)
    history: list[dict] = []
    best_f1, best_epoch, epochs_no_improve, start_epoch = 0.0, 0, 0, 0
    if args.resume:
        ckpt = torch.load(args.resume, map_location=device, weights_only=False)
        model.load_state_dict(ckpt["model_state"])
        optimizer.load_state_dict(ckpt["optimizer_state"])
        scheduler.load_state_dict(ckpt["scheduler_state"])
        history = ckpt["history"]
        best_f1 = ckpt["best_f1"]
        best_epoch = ckpt["best_epoch"]
        epochs_no_improve = ckpt["epochs_no_improve"]
        start_epoch = ckpt["epoch"]
        print(f"Resumed from {args.resume} at epoch {start_epoch} "
              f"(best val F1 {best_f1:.4f} @ epoch {best_epoch}).", flush=True)

    batch_size = args.batch_size
    for attempt in range(3):
        try:
            args.batch_size = batch_size
            result = train_once(args, config, run_dir, device, start_epoch, model,
                                optimizer, scheduler, history, best_f1, best_epoch,
                                epochs_no_improve)
            break
        except RuntimeError as exc:
            if "out of memory" in str(exc).lower() and batch_size > 1 and not args.resume:
                batch_size //= 2
                print(f"CUDA OOM at batch size {args.batch_size}; retrying with "
                      f"{batch_size}.", flush=True)
                torch.cuda.empty_cache()
                set_seed(SEED)
                model = VideoClassifier(NUM_CLASSES).to(device)
                optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr,
                                              weight_decay=WEIGHT_DECAY)
                scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
                    optimizer, mode="max", factor=PLATEAU_FACTOR,
                    patience=PLATEAU_PATIENCE)
                history = []
                best_f1, best_epoch, epochs_no_improve, start_epoch = 0.0, 0, 0, 0
                config["batch_size_videos"] = batch_size
                with open(run_dir / "config.json", "w") as fh:
                    json.dump(config, fh, indent=2)
            else:
                raise
    else:
        print("Repeated CUDA OOM; aborting.", flush=True)
        return 1
    best_f1, best_epoch = result["best_f1"], result["best_epoch"]

    # Finalize from the best checkpoint (val split only — test stays sealed).
    best = torch.load(run_dir / "best.pt", map_location=device, weights_only=False)
    model.load_state_dict(best["model_state"])
    val_loader = make_split_loader("val", batch_size, SEED, args.val_limit,
                                   args.num_workers)
    val_loss, val_preds, val_labels, _ = run_epoch(model, val_loader, device, None)
    metrics = summarize(val_labels, val_preds)
    with open(run_dir / "labels.json") as fh:
        glosses = [entry["gloss"] for entry in json.load(fh)]
    per_class = classification_report(val_labels, val_preds,
                                      labels=list(range(NUM_CLASSES)),
                                      target_names=glosses, digits=4,
                                      output_dict=True, zero_division=0)
    with open(run_dir / "per_class_metrics.json", "w") as fh:
        json.dump(per_class, fh, indent=2)
    save_confusion_matrix(val_labels, val_preds, glosses, run_dir)
    save_plots(history, run_dir)
    best_metrics = {"best_epoch": best_epoch, "best_val_macro_f1": best_f1,
                    "final_val_loss": val_loss, **metrics,
                    "stopped_epoch": history[-1]["epoch"],
                    "gpu": gpu_report()}
    with open(run_dir / "best_metrics.json", "w") as fh:
        json.dump(best_metrics, fh, indent=2)
    print(f"Done. Best val macro F1 {best_f1:.4f} @ epoch {best_epoch}. "
          f"Artifacts in {run_dir}", flush=True)
    print(f"GPU: {json.dumps(gpu_report())}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
