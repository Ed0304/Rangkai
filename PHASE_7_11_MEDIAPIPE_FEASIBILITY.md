# Phase 7.11 — MediaPipe Hand Landmark Feasibility Test

Exploratory experiment only. Nothing here is integrated into the production
app, and the ResNet18 pipeline, checkpoint, splits, and serving code are
untouched. The sealed test set was never opened.

## 1. Environment inspection

Production environment (repo-root `.venv`, read-only during this phase):

- Python 3.13.7, OpenCV 5.1.0, PyTorch 2.15+cu132 (CUDA available),
  torchvision 0.29.2, numpy 2.5.4, pandas 3.1.2.
- No MediaPipe installed; no `.task` model assets anywhere in the repo.
- Dataset: 1600 WL-BISINDO videos, 32 balanced classes x 50, 5 signers,
  `labels.json` + `manifest.csv` + `splits/{train,val,test}.csv` present.
- Val split: 224 videos (7 per class), signers 0/1/2/3/4 = 18/52/56/48/50.
  Mixed 720p/1080p at ~25-30 fps, 42-178 container-reported frames.

MediaPipe 1.4.0 on PyPI supports Python 3.13 on Windows, but its pip package
depends on `opencv-contrib-python`, which would collide with the pinned
`opencv-python==5.1.0.95` in the production venv. With user approval, the
experiment therefore runs in an isolated venv that leaves production alone:

- `.venv-mediapipe/` (git-ignored): mediapipe 1.4.0, numpy 2.5.5,
  opencv-contrib-python 5.1.0.95, pandas 3.1.2, matplotlib 3.11.2, pillow 13.
- Model: `hand_landmarker.task` (float16 bundle, 7,819,105 bytes,
  sha256 `fbc2a30080c3c557…`) from Google's MediaPipe model storage,
  downloaded over Python SSL after the sandbox's schannel TLS failed.
- Inference runs on CPU (XNNPACK delegate); no GPU delegate was used.

## 2. Sample selection

18 validation videos (all split=`val`), 18 distinct labels, all 5 signers,
both resolutions; see `rangkai-ai/experiments/phase_7_11_mediapipe/sample.csv`
for the full identifier/class/signer/split record:

- Signer 0 (720p, 2 videos): Air L0, Maaf L6.
- Signer 1 (1080p, 4): Terima kasih L10, Kapan L14, Berangkat L23, Malam L31.
- Signer 2 (2x720p + 2x1080p, 4): Belajar L1, Saya L9, Bagaimana L17, Teman L25.
- Signer 3 (1080p, 4): Ingat L4, Apa L12, Hijau L20, Pagi L28.
- Signer 4 (1080p, 4): Cari L2, Motor L8, Di mana L15, Keluarga L26.

One-hand vs two-hand membership was unknown before extraction (no dataset
metadata records it), so coverage was maximised by spreading labels and
signers; extraction itself revealed 3 genuinely two-handed signs (Section 4).
No splits or labels were modified.

## 3. Extraction method

Script: `rangkai-ai/experiments/phase_7_11_mediapipe/extract_landmarks.py`.

- Hand Landmarker in VIDEO mode, `num_hands=2`, detection/presence/tracking
  thresholds 0.5/0.5/0.5. One fresh landmarker instance per video, because
  VIDEO mode requires monotonically increasing timestamps per stream and
  tracking state must not leak across videos (a shared instance failed with
  "Input timestamp must be monotonically increasing" on video 2+).
- Every decoded frame is processed (no temporal subsampling); frame index and
  millisecond timestamps are preserved from container fps.
- Recorded per hand: 21 normalized (x, y, z) landmarks, 21 world landmarks,
  handedness label + score. Per frame: hand count, both handedness
  classifications, inference milliseconds.
- Frames with no detection yield zero landmark rows, never zero-filled rows;
  the frame record keeps `num_hands=0` so absence stays explicit. No video
  assumes two hands; per-frame errors are caught, counted, and recorded.
  Result: 1172 frames processed, 0 errors.

A dataset note: container metadata over-reports frame counts for these VFR
phone recordings (e.g. one video reports 155 frames but decodes 95). The
extraction loop is the same sequential `cv2.VideoCapture.read()` loop the
production preprocessor uses, so decoded counts are the ground truth both
pipelines share; "total frames" below means decoded frames.

## 4. Quantitative metrics

Per-video metrics: `mediapipe_detection_metrics.csv` (18 rows, in the
git-ignored artifact directory). Definitions: detection rate = frames with
>= 1 hand / total; missing-landmark rate = 1 - detection rate; track loss =
>= 1 hand -> 0 hands transition; handedness switch = handedness label-set
change between consecutive detected frames; wrist jump = linked-track wrist
displacement > 0.15 normalized units between detected frames.

Aggregate (18 videos, 1172 frames, 18,417 landmark rows):

| Metric | Value |
|---|---|
| Detection rate (>= 1 hand) | 0.629 |
| Two-hand rate | 0.119 (140 frames) |
| Average hands per frame | 0.748 |
| Missing-landmark rate | 0.371 |
| Track losses | 43 (~2.4 per video) |
| Handedness switches | 95 (50 same-count L/R flips + 45 count changes) |
| Wrist jumps | 5 / 830 linked pairs (0.6%) |
| Mean handedness score | 0.924 (p10 0.76, min 0.50) |
| Inference time | 41.4 s total, ~35 ms/frame CPU (84 s wall incl. model load x18) |

Per-signer detection rate: signer 0: 0.583 (2 videos), signer 1: 0.701,
signer 2: 0.628, signer 3: 0.737, signer 4: 0.486. Signer 4 is the worst and
also has the most handedness switches (32 of 95). Per-resolution: 720p 0.581
(4 videos) vs 1080p 0.645 (14 videos); the gap is small and confounded with
signer (all signer-0 clips are 720p), so resolution alone does not explain
misses. Per-video detection ranges 0.41 (Cari, signer 4) to 0.88 (Apa,
signer 3); full table in the CSV.

Where misses happen: of 435 zero-hand frames, 292 (67%) fall in the first
or last 15% of their video (hands entering/leaving the frame or rest pose,
largely benign), while 143 (33%) are mid-gesture misses that a classifier
would have to survive. Three signs are genuinely two-handed and detected as
such: Bagaimana (47/75 two-hand frames), Teman (35/61), Motor (31/68). Other
videos show only sporadic 1-7 two-hand frames. Handedness over detections is
712 Right vs 165 Left.

## 5. Visual inspection

Diagnostic images live in `artifacts/figures/` (local only, git-ignored).
Every final crop was visually verified to exclude participant faces: success
frames use tight hand-region crops; miss frames are cropped at the hand
location taken from the nearest detected frame. An early center-crop version
exposed faces and was deleted.

- `overlay_1hand.png` (Keluarga, signer 4): 21 landmarks + skeleton track a
  one-handed sign cleanly against the torso.
- `overlay_2hands.png` (Teman, signer 2): both hands tracked with plausible
  skeletons while the fingers interleave.
- `overlay_failure.png` (Berangkat, signer 1) and `overlay_trackloss.png`
  (Maaf, signer 0): the missed hand is present in frame but heavily
  motion-blurred, which is the dominant mid-gesture failure mode observed.
- `stability_displacement.png`: per-frame wrist displacement for the calmest
  and jumpiest videos (Section 6).
- `wrist_trajectories.png`: wrist paths for 6 classes (Section 7).

MediaPipe always emits exactly 21 points per detected hand (asserted in the
analysis script), so finger-level failures appear as misplaced points or
whole-hand misses, never as partially missing fingers.

## 6. Stability analysis

Hands were linked across consecutive detected frames by greedy nearest-wrist
matching (detector hand-index order is not trusted for identity).

- Coordinate stability is good: only 5 of 830 linked wrist displacements
  exceed 0.15 normalized units, and each sits across a detection gap, i.e.
  re-acquisition after a miss plus genuine motion during the gap, not
  coordinate jitter. Typical per-frame displacement is below 0.05.
- Presence stability is poor: 43 track losses across 18 clips plus 143
  mid-gesture zero frames. Inspection ties these to motion blur during fast
  hand movement, with edge-of-clip misses from hands out of frame.
- Handedness stability is poor: 50 same-count Left/Right flips between
  consecutive detected frames. Signers do not swap hands mid-gesture, so
  these are detector-side flips; raw handedness labels cannot be trusted as
  a feature without smoothing or re-derivation from geometry.
- No evidence of systematic landmark drift: calm videos hold smooth tracks
  across dozens of frames (top panel of `stability_displacement.png`).

Stable coordinates do not prove gesture-recognition accuracy; they only show
the position signal is clean when the detector fires.

## 7. Exploratory class separability (no classifier trained)

`wrist_trajectories.png` plots the longest linked wrist path for 6 classes.
Paths show class-conditional spatial tendencies (Ingat compact and high near
the head; Air a horizontal sweep plus drop; Saya/Kapan low vertical paths)
but overlap heavily in the central-vertical band, so wrist position alone
would separate classes weakly. The more promising signals are finger
configuration (21-point shape, not inspected beyond overlays) and hand-count
structure (Bagaimana/Teman/Motor are clearly two-handed; most others are
one-handed). Similar wrist envelopes (e.g. Air vs Cari) warn that trajectory
shape alone will confuse some classes. No classifier was trained and no
accuracy is claimed from this inspection.

## 8. Output artifacts

Committed (reproducible, no participant data):

- `PHASE_7_11_MEDIAPIPE_FEASIBILITY.md` (this report, repo root).
- `rangkai-ai/experiments/phase_7_11_mediapipe/sample.csv` — the 18-video
  manifest (identifiers, class, signer, split, video metadata).
- `rangkai-ai/experiments/phase_7_11_mediapipe/extract_landmarks.py` —
  VIDEO-mode extraction; `analyze_metrics.py` — metrics, figures, samples.

Local only (`rangkai-ai/experiments/phase_7_11_mediapipe/artifacts/`,
git-ignored via `rangkai-ai/.gitignore`, pending privacy/licensing review):

- `mediapipe_detection_metrics.csv` — 18-row per-video metric table.
- `mediapipe_landmarks_sample.csv` — 3,717 full landmark rows for 3 videos:
  best detection (Apa s3_l12_s10), most two-handed (Bagaimana s2_l17_s12),
  worst detection (Cari s4_l2_s4).
- `frames.csv` (1,172 per-frame detection records), `landmarks_full.csv`
  (18,417 rows, all videos), `hand_landmarker.task` (model bundle),
  `figures/` (4 landmark overlays + 2 analysis plots).

Reproduce from repo root with the experiment venv:

```
.venv-mediapipe\Scripts\python.exe rangkai-ai/experiments/phase_7_11_mediapipe/extract_landmarks.py
.venv-mediapipe\Scripts\python.exe rangkai-ai/experiments/phase_7_11_mediapipe/analyze_metrics.py
```

No raw videos or extracted full frames are stored in the repository.

## 9. Comparison with the existing ResNet18 pipeline

- What ResNet18 captures: the frame encoder (`src/model.py`) is an
  ImageNet-pretrained ResNet18 scoring each of 16 uniform 224px frames, with
  frame probabilities averaged over time. It sees whole-frame appearance —
  hand shape as texture, arm/torso pose, clothing, and background — but its
  temporal mean pooling discards motion order, and it can latch onto
  signer- or background-correlated appearance (cf. the webcam
  generalisation reports).
- What MediaPipe adds: explicit hand geometry — 21 (x, y, z) points plus
  world coordinates per hand, handedness, and a true temporal sequence at
  full frame rate. In principle this is signer- and background-invariant and
  preserves the motion the mean-pooled ResNet throws away.
- What landmarks lose: all appearance context (face, torso, objects),
  hand texture detail, and — critically — 37% of frames entirely, since a
  miss yields no data rather than a noisy observation. They also inherit
  detector bias (see signer 4 below).
- Failure correlation: misses concentrate on one signer (4: 0.486 vs 0.74
  for signer 3) and on fast-motion frames (verified motion blur), not on
  resolution. With 4 videos per signer this is suggestive, not conclusive —
  signer 4's clips may simply contain faster signing — but any landmark
  model must be evaluated signer-by-signer before it can be trusted.
- Hybrid justification: not yet. RGB + landmark fusion is technically
  plausible (geometry complements appearance, and ordered sequences
  complement mean pooling), but fusing a stream that drops 37% of frames
  and flips handedness 50 times per 737 detections would inject noise, not
  signal, today. The preprocessing limitations in Section 11 come first.

## 10. Integrity record

- ResNet18 not retrained; checkpoint, splits, and labels untouched.
- Sealed `test.csv` never opened (only the splits directory listing and
  train/val contents were read).
- FastAPI, Express, Next.js, production dependencies, and configuration
  unchanged — the production `.venv` was only read (version checks) and
  used as the base interpreter for the new isolated venv.
- No classifier trained or fine-tuned; no accuracy claimed.
- No identifiable participant imagery committed; all pixel and landmark
  artifacts are git-ignored (`.venv-mediapipe/`, `experiments/**/artifacts/`,
  `*.task`); final figure crops were individually verified face-free.

## 11. Final recommendation

**2. Partially promising — investigate detection and preprocessing
limitations.**

Evidence for promise: the pipeline runs end to end on dataset videos;
coordinates are clean when the detector fires (0.6% jumps, typical drift
below 0.05); genuinely two-handed signs are recovered as two-handed; and
wrist trajectories plus hand-count structure show class-conditional tendencies.

Evidence against proceeding directly to classifier experiments: 37% of
frames yield no landmarks, a third of misses are mid-gesture (not just
hands out of frame), motion blur defeats the detector exactly during the
fast movements that may define signs, handedness flips 50 times across the
sample, and detection varies strongly by signer (0.49-0.74).

Suggested next steps before any landmark-based classifier: (a) blur-aware
frame handling or sharper temporal sampling; (b) detection-gap bridging
(interpolation/hold) with explicit missingness features; (c) handedness
smoothing or geometry-derived laterality; (d) a larger signer-stratified
detection audit to confirm the signer-4 effect. Until then, retain the
RGB-only architecture for production.

