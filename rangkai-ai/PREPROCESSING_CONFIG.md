# Preprocessing Implementation + Configuration

Companion to [PREPROCESSING_PLAN.md](PREPROCESSING_PLAN.md) (the approved plan).
This file describes what was actually built, the exact configuration, and the
validation results. Preprocessing and data loading only — no training code.

## Implementation

| File | Purpose |
|---|---|
| `src/preprocessing.py` | Frame extraction: splits -> JPEG frames + `frame_manifest.csv` + `failures.csv` |
| `src/dataset.py` | Video-level PyTorch dataset + seeded loaders (`BisindoVideoDataset`, `make_loader`) |
| `src/evaluate.py` | Temporal mean-pooling aggregation + per-signer/per-class diagnostics (pure functions, no model) |
| `validate_preprocessing.py` (repo root) | 27 validation checks; run with `.venv/Scripts/python.exe validate_preprocessing.py` |

## Configuration (as approved)

- Split: video-level, stratified by class, seed 42 → train 35/class (1120),
  val 7/class (224), test 8/class (256). Signer metadata preserved.
- Sampling: 16 uniform deterministic frame indices per video
  (`round(linspace(0, T-1, 16))`); short-video fallback repeats the last frame
  (unused — shortest video has 42 frames).
- Stored frames: shorter side resized to 256, JPEG quality 95, no crop, no
  augmentation (crop/augment happen at load time).
- Load-time eval: resize guard → center crop 224 → ImageNet normalize.
- Load-time train: resize guard → random crop 224 → rotation ±10° →
  brightness/contrast ±15% → ImageNet normalize. Parameters sampled once per
  video and applied identically to all 16 frames. No horizontal flip.
- Model input contract: (16, 3, 224, 224) per video; frame probabilities are
  mean-pooled over time into one video-level prediction; metrics at video level.

## Outputs (all under `dataset/processed/`, git-ignored)

- `frames/<split>/<video_stem>_f<ii>.jpg` — 25,600 frames total
  (train 17,920 / val 3,584 / test 4,096).
- `frame_manifest.csv` — every frame mapped to video, label, gloss, signer,
  sample_id, split, t_index.
- `failures.csv` — header only: zero extraction failures.

## Class distribution (videos per class, verified)

| Split | Min | Max | Classes | Total |
|---|---|---|---|---|
| train | 35 | 35 | 32 | 1120 |
| val | 7 | 7 | 32 | 224 |
| test | 8 | 8 | 32 | 256 |

## Signer composition per split (videos, preserved for diagnostics)

| Split | signer0 | signer1 | signer2 | signer3 | signer4 |
|---|---|---|---|---|---|
| train | 79 | 307 | 292 | 229 | 213 |
| val | 18 | 52 | 56 | 48 | 50 |
| test | 23 | 61 | 72 | 43 | 57 |

## Validation results

`validate_preprocessing.py`: **27/27 checks passed**, covering split counts and
class balance, zero extraction failures, manifest row/frame counts (25,600),
16 ordered frames per video, manifest↔split agreement, zero cross-split video
leakage, all frame files present at short side 256, sampling determinism and
endpoint coverage, dataset lengths, sample/batch tensor shapes, deterministic
val/test output, sane normalized value ranges, aggregation output shape,
diagnostics key structure, and raw-folder integrity (1601 files, untouched).

## Reproducing

1. `.venv/Scripts/python.exe rangkai-ai/src/preprocessing.py` (single-threaded;
   ~30–50 min for 1600 mostly-1080p videos; prints only after each split).
2. `.venv/Scripts/python.exe validate_preprocessing.py` (expect 27/27).

## Test-set discipline

`test.csv` and `frames/test/` exist on disk but must stay untouched during
model development: no training, no augmentation tuning, no early stopping, and
no repeated probing. Report test metrics once, at the end.
