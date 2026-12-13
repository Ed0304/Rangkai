"""Video-level prediction aggregation and signer diagnostics.

Approved decision rule: ResNet18 scores each of the 16 frames individually;
frame-level class probabilities are averaged over time (temporal mean pooling)
into one video-level prediction. All metrics are computed at the video level.

These are pure functions over prediction records — no model, no training.
`signer_breakdown` exists so signer-dependent vs signer-independent behaviour
can be diagnosed later from the preserved signer metadata.
"""

from collections import defaultdict

import torch


def aggregate_temporal_mean(frame_probs: torch.Tensor) -> torch.Tensor:
    """Mean-pool frame probabilities over time.

    Args:
        frame_probs: (T, C) or (N, T, C) tensor of per-frame probabilities.
    Returns:
        (C,) or (N, C) video-level probabilities.
    """
    if frame_probs.dim() not in (2, 3):
        raise ValueError(f"Expected (T, C) or (N, T, C), got {tuple(frame_probs.shape)}.")
    return frame_probs.mean(dim=-2)


def predict_video(frame_probs: torch.Tensor) -> torch.Tensor:
    """Video-level class indices via temporal averaging + argmax."""
    return aggregate_temporal_mean(frame_probs).argmax(dim=-1)


def accuracy(preds: list[int], labels: list[int]) -> float:
    if not labels:
        return 0.0
    return sum(p == l for p, l in zip(preds, labels)) / len(labels)


def signer_breakdown(records: list[dict]) -> dict:
    """Per-signer (and per-class) video-level accuracy.

    Each record: {"signer": int, "label": int, "pred": int}.
    Returns {"overall": {...}, "by_signer": {s: {...}}, "by_class": {c: {...}}}
    where each {...} is {"n": count, "correct": count, "accuracy": float}.
    """
    def _stats(items: list[dict]) -> dict:
        n = len(items)
        correct = sum(1 for r in items if r["pred"] == r["label"])
        return {"n": n, "correct": correct,
                "accuracy": (correct / n) if n else 0.0}

    by_signer: dict[int, list] = defaultdict(list)
    by_class: dict[int, list] = defaultdict(list)
    for r in records:
        by_signer[int(r["signer"])].append(r)
        by_class[int(r["label"])].append(r)
    return {
        "overall": _stats(records),
        "by_signer": {s: _stats(v) for s, v in sorted(by_signer.items())},
        "by_class": {c: _stats(v) for c, v in sorted(by_class.items())},
    }


def format_breakdown(report: dict) -> str:
    lines = []
    o = report["overall"]
    lines.append(f"overall: {o['correct']}/{o['n']} = {o['accuracy']:.4f}")
    lines.append("by signer:")
    for s, st in report["by_signer"].items():
        lines.append(f"  signer{s}: {st['correct']}/{st['n']} = {st['accuracy']:.4f}")
    lines.append("by class:")
    for c, st in report["by_class"].items():
        lines.append(f"  label{c}: {st['correct']}/{st['n']} = {st['accuracy']:.4f}")
    return "\n".join(lines)
