# Unseen-Signer Generalization — Diagnostic Report

Question: why do WL-BISINDO clips classify at 99% while a new user's webcam
gestures misclassify (observed: water/Air read as Bagaimana/How at 0.60)?

Method: code trace of every pipeline stage plus inference probes on a frozen
epoch-18 checkpoint using one val clip (signer0 Air, 60 frames). No
retraining, no checkpoint/split/architecture changes. The user's own webcam
clip was never saved, so a direct clip comparison is still pending (see §6).

## 1. Pipeline trace — no preprocessing mismatch found

| Stage | Dataset path | Webcam path | Match? |
|---|---|---|---|
| Decode | `cv2.VideoCapture`, sequential read | same (`_decode_all_frames`) | Yes |
| Sampling | 16 uniform indices (`sample_frame_indices`) | same function | Yes |
| Resize | short side 256, INTER_AREA | same (`resize_short_side`) | Yes |
| Crop | center 224 | same (`eval_video_transform`) | Yes |
| Color | BGR→RGB before PIL | same | Yes |
| Normalize | ImageNet mean/std | same constants | Yes |
| Inference | per-frame softmax, temporal mean | same (`predict_video_proba`) | Yes |
| Mirroring | none anywhere | none anywhere | Yes (neutral) |

Tensor-level equivalence between the serving path and the training path was
already proven in Phase 5 (25/25). The pipeline is faithful; the failure is
in what the pipeline is fed and what the model learned.

## 2. Confirmed findings (measured)

Baseline on the clean val clip: Air 0.635. Per-frame profile shows the
model reads ~8–10 middle frames confidently (0.9–0.99) while edge frames
vote near-randomly at 0.13–0.27 — idle/rest frames actively dilute the vote.

Robustness probes (same clip, single factor each):

| Condition | Top-1 | Effect |
|---|---|---|
| Clean | Air 0.635 | baseline |
| Idle head/tail padding 2x length | Air 0.385 | −0.25 |
| Idle head/tail padding 3x length | Air 0.305 | −0.33 |
| 1.25x tighter framing | Air 0.536 | −0.10 |
| 1.5x tighter framing | Air 0.386 | −0.25 |
| 0.6x brightness (dim room) | Air 0.474 | −0.16 |

Each factor alone keeps top-1 but with a collapsed margin; runner-ups shift
(Belajar, Tuli, Cari, Terima kasih depending on condition). A new signer
adds appearance, clothing, room, camera, and execution differences on top —
a flip to Bagaimana at 0.60 is exactly the expected failure mode, and it is
consistent with val diagnostics (mean confidence 0.77; errors cluster on
visually similar signs).

## 3. Root causes, ranked by confidence

1. **Recording domain shift (high).** Untrimmed webcam clips (idle before/
   after the gesture), different framing/distance, lighting, background,
   and clothing vs. the uniform dataset conditions. Each measured above.
2. **Unseen-signer variation (high).** All 5 training signers appear in
   every split; the 99% scores never tested a new person. Body, hands,
   and gesture execution all shift at once.
3. **Model limitations (medium).** Temporal mean-pooling lets idle frames
   outvote gesture frames; single center crop is framing-sensitive; no
   signer-independent training was ever run (explicitly out of scope).
4. **Preprocessing mismatch (ruled out).** §1 + Phase 5 equivalence.

## 4. Recommended next experiments

1. Run this report's diagnostics on a real user clip (see §6) — per-frame
   profile will show whether idle frames or the gesture frames dominate.
2. Guided re-record: plain wall, torso framing matching the reference
   videos, start/stop tight on the gesture; compare confidence before/after.
3. Trimming ablation: auto-trim low-motion head/tail before sampling and
   re-score the padded probes (expects recovery toward 0.6).

## 5. Proposed improvements (not implemented)

- Client or server-side trimming/VAD-style motion gating so idle frames
  never reach the sampler (attacks cause #1 directly).
- Recording overlay guide (framing box + countdown) to standardize
  distance and timing.
- Confidence threshold with "try again" UX instead of showing weak reads.
- Data-side (bigger): collect diverse-signer clips, signer-held-out
  evaluation, augmentation tuned to rooms/clothing, temporal attention
  head instead of mean-pooling.

## 6. To complete the diagnosis

Save one failing webcam recording as
`rangkai-ai/dataset/raw/my-clip.mp4` (git-ignored) and say the word —
I will run the per-frame/top-5/aggregation workup on the exact failing
input and confirm which factor dominates for your setup.
