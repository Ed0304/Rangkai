# Phase 7.7 — Validation-Set Threshold Analysis

Exploratory analysis only. Frozen epoch-18 checkpoint, the 224-video
validation split, and the exact deployed inference path
(`backend/fastapi/app.py`: 16 deterministic frames, short-side 256,
224 center crop, ImageNet norm, temporal mean of frame probabilities).
Each video was evaluated once; all 49 threshold combinations reuse those
stored unrounded video-level probabilities. No runtime behavior, model,
data, or default threshold was changed.

Artifacts (this directory):

- `validation_predictions.csv` — one row per video: file, ground truth,
  prediction, top-1/runner-up confidences, margin, correct flag, signer.
- `threshold_grid_results.csv` — all 49 combinations with full metrics.
- `accepted_confusion_matrix.csv` — 32×32 confusion matrix over the 209
  predictions accepted at the 0.50/0.20 default (built from the stored
  prediction rows, no new inference).
- `PHASE_7_7_THRESHOLD_ANALYSIS.md` — this report.
- Repro script: `rangkai-ai/threshold_analysis_7_7.py` (run from repo root).

## 1. Baseline (no thresholding)

222/224 correct — accuracy **0.9911**, matching the validation result from
training. The 2 errors:

| True | Pred | Confidence | Margin | Video |
|---|---|---|---|---|
| Apa | Siapa | 0.4046 | 0.1247 | signer3_label12_sample3 |
| Sore | Siang | 0.4839 | 0.0426 | signer3_label30_sample7 |

Both errors sit well below typical correct reads in confidence AND margin —
thresholding has a real signal to work with on this set.

## 2. Default threshold (0.50 / 0.20)

Accepted 209, rejected 15. Accepted accuracy **1.0000** (209/209, zero
accepted errors), coverage 0.9330, correct retention 0.9414 (209/222).
Both baseline errors are correctly rejected; the 13 other rejections are
correct predictions sacrificed (listed in §5).

## 3. Full grid — accepted count (coverage %) at each combination

Accepted accuracy is 1.0000 in every cell except the four marked *,
which admit the single Apa→Siapa error (0.9954–0.9955).

| min_conf \\ min_margin | 0.05 | 0.10 | 0.15 | 0.20 | 0.25 | 0.30 | 0.40 |
|---|---|---|---|---|---|---|---|
| 0.30 | 220 (98.2)* | 219 (97.8)* | 215 (96.0) | 212 (94.6) | 208 (92.9) | 202 (90.2) | 190 (84.8) |
| 0.40 | 219 (97.8)* | 218 (97.3)* | 214 (95.5) | 211 (94.2) | 208 (92.9) | 202 (90.2) | 190 (84.8) |
| 0.50 | 211 (94.2) | 210 (93.8) | 210 (93.8) | 209 (93.3) | 206 (92.0) | 202 (90.2) | 190 (84.8) |
| 0.60 | 186 (83.0) | 186 (83.0) | 186 (83.0) | 186 (83.0) | 186 (83.0) | 186 (83.0) | 181 (80.8) |
| 0.70 | 146 (65.2) | 146 (65.2) | 146 (65.2) | 146 (65.2) | 146 (65.2) | 146 (65.2) | 146 (65.2) |
| 0.80 | 97 (43.3) | 97 (43.3) | 97 (43.3) | 97 (43.3) | 97 (43.3) | 97 (43.3) | 97 (43.3) |
| 0.90 | 53 (23.7) | 53 (23.7) | 53 (23.7) | 53 (23.7) | 53 (23.7) | 53 (23.7) | 53 (23.7) |

(Full per-cell metrics — correct/incorrect accepted/rejected, retention —
are in `threshold_grid_results.csv`. No zero-denominator case occurred:
every cell accepts ≥53 videos and 222 of 224 baseline predictions are
correct, so all ratios are defined.)

## 4. Practical shortlist (ranked by coverage at 100% accepted accuracy)

| min_conf / min_margin | Accepted | Accepted acc | Coverage | Retention |
|---|---|---|---|---|
| 0.30 / 0.15 | 215 | 1.0000 | 0.9598 | 0.9685 |
| 0.40 / 0.15 | 214 | 1.0000 | 0.9554 | 0.9640 |
| 0.50 / 0.05 | 211 | 1.0000 | 0.9420 | 0.9505 |
| 0.50 / 0.20 (default) | 209 | 1.0000 | 0.9330 | 0.9414 |
| 0.60 / 0.05 | 186 | 1.0000 | 0.8304 | 0.8378 |

The default is a sound middle choice, but 0.30/0.15 keeps 6 more correct
reads at the same perfect accepted accuracy on this set. 0.90 (53
accepted, 23.7% coverage) shows why peak accepted accuracy alone is a bad
selector: perfect accuracy over a trickle of predictions has no practical
value. These are candidates for discussion, not a recommendation to change
the runtime default — that decision needs unseen-signer evidence (§7).

## 5. How strictness bites, and which classes suffer

- The **margin** gate does the useful work at low confidence: raising
  min_margin from 0.10 to 0.15 at min_conf 0.30/0.40 ejects the last
  accepted error while costing only 4–5 reads.
- The **confidence** gate above 0.60 destroys coverage (209 → 186 → 146 →
  97 → 53) with zero accuracy gain — accepted accuracy is already 1.0000.
  Many correct val reads live in the 0.3–0.6 band (temporal averaging
  dilutes peaky frame votes), so a high confidence bar mostly rejects
  right answers.
- At min_conf ≥ 0.70 the margin column is dead: confidence alone decides.

No class produces an accepted error at the default (zero incorrect
accepted). Rejected-but-correct at the default (13 videos):

- **Apa ×3** (conf 0.29–0.32) — the weakest class: 3 rejected-correct plus
  the Apa→Siapa error means only 3 of 7 Apa videos are accepted.
- Sore ×1 (plus the Sore→Siang error → 5/7 accepted).
- One each: Berangkat, Datang, Siang, Pagi, Siapa, Di mana, Dengar, Malam,
  Lagi; the other 21 classes lose nothing.

Confusable pairs observed: Apa/Siapa (question words) and Sore/Siang
(times of day). The accepted-prediction confusion matrix at the default
(`accepted_confusion_matrix.csv`) is purely diagonal — all 209 accepted
predictions correct, zero off-diagonal entries — so per-class accepted
counts fully describe it: 21 classes 7/7; Berangkat, Datang, Siang, Pagi,
Siapa, Di mana, Dengar, Malam, Lagi 6/7; Sore 5/7; Apa 3/7.

## 6. Interpretation and limitations

- Exploratory threshold analysis, not an independent test: the same
  validation set drove model selection (best epoch 18) and is now reused
  for threshold analysis, so accepted-accuracy figures are optimistic.
- Results do not establish probability calibration or generalization to
  unseen signers — the failure mode that motivated diagnostics.
- The sealed 256-video test set was never opened in this phase.
- No runtime rejection behavior was enabled; the 0.50/0.20 default stands.
- Thresholding does not fix unseen-signer generalization; at best it
  converts silent wrong answers into flagged reviews.

## 7. Files inspected / created

Inspected: `rangkai-ai/artifacts/run_resnet18_baseline/{best.pt,
best_metrics.json,config.json,labels.json,per_class_metrics.json}`,
`test_eval/` formats (mirrored, never re-run), `dataset/splits/val.csv`,
`backend/fastapi/app.py` (reused inference path), Phase 7.6 diagnostics
and the 0.50/0.20 default. Created: `threshold_analysis_7_7.py`,
`threshold_analysis_7_7/{validation_predictions.csv,
threshold_grid_results.csv,accepted_confusion_matrix.csv,
PHASE_7_7_THRESHOLD_ANALYSIS.md}`. Modified: nothing. Test-set integrity: confirmed untouched (no test file was read;
only `splits/val.csv` and the checkpoint were used). Checkpoint and
runtime behavior: unchanged.
