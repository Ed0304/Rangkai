"""Validation checks for the approved preprocessing implementation.

Run from the repo root AFTER src/preprocessing.py finishes:
  .venv/Scripts/python.exe validate_preprocessing.py
"""

import csv
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, "rangkai-ai")

from src.preprocessing import sample_frame_indices  # noqa: E402

DATASET = Path("rangkai-ai/dataset")
PROCESSED = DATASET / "processed"
EXPECTED = {"train": (1120, 35), "val": (224, 7), "test": (256, 8)}
PASS, FAIL = "PASS", "FAIL"
results: list[tuple[str, str, str]] = []


def check(name: str, ok: bool, detail: str = "") -> None:
    results.append((PASS if ok else FAIL, name, detail))
    print(f"[{PASS if ok else FAIL}] {name} {detail}")


def read_csv(path: Path) -> list[dict]:
    with open(path, newline="") as fh:
        return list(csv.DictReader(fh))


def main() -> int:
    # 1. Split files intact.
    splits = {}
    for split in ("train", "val", "test"):
        rows = read_csv(DATASET / "splits" / f"{split}.csv")
        splits[split] = rows
        n_videos, per_class = EXPECTED[split]
        check(f"{split} video count", len(rows) == n_videos, f"({len(rows)})")
        check(f"{split} class balance",
              Counter(int(r["label"]) for r in rows) == {c: per_class for c in range(32)})

    # 2. Failures report.
    failures = read_csv(PROCESSED / "failures.csv")
    check("zero extraction failures", len(failures) == 0, f"({len(failures)})")
    for f in failures[:10]:
        print("   FAILURE:", f)

    # 3. Frame manifest: counts, mapping, per-video completeness.
    manifest = read_csv(PROCESSED / "frame_manifest.csv")
    check("manifest row count", len(manifest) == 25600, f"({len(manifest)})")
    by_split = Counter(r["split"] for r in manifest)
    check("manifest per-split frames",
          by_split == {"train": 17920, "val": 3584, "test": 4096},
          f"({dict(by_split)})")
    by_video: dict[str, list[dict]] = {}
    for r in manifest:
        by_video.setdefault(r["video_file"], []).append(r)
    check("manifest video count", len(by_video) == 1600, f"({len(by_video)})")
    check("16 ordered frames per video",
          all(sorted(int(x["t_index"]) for x in v) == list(range(16)) for v in by_video.values()))
    split_of = {r["video_file"]: r["split"] for r in manifest}
    manifest_split_ok = all(
        len({split_of[r["file"]] for r in rows}) == 1
        and split_of[rows[0]["file"]] == split
        for split, rows in splits.items())
    check("manifest frames match their video's split", manifest_split_ok)

    # 4. Leakage: no video in more than one split.
    seen: dict[str, str] = {}
    leaked = set()
    for split, rows in splits.items():
        for r in rows:
            if r["file"] in seen:
                leaked.add(r["file"])
            seen[r["file"]] = split
    check("no video spans splits", not leaked, f"(leaked={len(leaked)})")

    # 5. Frame files exist and decode at the right size.
    from PIL import Image

    missing, bad_size = [], []
    for r in manifest:
        p = DATASET / r["frame_file"]
        if not p.exists():
            missing.append(r["frame_file"])
            continue
        with Image.open(p) as img:
            if min(img.size) != 256:
                bad_size.append(r["frame_file"])
    check("all frame files exist", not missing, f"(missing={len(missing)})")
    check("shorter side 256 on all frames", not bad_size, f"(bad={len(bad_size)})")

    # 6. Sampling determinism (pure function check).
    check("sampling deterministic",
          sample_frame_indices(65) == sample_frame_indices(65)
          and sample_frame_indices(65) == [0, 4, 9, 13, 17, 21, 26, 30, 34, 38, 43, 47, 51, 55, 60, 64])
    check("sampling covers endpoints",
          sample_frame_indices(42)[0] == 0 and sample_frame_indices(42)[-1] == 41)

    # 7. Data loader smoke test.
    import torch

    from src.dataset import BisindoVideoDataset, make_loader
    from src.evaluate import aggregate_temporal_mean, format_breakdown, signer_breakdown

    for split, (n_videos, _) in EXPECTED.items():
        ds = BisindoVideoDataset(split)
        check(f"{split} dataset length", len(ds) == n_videos, f"({len(ds)})")
    sample = BisindoVideoDataset("test")[0]
    check("sample tensor shape", tuple(sample["video"].shape) == (16, 3, 224, 224),
          f"({tuple(sample['video'].shape)})")
    again = BisindoVideoDataset("test")[0]
    check("val/test deterministic",
          torch.equal(sample["video"], again["video"]) and sample["video_file"] == again["video_file"])
    loader = make_loader("train", batch_size=4, num_workers=0)
    batch = next(iter(loader))
    check("train batch shape", tuple(batch["video"].shape) == (4, 16, 3, 224, 224),
          f"({tuple(batch['video'].shape)})")
    check("batch value range sane",
          bool(((batch["video"] > -5) & (batch["video"] < 5)).all()))

    # 8. Aggregation + diagnostics smoke test (dummy predictions, not a model).
    dummy = torch.rand(2, 16, 32)
    dummy = dummy / dummy.sum(-1, keepdim=True)
    agg = aggregate_temporal_mean(dummy)
    check("temporal aggregation shape", tuple(agg.shape) == (2, 32))
    records = [{"signer": i % 5, "label": i % 32, "pred": (i + 1) % 32} for i in range(160)]
    report = signer_breakdown(records)
    check("signer diagnostics keys", set(report) == {"overall", "by_signer", "by_class"}
          and len(report["by_signer"]) == 5 and len(report["by_class"]) == 32)
    print("--- diagnostics format sample ---")
    print("\n".join(format_breakdown(report).splitlines()[:4]))

    # 9. Class distribution + signer composition per split (report).
    print("--- class distribution per split (videos per class) ---")
    for split, rows in splits.items():
        dist = Counter(int(r["label"]) for r in rows)
        print(f"{split}: min={min(dist.values())} max={max(dist.values())} "
              f"classes={len(dist)} total={len(rows)}")
    print("--- signer composition per split ---")
    for split, rows in splits.items():
        print(f"{split}: {sorted(Counter(int(r['signer']) for r in rows).items())}")

    # 10. Originals untouched.
    raw_files = list((DATASET / "raw").rglob("*"))
    n_raw = sum(1 for p in raw_files if p.is_file())
    check("raw folder untouched (1601 files)", n_raw == 1601, f"({n_raw})")

    n_fail = sum(1 for s, _, _ in results if s == FAIL)
    print(f"RESULT: {len(results) - n_fail}/{len(results)} checks passed.")
    return 1 if n_fail else 0


if __name__ == "__main__":
    sys.exit(main())
