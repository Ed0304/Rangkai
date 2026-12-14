# Webcam Failure Analysis — Air read as Bagaimana

Local-only diagnosis of `dataset/raw/my-clip.mp4` (user clip, intended Air)
with the frozen epoch-18 checkpoint. No data left the machine; no model,
checkpoint, dataset, split, or evaluation artifacts changed.

## 1. Measurements

| Property | User clip | Dataset Air ref (signer0 sample2) |
|---|---|---|
| Resolution | 368x368 square | 1280x720 landscape |
| FPS / frames / duration | 29.9 / 163 / 5.46 s | 28.3 / 60 / 2.12 s |
| Sampled indices | 0,11,22,…,151,162 | 0,4,8,…,55,59 |
| Video top-1 | Bagaimana 0.401 | Air 0.635 |
| Video top-2 | Di mana 0.098 | Cari 0.056 |
| Top-1 − top-2 margin | 0.303 | 0.580 |
| Air probability | 0.051 (5th) | 0.635 (1st) |

Per-frame votes, user clip: **14 of 16 frames vote Bagaimana** (0.22–0.83),
starting at t00 (0.75). Air never exceeds 0.17 on any frame. Dataset ref:
middle 10 frames vote Air at 0.9–0.99; only edge frames scatter.

Plot (aggregate data only, no video pixels):
`rangkai-ai/reports/webcam_vs_dataset_frames.png`

## 2. Frame inspection (frames viewed locally, then deleted)

- t00 (votes Bagaimana 0.75): head-and-shoulders selfie framing, **no hands
  visible at all** — a static portrait the gesture classifier was never
  trained on.
- t08 (votes Bagaimana 0.53): a flat hand sweeping across the chest — the
  gesture execution itself resembles Air, but the framing is extremely
  tight (giant face, hand crossing the face/chest) versus the dataset's
  full-torso-at-distance compositions with gestures in open space.

## 3. Conclusion — most likely failure mechanism

**Framing mismatch, amplified by idle content and a new signer.** The tight
selfie framing puts the hands in the face region, which the model
associates with face-adjacent question signs (Bagaimana wins from frame 0,
before any gesture even starts). The correctly shaped flat-hand motion
cannot recover because scene composition dominates every frame's vote, and
the 5.5 s untrimmed clip adds idle portraits that vote the same way.
Execution error is unlikely (the mid-clip hand shape matches Air); a
preprocessing bug is ruled out (identical pipeline, tensor-verified).

## 4. Recommended fixes (not implemented)

1. Recording guide overlay (face/torso framing box + 2–3 s countdown) so
   captures match the training composition.
2. Trimming/motion gating to drop idle head/tail before sampling.
3. Confidence threshold with "move back / re-record" guidance instead of
   showing weak reads.
4. Longer term: diverse-signer data including close-up framings, or
   signer-adaptive fine-tuning.
