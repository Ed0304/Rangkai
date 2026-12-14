# Phase 7.8 — Unseen-Signer Evaluation Protocol

Infrastructure and protocol for measuring how the frozen Rangkai ResNet18
model (epoch-18 checkpoint) generalizes to previously unseen signers.
**No new recordings exist yet: empirical unseen-signer evaluation remains
pending.** This phase delivers the workflow so evaluation can run the day
recordings arrive. No retraining, no runtime changes, no test-set access.

## 1. Files inspected

- `rangkai-ai/artifacts/run_resnet18_baseline/best.pt` (frozen epoch-18),
  `labels.json` (official 32-class mapping), `test_eval/` artifact layout.
- `backend/fastapi/app.py` — the exact deployed pipeline the evaluator
  reuses (`_decode_all_frames`, `_preprocess`, `predict_video_proba`,
  `decide_would_accept`).
- `rangkai-ai/threshold_analysis_7_7.py` — inference-once pattern and the
  two candidate thresholds adopted here: 0.30/0.15 and 0.50/0.20.
- `rangkai-ai/.gitignore` — extended (see §4).

## 2. Files created / modified

Created:

| File | Purpose |
|---|---|
| `rangkai-ai/dataset/unseen_signer_eval/README.md` | Recording organization, manifest spec, privacy rules |
| `rangkai-ai/dataset/unseen_signer_eval/manifest_template.csv` | Header-only manifest template |
| `rangkai-ai/evaluate_unseen_signers.py` | Standalone evaluator (frozen ckpt, both candidates) |
| `PHASE_7_8_UNSEEN_SIGNER_PROTOCOL.md` | This protocol |

Modified: `rangkai-ai/.gitignore` — ignores video files under
`dataset/unseen_signer_eval/` (`mp4/webm/mov/avi`) while keeping the
README, template, and manifest committable.

## 3. How recordings should be organized

Under `rangkai-ai/dataset/unseen_signer_eval/`, one anonymous folder per
signer, one `label<NN>_<Gloss>` folder per class (official mapping),
original videos untouched. Full rules, the manifest column spec
(`video_file,label,signer_id,variant,conditions`), and privacy handling
are in the folder's `README.md`. Signers must appear in no train/val/test
split; never use real names; never commit videos.

## 4. Running the evaluation

1. Collect consented recordings into the layout above.
2. Copy `manifest_template.csv` to `manifest.csv`, one row per video.
3. From the repo root:

```text
.venv/Scripts/python.exe rangkai-ai/evaluate_unseen_signers.py --manifest rangkai-ai/dataset/unseen_signer_eval/manifest.csv
```

Optional `--out-dir` overrides the default
`rangkai-ai/artifacts/run_resnet18_baseline/unseen_signer_eval/`.

Outputs: `predictions.csv` (per-video: intended/predicted gloss,
confidences, margin, correctness, per-candidate acceptance, probed
resolution/FPS), `per_class_metrics.csv`, `per_signer_metrics.csv`
(accuracy plus per-candidate accepted counts/accuracy — weak classes stay
visible, never averaged away), `metrics.json` (overall top-1 accuracy and
acceptance stats per candidate), and a stdout summary.

Behavior notes: the script asserts the epoch-18 checkpoint, scores each
video once, fails fast (exit 2) on missing videos/bad labels/empty
manifests, and writes nothing until validation passes. Acceptance verdicts
are analysis-only; application defaults are untouched.

## 5. Verification performed

- End-to-end smoke test on a temporary 2-video manifest (existing clips,
  fake signer IDs, scratch output, deleted afterward): exit 0, outputs and
  per-signer breakdown correct, and the produced confidences (Air
  0.6350/margin 0.5795, Tuli 0.8939) exactly match the FastAPI suite's
  known values — confirming the evaluator reuses the deployed pipeline.
- Failure modes: missing manifest, missing video, label outside 0–31,
  and empty manifest all exit 2 with explicit messages.
- One script bug found and fixed during smoke testing (`fieldnames` read
  from the file handle instead of the CSV reader).
- The smoke test used existing dataset clips purely as a mechanics check;
  it is not an unseen-signer result and no such claim is made.

## 6. Integrity confirmations and limitations

- Checkpoint, splits, preprocessing, sealed test set, FastAPI, Express,
  and frontend: all unchanged. The test set was never opened.
- New recordings must never be used for tuning during this evaluation,
  and personal webcam experiments stay separate from official results.
- Missing prerequisite: consented recordings from unseen signers. Until
  they exist, generalization beyond the five WL-BISINDO signers is
  unmeasured, and the Phase 7.7 threshold candidates rest on
  same-distribution validation evidence only.
