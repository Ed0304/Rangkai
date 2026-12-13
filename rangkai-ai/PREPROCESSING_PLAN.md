# Rangkai Preprocessing Plan — WL-BISINDO Baseline

Objective: supervised 32-class isolated-word BISINDO classifier. Unseen-signer
generalization is NOT a goal of this baseline, but signer metadata is preserved
so signer-independent evaluation can be done later.

Status: PROPOSED — awaiting review. No preprocessing or training implemented.

## 1. Dataset facts (measured, not assumed)

Source: WL-BISINDO, Banten variant
([Kaggle](https://www.kaggle.com/datasets/glennleonali/wl-bisindo),
paper Kindy et al. 2025, doi:10.1016/j.procs.2025.08.277).
License: CC BY-NC 4.0 (non-commercial use only).

Video probe of all 1600 files (`rangkai-ai/dataset/manifest.csv`):

- 1600/1600 videos open and decode. Zero unreadable files.
- All `.mp4`, H.264-style phone recordings, landscape.
- Resolutions: 1353 at 1920x1080, 247 at 1280x720 (mixed even within a signer).
- Frame rate is VARIABLE: container fps ranges 24.87–30.0 (1159 files report
  exactly 30.0). Time-based sampling is therefore unreliable; sample by frame
  index, not by timestamp.
- Frame counts: min 42, median 65, max 178.
- Durations: min 1.4 s, median 2.17 s, max 6.05 s.
- Classes: 32 labels (0–31), exactly 50 videos each (balanced).
- Signers: 5 total — signer0 120, signer1 420, signer2 420, signer3 320,
  signer4 320. Signer0 covers labels 0–11 only (10 videos each); 20 of 160
  signer x label combos are empty.
- No metadata, label map, or official split ships with the dataset.

## 2. Label-to-word mapping (official, from the Kaggle dataset description)

| Label | Gloss | English | Label | Gloss | English |
|---|---|---|---|---|---|
| 0 | Air | Water | 16 | Mengapa | Why |
| 1 | Belajar | Learn | 17 | Bagaimana | How |
| 2 | Cari | Search | 18 | Merah | Red |
| 3 | Hari | Day | 19 | Kuning | Yellow |
| 4 | Ingat | Remember | 20 | Hijau | Green |
| 5 | Lagi | Again | 21 | Hitam | Black |
| 6 | Maaf | Sorry | 22 | Dengar | Hear |
| 7 | Makan | Eat | 23 | Berangkat | Depart |
| 8 | Motor | Motorcycle | 24 | Datang | Come |
| 9 | Saya | I | 25 | Teman | Friend |
| 10 | Terima kasih | Thank you | 26 | Keluarga | Family |
| 11 | Tuli | Deaf | 27 | Rumah | House |
| 12 | Apa | What | 28 | Pagi | Morning |
| 13 | Siapa | Who | 29 | Siang | Noon |
| 14 | Kapan | When | 30 | Sore | Afternoon |
| 15 | Di mana | Where | 31 | Malam | Night |

Machine-readable copy: `rangkai-ai/dataset/labels.json`.

## 3. Deterministic frame sampling for ResNet18

ResNet18 is an image backbone, so each video becomes a fixed set of frames;
temporal aggregation (mean pooling or a sequence head) is a training-phase
decision, not covered here.

- 16 frames per video, uniform by frame INDEX: `round(linspace(0, T-1, 16))`.
  Index-based because fps metadata is untrustworthy (see §1).
- Every video has >= 42 frames, so 16 distinct frames always exist; no padding
  or duplication needed. Robustness fallback (for future data): repeat the last
  frame if a video ever has fewer than 16.
- Deterministic: identical indices on every run. Stochasticity lives only in
  augmentation (§4), driven by a seeded RNG.

## 4. Preprocessing and augmentation (proposed)

Shared (all splits):

- Decode -> sample 16 frames (§3) -> resize shorter side to 256 -> 224x224
  crop (center for val/test) -> normalize with ImageNet mean/std (ResNet18 is
  ImageNet-pretrained).

Train-only augmentation:

- Random 224x224 crop, small rotation (±10°) and affine/translate jitter,
  brightness/contrast jitter. Applied identically to all 16 frames of a video
  (video-level consistency, no per-frame randomness).
- NO horizontal flip by default: mirroring can change a sign's meaning or
  dominant hand. Revisit only as an explicit experiment.
- NO frame-order shuffling: temporal order is part of the gesture.

Val/test: deterministic center crop, no augmentation.

## 5. Video-level split (proposed, reproducible)

Method: group by label, sort by filename, shuffle with `random.Random(42)`,
assign first 35 -> train, next 7 -> val, last 8 -> test. Whole videos only;
frames from one video never span splits; signer column kept in every file.

Exact 70/15/15 is impossible at 50 videos/class (7.5 videos), so per class:

| Split | Per class | Total | Share |
|---|---|---|---|
| train | 35 | 1120 | 70% |
| val | 7 | 224 | 14% |
| test | 8 | 256 | 16% |

Verified: all 32 classes in every split, balanced within each split, all 1600
files assigned exactly once. Signer overlap across splits is intentional for
this baseline (signer-dependent evaluation, matching the paper's SD setting).

Files: `rangkai-ai/dataset/splits/train.csv`, `val.csv`, `test.csv`
(columns: file, label, gloss, signer, sample_id).

## 6. Leakage and integrity rules

- Split once at the video level before any frame extraction; downstream code
  reads only its own split file.
- No frame from a train video may appear in val/test, including via
  augmentation or cached frame dumps.
- Original videos stay read-only under `dataset/raw/` (git-ignored).
- Processed frames (when approved) go to `dataset/processed/` (git-ignored).

## 7. Reference points (external, for context only)

- Paper baseline (signer-dependent): MViTv2 top-1 97.08%.
- Independent implementation (CNNsa-BiLSTM vs MViTv2-S, same 70/15/15 seed-42
  video-level design, 15 fps uniform sampling, 224x224, 30-frame sequences):
  95.31% / 99.22% on their 256-video test split.

## 8. Open decisions for review

1. Approve the 35/7/8 per-class split (vs. 35/8/7 — larger val instead of test)?
2. Approve 16 uniform index-based frames (vs. 32, or fps-normalized resampling)?
3. Approve the no-horizontal-flip default?
4. Approve ImageNet normalization + ResNet18-pretrained start?
