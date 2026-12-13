# Rangkai Presentation Guide (Slides 5–14)

Design specification for the remaining final-project slides. Slides 1–4
(Title, Problem, Solution, Architecture) already exist and set the visual
identity referenced below.

Status at time of writing: preprocessing validated and complete; ResNet18
training IN PROGRESS (no results yet); real model inference NOT integrated
(Studio predictions are mocked); FastAPI service is an empty placeholder.

## Global visual rules (match slides 1–4)

- Wide 16:9, dark slate background, teal + mint accents, white content cards.
- One headline + one takeaway banner per slide; takeaway must survive alone.
- Numbered steps with directed arrows for every workflow; no unlabelled icons.
- Max ~6 bullets per slide; numbers live in charts, tables, or stat callouts.
- Status ribbon on slides 9–12: green = done, amber = in progress, grey = planned.
- Fonts, header/footer, and slide numbers identical to slides 1–4.

## Evidence sources (do not invent numbers)

- `rangkai-ai/dataset/DATASET_INSPECTION.md`, `manifest.csv`, `labels.json`
- `rangkai-ai/PREPROCESSING_PLAN.md`, `rangkai-ai/PREPROCESSING_CONFIG.md`
- `rangkai-ai/dataset/splits/*.csv`
- `rangkai-ai/artifacts/run_resnet18_baseline/` — config, history, curves,
  confusion matrix, per-class metrics (AVAILABLE ONLY AFTER TRAINING ENDS)
- Never use `run_sanity/` numbers as results; those plots are layout
  placeholders only.

---

## Slide 5 — Dataset and Data Exploration

- Headline: "WL-BISINDO: 1,600 videos, 32 signs, 5 signers."
- Takeaway: a real, balanced, public BISINDO dataset grounds the project.
- Essentials: WL-BISINDO (Banten variant, Kindy et al. 2025, CC BY-NC 4.0);
  1,600 RGB MP4s; 32 classes x 50 videos; 5 signers; all videos readable.
- Honest findings: signer imbalance (120/420/420/320/320); signer 0 covers
  labels 0–11 only (20 of 160 signer x label combos empty); mixed 1080p/720p;
  variable frame rate 24.87–30 fps; 42–178 frames (median 65); 1.4–6.05 s
  (median 2.17 s); no official splits or label map shipped with the files.
- Layout: left stat grid (1,600 / 32 / 5 / 0 unreadable), right grouped bar
  chart of videos per signer, footnote strip with duration/frame-rate ranges.
- Visuals: bar chart (signer counts); small histogram of frame counts from
  `manifest.csv`; dataset source + license line.
- Not yet available: nothing — this slide can be finalized now.

## Slide 6 — Data Preprocessing

- Headline: "Every video becomes 16 deterministic frames."
- Takeaway: index-based sampling defeats the dataset's unreliable frame rates.
- Essentials: 16 uniform frame indices per video (deterministic,
  `round(linspace(0, T-1, 16))`); shortest video has 42 frames so no padding
  is needed; resize short side to 256, JPEG q95; crop to 224 + ImageNet
  normalization at load time; train-only augmentation (random crop, ±10°
  rotation, ±15% brightness/contrast, identical across a video's 16 frames);
  NO horizontal flip (mirroring can change a sign's meaning).
- Layout: 5-step numbered pipeline with arrows
  (Decode → Sample 16 → Resize 256 → Crop 224 → Normalize), plus a
  three-column strip: Train aug / Val-Test deterministic / Never (flip,
  shuffle, frame-split).
- Visuals: pipeline diagram; before/after frame strip (256px stored frame vs
  224px model input) rendered from real extracted frames.
- Metrics: 25,600 frames written (17,920 / 3,584 / 4,096); 0 failures;
  27/27 validation checks passed; raw folder untouched (1,601 files).
- Not yet available: nothing — finalize now.

## Slide 7 — Dataset Splitting

- Headline: "Stratified 70/14/16 split at the video level."
- Takeaway: whole videos per split, so no frame ever leaks across subsets.
- Essentials: seed 42; grouped by label, filename-sorted, shuffled once;
  exact 70/15/15 is impossible at 50 videos/class, hence 35/7/8 per class
  (train 1,120 / val 224 / test 256); all 32 classes in every split; signer
  metadata preserved in every split file; signer overlap intentional
  (signer-dependent baseline); test set sealed until final evaluation.
- Layout: left donut or stacked bar of the three splits; right mini-table of
  per-class counts + signer composition table (5 signers x 3 splits);
  leakage badge: "0 leaked videos (verified)".
- Visuals: split donut; one-row-per-split table; lock icon on the test slice
  with the caption "untouched during development".
- Metrics: exact counts above, from `splits/*.csv` and the validation report.
- Not yet available: nothing — finalize now.

## Slide 8 — Model Methodology

- Headline: "ResNet18 per frame, averaged over time."
- Takeaway: a pretrained image backbone plus temporal averaging = one
  prediction per video.
- Essentials: ResNet18 pretrained on ImageNet (~11.2M params), head replaced
  with 32 outputs; each of the 16 frames scored independently; frame
  probabilities mean-pooled into one video-level prediction; loss is
  cross-entropy on the averaged log-probabilities; all metrics at video
  level, never frame level.
- Layout: three-block diagram with arrows (16 frames → ResNet18 x16 →
  temporal mean → 32-class probabilities), with the aggregation formula
  captioned beneath ("mean of frame probabilities, then argmax").
- Visuals: architecture block diagram; small tensor-shape annotations
  ((16,3,224,224) → (16,32) → (32)); pretrained-vs-new badge on the head.
- Metrics: architecture facts only (no accuracy claims on this slide).
- Not yet available: nothing structural — finalize now (leave results to
  slides 9–10).

## Slide 9 — Model Training

- Headline: "30-epoch AdamW baseline on an RTX 4060."
- Takeaway: a small, reproducible recipe with early stopping on val macro F1.
- Essentials: AdamW lr 1e-4, batch 8 videos (128 images), max 30 epochs,
  seed 42; ReduceLROnPlateau on val macro F1 (factor 0.5, patience 3);
  early stopping patience 7; checkpoint best + last (resumable), config,
  history, and class map saved per run; CUDA on RTX 4060 Laptop 8 GB
  (batch-8 peak ~3.1 GB allocated, measured).
- Layout: left config card (optimizer/scheduler/stopping as 3 rows), right
  the two training curves; bottom strip: run directory + reproducibility
  note (seed, deterministic sampling, seeded loaders).
- Visuals: `curves_loss.png` and `curves_val.png` from the finished run;
  early-stopping marker on the best epoch.
- Metrics: final train/val loss, best epoch, best val macro F1, epochs run,
  total wall time, peak VRAM — ALL FROM `best_metrics.json` AFTER training.
- Not yet available: everything numeric — training is in progress. Build the
  layout now with the sanity plots as placeholders; swap in real curves and
  numbers only when `run_resnet18_baseline` completes.

## Slide 10 — Model Evaluation

- Headline: "Judged per video, broken down per signer."
- Takeaway: video-level accuracy + macro F1, with signer diagnostics for later.
- Essentials: metrics at video level (accuracy, macro precision/recall/F1);
  confusion matrix over 32 official glosses; per-class table; per-signer
  accuracy breakdown (diagnostic; baseline is signer-dependent by design);
  validation split only — test set still sealed.
- Layout: confusion-matrix heatmap dominant on the left; right column with
  4 metric callouts + top-3 / bottom-3 classes mini-table.
- Visuals: `confusion_matrix.png`; per-class top/bottom table from
  `per_class_metrics.json`; status ribbon "validation only — test sealed".
- Metrics: val accuracy, macro P/R/F1, best/worst classes with scores.
- Not yet available: all numbers — blocked on training. Do not copy paper
  baselines (MViTv2 97.08%) or third-party results here; those belong, if
  anywhere, in a clearly labelled "external context" footnote, never as ours.

## Slide 11 — Application Integration

- Headline: "App shell complete; live inference is next."
- Takeaway: honest status split — UI and data API done, model wiring planned.
- Essentials, DONE: Next.js 16 pages (landing, Studio, references, auth);
  Firebase email auth end-to-end; Express `/api/health`, messages CRUD on
  Firestore, `/me` token check. PLANNED (grey): FastAPI `/predict`
  (file exists but empty), Express→FastAPI call, `predictViaApi` in the
  Studio (currently throws "not implemented"), references sync to the 32
  official glosses, Railway deployment (plan parked).
- Layout: architecture strip reusing slide 4's diagram, each box badged
  green/grey; below, a two-column Done vs Next table with file-level
  evidence (paths, not claims).
- Visuals: badged architecture diagram; small code-free endpoint table
  (method + path + status dot).
- Metrics: none numeric — evidence is file/behavioral (routes respond;
  Studio shows mock badge; FastAPI 0 bytes).
- Not yet available: `/predict` latency/accuracy, end-to-end demo path —
  finalize layout now, flip badges only when code lands.

## Slide 12 — Demo and User Workflow

- Headline: "Record, review, append: a sign-based text input."
- Takeaway: four steps from gesture to message, in two languages.
- Essentials: Record (webcam) or Upload → Analyze → Review word + confidence
  → Append to composer → edit/send; EN/ID toggle throughout; references page
  shows 8 example words + 24 numbered placeholders (honest stub, not data).
- Layout: 4 numbered screenshots in a left-to-right arrow flow, each with a
  one-line caption; language-toggle callout on the first frame.
- Visuals: real Studio screenshots (webcam tab, prediction card, composer);
  landing hero as an optional fifth thumbnail. Every prediction screenshot
  MUST keep the visible mock/example badge — never imply live inference.
- Metrics: none — flow only. Caption the Analyze step: "currently simulated".
- Not yet available: a live-inference demo recording — blocked on slide 11's
  planned wiring. If still mocked at hand-in, add the ribbon "UI demo with
  simulated predictions".

## Slide 13 — Challenges and Learnings

- Headline: "What the data and the platform taught us."
- Takeaway: each obstacle produced a concrete, documented engineering call.
- Essentials (all real, pick 4): variable frame rates → index-based sampling;
  signer 0's missing 20 label combos → class-only stratification + kept
  signer metadata; Windows DataLoader respawn cost (~56 s/epoch) →
  persistent workers (~2 s on the same micro-run); sandbox-blocked torch
  cache → project-local `.cache/`; Kaggle token download failure → manual
  ZIP + verification; mixed 1080p/720p → short-side resize standard.
- Layout: 2x2 cards, each "Problem → Decision → Evidence file", with the
  takeaway banner naming the meta-lesson (measure first, then design).
- Visuals: no charts needed; one mini before/after (56 s vs 2 s) callout.
- Metrics: the 56 s → 2 s loader fix; 24.87–30 fps range; 20 empty combos.
- Not yet available: nothing — finalize now.

## Slide 14 — Future Improvements and Conclusion

- Headline: "A validated baseline, ready for its next three steps."
- Takeaway: close by restating what works and sequencing what comes next.
- Essentials, CONCLUSION (top half): 32-class pipeline exists end to end on
  the data side — measured dataset, reproducible split, validated frames,
  training baseline (cite final val F1 once known). FUTURE (bottom half,
  numbered): 1) serve the model (FastAPI `/predict` + Studio wiring);
  2) signer-independent evaluation and temporal models (LSTM/Transformer
  head); 3) deploy (unpark Railway plan) + sync references to 32 glosses.
- Layout: top conclusion strip (3 green checkmarks), bottom 3 numbered
  roadmap cards with arrows; final line restates the mission (accessible
  BISINDO text input, honest isolated-word scope).
- Visuals: roadmap cards; reuse the slide-4 architecture thumbnail with the
  future boxes highlighted instead of greyed.
- Metrics: final val macro F1/accuracy once training completes; until then
  a "training in progress" ribbon.
- Not yet available: final numbers (slides 9–10) — finalize structure now.

---

## Implementation order

FINALIZE NOW (no dependencies): 5 (dataset), 6 (preprocessing), 7 (split),
8 (methodology), 13 (challenges). All evidence exists in the repo today.

LAYOUT NOW, NUMBERS AFTER TRAINING: 9 (training), 10 (evaluation), and the
top half of 14 (conclusion). Build with `run_sanity` plots as placeholders;
fill from `artifacts/run_resnet18_baseline/` (`best_metrics.json`,
`curves_*.png`, `confusion_matrix.png`, `per_class_metrics.json`).

LAYOUT NOW, BADGES AFTER INTEGRATION: 11 (integration), 12 (demo). Screens
and status tables can be built today; flip grey→green and drop the
"simulated predictions" ribbon only when `/predict` + Studio wiring lands.

Suggested build sequence: 5 → 6 → 7 → 8 → 13 → 11 → 12 → (training ends) →
9 → 10 → 14. This front-loads every slide that needs no new code and leaves
the results-dependent slides for last without blocking the deck.
