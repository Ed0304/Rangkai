# Rangkai AI — BISINDO Gesture Recognition

Supervised 32-class isolated-word BISINDO classifier on the WL-BISINDO
dataset (Banten variant, CC BY-NC 4.0). Baseline: ImageNet-pretrained
ResNet18, 16 frames per video, temporal mean-pooling of frame probabilities.

## Pipeline

1. Data: `dataset/raw/wl-bisindo/` (1,600 MP4s, git-ignored) —
   see `dataset/DATASET_INSPECTION.md`.
2. Manifest + splits: `dataset/manifest.csv`, `dataset/labels.json`,
   `dataset/splits/{train,val,test}.csv` (seed 42, 35/7/8 per class).
3. Frames: `python src/preprocessing.py` → `dataset/processed/` (25,600
   JPEGs + `frame_manifest.csv`; validated 27/27 by
   `validate_preprocessing.py` at the repo root).
4. Train: `python src/train.py` (from the repo root via
   `.venv/Scripts/python.exe rangkai-ai/src/train.py`).

Docs: `PREPROCESSING_PLAN.md` (approved plan), `PREPROCESSING_CONFIG.md`
(implementation + validation), `requirements.txt` (pinned deps).

## Training

- Model (`src/model.py`): ResNet18, ImageNet weights, 32-class head (~11.2M
  params). Video logits = mean of per-frame log-probabilities.
- Data (`src/dataset.py`): video-level batches (16,3,224,224); train aug
  (crop, ±10° rotation, ±15% brightness/contrast, video-consistent, no
  h-flip); ImageNet normalization; seeded loaders.
- Loop (`src/train.py`): AdamW lr 1e-4, batch 8 videos, ≤30 epochs,
  ReduceLROnPlateau + early stopping (patience 7) on val macro F1.
  Checkpoints `best.pt`/`last.pt` per run; resume with `--resume <last.pt>`;
  smoke-test with `--sanity`. Test split is never loaded during training.
- Diagnostics (`src/evaluate.py`): temporal aggregation + per-signer and
  per-class breakdowns (pure functions, reused by training reports).

## Baseline results (`artifacts/run_resnet18_baseline/`)

25 epochs on an RTX 4060 Laptop (CUDA, ~65 s/epoch, peak 3.07 GB
allocated of 8 GB); early stopped, best epoch 18. Validation (224 videos,
all 32 classes, test set still sealed):

| Metric | Value |
|---|---|
| Accuracy | 0.9911 (222/224) |
| Macro precision | 0.9931 |
| Macro recall | 0.9911 |
| Macro F1 | 0.9913 |

29 of 32 classes perfect; the only errors confuse the time-of-day signs
(one Sore→Siang, one Malam→Siang). Artifacts: `best.pt`, `last.pt`,
`config.json`, `labels.json`, `history.json`, `best_metrics.json`,
`per_class_metrics.json`, `curves_loss.png`, `curves_val.png`,
`confusion_matrix.png`.

## Final test evaluation (`artifacts/run_resnet18_baseline/test_eval/`)

One-time run of `src/eval_test.py` on the sealed 256-video test split with
the frozen epoch-18 checkpoint. No tuning or retraining on test results.

| Metric | Test | Validation (for comparison) |
|---|---|---|
| Accuracy | 0.9922 (254/256) | 0.9911 (222/224) |
| Macro precision | 0.9931 | 0.9931 |
| Macro recall | 0.9922 | 0.9911 |
| Macro F1 | 0.9922 | 0.9913 |

Discrepancies: none adverse — test matches validation within 0.1 pp on every
metric. Error pattern is consistent: the only 2 test errors are time-of-day
confusions (Malam→Pagi, Sore→Siang), same family as the 2 validation errors.
Per-signer test accuracy: signer0 23/23, signer1 61/61, signer2 71/72,
signer3 42/43, signer4 57/57. Files: `test_metrics.json`,
`per_class_metrics.json`, `per_signer_metrics.json`, `diagnostics.txt`,
`predictions.csv`, `confusion_matrix.png`.
