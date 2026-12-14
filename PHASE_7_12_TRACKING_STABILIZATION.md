# Phase 7.12 — MediaPipe Landmark Tracking Stabilization

## Scope and integrity

This was an isolated detection and tracking experiment. It used the same 18
validation clips listed in `rangkai-ai/experiments/phase_7_12_stabilization/sample.csv`.
The sealed test split was not read. No classifier was trained, and no model,
split, production service, or production Python environment was changed.

The Phase 7.11 files under
`rangkai-ai/experiments/phase_7_11_mediapipe/artifacts/` were read-only inputs.
The new baseline reproduced all 1,172 Phase 7.11 frame observations and all
18,417 landmark rows exactly (excluding per-frame timing). New participant
derived data and diagnostic images are under this phase's ignored
`artifacts/` directory. `rangkai-ai/.gitignore` already excludes
`experiments/**/artifacts/` and `*.task`; no dataset videos, model bundles,
landmark data, or diagnostic images are tracked.

## Method

The isolated `.venv-mediapipe` environment was used (MediaPipe 1.4.0,
OpenCV 5.1.0, CPU/XNNPACK). The detector bundle is the Phase 7.11
`hand_landmarker.task` with SHA-256
`fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`.
Each clip had a fresh VIDEO-mode hand landmarker, two-hand capacity, and the
original decoded-frame timestamps. The controlled threshold grid ran over all
18 clips. Sharpening, CLAHE, gamma brightening, and stride-2 sampling were
limited to the Phase 7.11 failure examples: Berangkat (1920×1080) and Maaf
(1280×720). A separate original-processing focus run provides matched
comparison for those variants.

Definitions:

- **Detection rate:** evaluated frames with at least one detected hand.
- **Mid-gesture miss rate:** zero-hand frames between 15% and 85% of the
  decoded clip, using decoded length from the full-frame baseline (the source
  container frame count over-reports some variable-frame-rate clips).
- **Track loss:** a detected frame followed by a zero-hand frame. The stride-2
  count is on sampled frames and is not directly comparable to full-rate runs.
- **Two-hand rate:** evaluated frames with two detected hands.
- **Handedness switches:** raw detector label-set changes between observed
  frames. Track association uses greedy nearest-wrist matching within 0.25
  normalized image units and permits up to four missing decoded frames.
  Majority smoothing uses a five-observation window on each associated track;
  ties retain the prior label when possible.
- **Wrist stability:** normalized 2D displacement between associated wrist
  observations; a jump is greater than 0.15. This is a coarse image-space
  measure, not anatomical motion accuracy.
- **Processing time:** mean detector inference milliseconds per evaluated
  frame and summed inference time. It excludes model-load and some decode,
  preprocessing, and CSV-write overhead.

## Full 18-video threshold grid

| Configuration (detection / presence / tracking) | Detection | Mid miss | Track losses | Two-hand | Raw hand switches | Track switches after association | After majority smoothing | Wrist jumps | Mean inference |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Baseline 0.50 / 0.50 / 0.50 | 62.88% | 17.01% | 43 | 11.95% | 95 | 58 | 5 | 5 | 31.9 ms |
| Detection-low 0.35 / 0.50 / 0.50 | 62.97% | 17.14% | 44 | 12.12% | 96 | 57 | 11 | 6 | 37.0 ms |
| Presence-low 0.50 / 0.35 / 0.50 | **64.33%** | **15.30%** | 43 | **13.05%** | 112 | 59 | 13 | 4 | 31.8 ms |
| Tracking-low 0.50 / 0.50 / 0.35 | 61.01% | 19.46% | 53 | 10.41% | 72 | 58 | 12 | 7 | 32.4 ms |
| Balanced-high 0.65 / 0.65 / 0.65 | 60.58% | 18.73% | **37** | 11.60% | 98 | **49** | 11 | **2** | 32.6 ms |

Lowering presence confidence gives the best coverage in this grid: about 1.45
percentage points more detections and 1.71 points fewer mid-gesture misses.
However, it also increases raw handedness switches from 95 to 112 and
smoothed per-track switches from 5 to 13. The lower detection threshold adds
almost no coverage, while increasing mean inference time and instability
measures. The higher balanced setting reduces track losses and large wrist
jumps, but loses coverage and has a higher mid-gesture miss rate. No
configuration is a clear improvement across the measures.

The all-clip baseline mean wrist displacement was 0.01595 normalized units;
only 5 of 829 associated steps exceeded 0.15. Reacquisition after missed
frames is a principal source of those jumps, rather than ordinary coordinate
jitter.

## Signer results at the original thresholds

| Signer | Videos | Detection | Mid miss | Track losses | Raw hand switches | Two-hand frames |
|---:|---:|---:|---:|---:|---:|---:|
| 0 | 2 | 58.3% | 17.3% | 3 | 4 | 1 |
| 1 | 4 | 70.1% | 8.8% | 8 | 22 | 8 |
| 2 | 4 | 62.8% | 11.8% | 6 | 14 | 82 |
| 3 | 4 | 73.7% | 18.4% | 13 | 23 | 7 |
| 4 | 4 | **48.6%** | **31.4%** | 13 | **32** | 42 |

Signer 4 remains the weakest group, consistent with Phase 7.11. These are only
four clips per signer (two for signer 0), so this is a descriptive audit, not
a signer-generalization estimate. The two-hand frames are concentrated in
the known two-handed examples, but detection still misses many frames in
those clips.

## Blur, preprocessing, and sampling

The face-free diagnostic crops confirm substantial hand motion blur in the
Berangkat miss and a brief loss in Maaf. Source sizes are the original
1280×720 and 1920×1080 recordings; changing pixel contrast does not recover
motion detail that was not captured.

| Focus-only configuration | Detection | Mid miss | Track losses | Raw switches | Wrist jumps | Mean inference |
|---|---:|---:|---:|---:|---:|---:|
| Original processing | 59.21% | 19.44% | 5 | 4 | 0 | 33.6 ms |
| Mild unsharp mask | 57.89% | 21.30% | 5 | 3 | 1 | 33.9 ms |
| CLAHE on luminance | 59.87% | 19.44% | 5 | 2 | 0 | 35.6 ms |
| Gamma brightening (1.2) | 59.21% | 19.44% | 6 | 8 | 0 | 35.3 ms |

The differences are small and based on two clips. CLAHE's slight detection
gain does not reduce mid-gesture misses; gamma increases label switches;
sharpening reduces detection and raises mid misses. There is no defensible
preprocessing win from this sample.

Stride-2 was compared on the same 77 even-index frames as the full-rate
baseline for these two clips. Baseline detection was 59.74% versus 58.44% for
stride-2. Mid-gesture misses rose from 16.67% (9/54 sampled mid frames) to
20.37% (11/54). It uses roughly half as many detector calls, but provides no
coverage or continuity benefit. The longer interval also makes per-step
displacement larger by construction; it should not be read as increased
physical jitter.

## Short-gap interpolation and identity stabilization

The derived trajectory files leave raw observations intact. A missing frame
stays marked `detection_present=false`; interpolated points carry
`provenance=estimated_linear` and a maximum-gap policy of 2 or 4 frames.
Longer gaps remain absent. At baseline, 19 wrist gaps (25 missing points)
qualify under the 2-frame policy and 22 gaps (36 points) under the 4-frame
policy. The full-landmark derived CSV applies the same policies to all 21
points; these estimates never count as detections or enter detection metrics.

Linear interpolation visually closes brief breaks but smooths over real
motion peaks and does not recover blurred finger poses. It is useful for
visualization or as an explicitly masked input feature, not a replacement for
observations. The median filter reduces switches on identity-linked tracks
(58 linked-label changes to 5 smoothed changes at baseline), but smoothing
can also hide rapid true changes, and nearest-wrist linking can associate the
wrong hands during crossing or re-acquisition.

Geometry-only laterality was checked using whether an associated track's
normalized x-coordinate crosses the image midline. Six of 42 baseline wrist
tracks crossed it, while 23 tracks had a detector handedness label flip.
Image-side location therefore does not explain most label flips, and image
left/right is not anatomical left/right without reliable camera-mirroring and
body-side context. It is not a safe substitute for the detector label here.

## Artifacts and reproduction

Tracked phase scripts and sample manifest:

- `rangkai-ai/experiments/phase_7_12_stabilization/detect_lib.py`
- `rangkai-ai/experiments/phase_7_12_stabilization/run_experiments.py`
- `rangkai-ai/experiments/phase_7_12_stabilization/analyze_experiments.py`
- `rangkai-ai/experiments/phase_7_12_stabilization/sample.csv`

Ignored generated outputs include `experiment_metrics_by_video.csv`,
`experiment_metrics_by_signer.csv`, `configuration_comparison.csv`,
`sampling_comparison.csv`, `interpolation_gap_ledger.csv`,
`interpolated_wrist_trajectories.csv`, `interpolated_landmarks.csv`,
`geometry_laterality_by_track.csv`, and figures in `artifacts/figures/`.
The scripts compare the 0.50 baseline against Phase 7.11 on every run and
fail if frame or landmark rows differ.

From the repository root, with the isolated environment:

```powershell
$env:MPLCONFIGDIR = (Resolve-Path rangkai-ai/experiments/phase_7_12_stabilization/artifacts).Path + '\.mplconfig'
.venv-mediapipe\Scripts\python.exe rangkai-ai/experiments/phase_7_12_stabilization/run_experiments.py
.venv-mediapipe\Scripts\python.exe rangkai-ai/experiments/phase_7_12_stabilization/analyze_experiments.py
```

## Recommendation

1. **Tracking is not yet sufficiently reliable to justify a landmark
   classifier experiment.** Interpolation and per-track smoothing make
   trajectories easier to inspect, but they do not fix observation loss or
   establish correct landmarks.
2. **Additional detection work is needed.** The mid-gesture miss rate remains
   about 15–19% across threshold configurations, preprocessing has no clear
   win, and signer 4 has a 31.4% mid-gesture miss rate. More clips and a
   targeted blur/frame-rate audit are needed before choosing settings.
3. **Keep production RGB-only recognition.** Nothing here measured gesture
   classification accuracy, and the limited, biased detector sample cannot
   support a landmark model decision. Revisit landmark classification only
   after detection continuity and signer variation improve on a larger,
   signer-stratified validation sample.

These conclusions apply only to the 18 selected validation videos and the
tested MediaPipe bundle/configurations. There is no claim about gesture
recognition accuracy or unseen-signer performance.
