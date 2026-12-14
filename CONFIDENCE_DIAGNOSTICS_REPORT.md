# Confidence & Margin Diagnostics — Phase 7.6 Report

Diagnostic-only confidence/top-2-margin metrics across FastAPI → Express →
Next.js. Calculated and exposed; nothing rejects, nothing changes prediction
behavior. No model, checkpoint, dataset, split, preprocessing, or evaluation
artifact was modified.

## 1. Files inspected and modified

Inspected (read-only): `backend/fastapi/app.py`,
`backend/expressjs/src/services/predict.ts`,
`backend/expressjs/src/routes.ts` (handler wiring only, no change needed),
`frontend/my-app/src/lib/predictions.ts`,
`frontend/my-app/src/components/studio/prediction-card.tsx`,
`frontend/my-app/src/components/studio/studio-view.tsx`,
`frontend/my-app/src/lib/studio-strings.ts`,
`frontend/my-app/src/mocks/prediction.ts`, and the three existing test files.

Modified:

| File | Change |
|---|---|
| `backend/fastapi/app.py` | `torch.topk` top-2 + margin + `would_accept` in `infer_video()`; `RANGKAI_MIN_CONFIDENCE` / `RANGKAI_MIN_MARGIN` env config with startup validation; `decide_would_accept` helper |
| `backend/fastapi/test_inference.py` | Sections 2b (11 checks) + 2c (4 checks) |
| `backend/expressjs/src/services/predict.ts` | `PredictionDiagnostics` interface; strict validation + camelCase forwarding in `mapPredictResponse`; `isUnit`/`isLabel` guards |
| `backend/expressjs/src/services/predict.test.ts` | Full diagnostic fixture; no-recalculation test; 11 new rejection cases |
| `frontend/my-app/src/lib/predictions.ts` | `PredictionDiagnostics` type; strict `isApiDiagnostics` guard; `predictViaApi` maps `diagnostics` through |
| `frontend/my-app/src/lib/predictions.test.ts` | Diagnostics mapping + 4 rejection cases |
| `frontend/my-app/src/lib/studio-strings.ts` | 6 new `prediction.*` strings in `en` + `id` |
| `frontend/my-app/src/components/studio/prediction-card.tsx` | Subtle diagnostics block (runner-up, margin, threshold verdict, experimental note) |

## 2. Existing API contract (unchanged fields)

FastAPI `POST /predict` still returns `label`, `gloss`, `gloss_en`,
`confidence`, `frames_decoded`, `frames_used`, `checkpoint_epoch` with
identical meanings; Express `POST /api/predict` still returns `label`,
`gloss`, `glossEn`, `confidence`. HTTP statuses, timeouts (120 s), upload
validation, and error shapes are untouched.

## 3. New diagnostic response contract

FastAPI adds (snake_case): `runner_up_label`, `runner_up_gloss`,
`runner_up_gloss_en`, `runner_up_confidence`, `margin`
(top-1 − top-2 of the aggregated video-level probabilities),
`would_accept`, `thresholds` (`min_confidence`, `min_margin`),
`diagnostic_mode: true`.

Express forwards them under a validated `diagnostics` object (camelCase):
`runnerUpLabel`, `runnerUpGloss`, `runnerUpGlossEn`, `runnerUpConfidence`,
`margin`, `wouldAccept`, `thresholds` (`minConfidence`, `minMargin`),
`diagnosticMode`. Numerics must be finite and in [0, 1]; verdict/mode must
be booleans; anything else is a 502. Express never recalculates the verdict
(covered by a dedicated test). Example (`Air`, val split):

```json
{
  "label": 0, "gloss": "Air", "glossEn": "Water", "confidence": 0.635,
  "diagnostics": {
    "runnerUpLabel": 2, "runnerUpGloss": "Cari",
    "runnerUpGlossEn": "Search", "runnerUpConfidence": 0.0555,
    "margin": 0.5795, "wouldAccept": true,
    "thresholds": { "minConfidence": 0.5, "minMargin": 0.2 },
    "diagnosticMode": true
  }
}
```

Next.js `predictViaApi()` strictly validates this shape and attaches it as
`Prediction.diagnostics` (optional, so mock predictions still typecheck).
The prediction card renders a small neutral block — runner-up gloss + %,
margin %, "Would pass current thresholds" / "Would be flagged for review",
and an explicit experimental disclaimer. Top-1 display, edit field, Append,
append-once protection, and save/history flows are unchanged.

## 4. Threshold configuration and defaults

- `RANGKAI_MIN_CONFIDENCE`, default `0.50`; `RANGKAI_MIN_MARGIN`, default `0.20`.
- Parsed once at service startup; non-numeric, NaN, infinite, or
  out-of-[0, 1] values raise a clear `RuntimeError` instead of silently
  falling back.
- Rule: `would_accept = confidence >= min_confidence AND margin >= min_margin`
  (`>=`, boundary equality accepts), computed from unrounded video-level
  probabilities.

## 5. Test results (actual counts)

| Suite | Result |
|---|---|
| FastAPI `test_inference.py` | 40/40 checks pass (25 prior + 15 new: top-2 extraction, margin math, accept/reject/boundary, `>=` semantics, 6 invalid configs, defaults, unchanged fields) |
| Express vitest | 66/66 pass (54 prior + 12 new), 4 files |
| Frontend vitest | 32/32 pass (28 prior + 4 new), 4 files |
| `tsc --noEmit` Express | clean |
| `tsc --noEmit` Next.js | clean |
| ESLint (4 changed frontend files) | clean, no errors |

Representative live outputs (frozen epoch-18, CUDA): Air 0.635 /
margin 0.5795 / accept; Tuli 0.8939 / margin 0.8504 / accept; Belajar 0.8216
/ margin 0.7759 / accept. Inference latency mean 0.99 s. A strict-threshold
re-run of the same clip returns identical `label`/`confidence` with
`would_accept: false`, proving the verdict never alters the prediction.

## 6. Regression results

All pre-existing checks still pass: upload-gate statuses (400/413/422),
WebM parity (same label as MP4), tensor equivalence with the training
pipeline, single model load, error-message safety (no internal leaks),
auth/timeout/error mapping in Express, and the frontend loading/error,
edit/append-once, save/history, and camera suites. One deliberate
tightening: Express now rejects non-finite `confidence` via `Number.isFinite`
(previously only range-checked); JSON cannot carry NaN/Infinity over the
wire, so live behavior is identical.

## 7. Limitations / unverified behavior

- No live server (uvicorn/Express/Next.js) or browser E2E ran here: this
  sandbox forbids socket creation, so the studio card was verified by
  typecheck + lint + client unit tests only, not visually.
- No component-render test for the new card block: the repo has no React
  testing library and the phase forbids unnecessary dependencies.
- Threshold defaults (0.50/0.20) remain experimental pending evidence
  gathered through this mode.

## 8. Confirmations

- **Diagnostic-only mode**: `would_accept` / `wouldAccept` is informational
  at every layer. FastAPI returns the same top-1 prediction regardless of
  its value, Express forwards it without recalculation, and Studio keeps
  showing the prediction with Append always available. No rejection UX was
  implemented.
- **No model/data changes**: epoch-18 checkpoint, ResNet18 architecture,
  dataset, splits, preprocessing, frame sampling, probability aggregation,
  sealed test set, and all evaluation artifacts are byte-identical to before
  this phase. `git status` could not run (sandbox UID ownership check), so
  this is asserted from the edit list in §1, which touches only service,
  client, string, component, and test sources.
