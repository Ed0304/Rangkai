# WL-BISINDO Dataset Inspection

- Source: https://www.kaggle.com/datasets/glennleonali/wl-bisindo
- Acquired: manual browser download by team member (Kaggle CLI auth unavailable), 2026-12-13
- ZIP kept at: `rangkai-ai/dataset/raw/archive.zip` (2.13 GB, do not delete)
- Extracted to: `rangkai-ai/dataset/raw/wl-bisindo/` (2.02 GB)
- Total `raw/` disk usage: ~4.0 GB (ZIP + extracted)

## Structure

- Flat folder, no subdirectories.
- 1600 files, all `.mp4`. No metadata, label-map, or train/val/test split files included.
- Every filename matches `signer{S}_label{L}_sample{N}.mp4` (verified: 0 non-matching names).

## Classes (labels)

- 32 classes: label 0–31.
- Perfectly balanced: exactly 50 videos per label (32 x 50 = 1600).

## Signers

- 5 signers (0–4), imbalanced:

| Signer | Videos |
|---|---|
| 0 | 120 |
| 1 | 420 |
| 2 | 420 |
| 3 | 320 |
| 4 | 320 |

- Videos per signer x label combo: 100 combos have 10 videos, 40 combos have 15.
- 20 of 160 possible combos are missing: signer 0 has no videos for labels 12–31
  (signer 0 covers labels 0–11 only, 10 videos each).
- Sample IDs range 1–15.

## Notes for later phases

- No label-to-word mapping ships with the dataset; the meaning of labels 0–31
  must come from the Kaggle page or dataset description.
- No official splits; splitting strategy is still to be decided (note the
  signer imbalance and signer 0's partial label coverage when splitting,
  especially for signer-independent evaluation).
- Original files are untouched; preprocessing/training has not started.
