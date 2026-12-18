# WL-BISINDO Dataset Inspection

- Source: https://www.kaggle.com/datasets/glennleonali/wl-bisindo
- Acquired: manual browser download by team member (Kaggle CLI auth unavailable), 2026-12-13
- ZIP kept at: `rangkai-ai/dataset/raw/archive.zip` (2.13 GB, do not delete)
- Extracted to: `rangkai-ai/dataset/raw/wl-bisindo/` (2.02 GB)
- Total `raw/` disk usage: ~4.0 GB (ZIP + extracted)

## Structure

- Flat folder, no subdirectories.
- 1632 files, all `.mp4` (1600 original + 32 new signer-5 clips, 2026-12-14).
  No metadata, label-map, or train/val/test split files included.
- Every filename matches `signer{S}_label{L}_sample{N}.mp4` (verified: 0 non-matching names).

## Classes (labels)

- 32 classes: label 0–31.
- Balanced: exactly 51 videos per label (32 x 51 = 1632).

## Signers

- 6 signers (0–5), imbalanced:

| Signer | Videos |
|---|---|
| 0 | 120 |
| 1 | 420 |
| 2 | 420 |
| 3 | 320 |
| 4 | 320 |
| 5 | 32 (new; 1 per label, portrait phone clips, all in train) |

- Videos per signer x label combo: 100 combos have 10 videos, 40 combos have 15,
  32 combos (all signer 5) have 1 video.
- 20 of 192 possible combos are missing: signer 0 has no videos for labels 12–31
  (signer 0 covers labels 0–11 only, 10 videos each).
- Sample IDs range 1–16 (new clips are sample 16).

## New signer-5 clips (2026-12-14)

- Source: team member recording session; ZIP kept at
  `rangkai-ai/dataset/raw/drive-download-20261214T083351Z-1-001.zip` (~346 MB).
- 32 portrait clips (1080x1920, one 1080x1508, ~30 fps, 2.3–8.7 s), one per
  class. Labels assigned by recording-time order following the
  `processed/reference/videos/index.html` gesture order (Air first … Malam
  last), confirmed by the team member; embedded mvhd creation times are
  distinct for all 32 files and agree with the filename timestamps.
- Naming: `signer5_label{L}_sample16.mp4`, stored in `raw/wl-bisindo/`.
- All 32 clips were added to the train split only (train grows 1120 → 1152);
  val and test splits are unchanged.

## Notes for later phases

- No label-to-word mapping ships with the dataset; the meaning of labels 0–31
  must come from the Kaggle page or dataset description.
- No official splits; splitting strategy is still to be decided (note the
  signer imbalance and signer 0's partial label coverage when splitting,
  especially for signer-independent evaluation).
- Original files are untouched; preprocessing/training has not started.
