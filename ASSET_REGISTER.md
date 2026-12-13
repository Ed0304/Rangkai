# Rangkai Asset Register

Every shippable non-code asset by provenance. Provenance classes:
[D] dataset-derived (CC BY-NC 4.0 obligations) · [O] our original work ·
[T] third-party template/dependency file.

## Model + training outputs ([O] models, [D]-restricted weights)

| Asset | Location | Provenance | Ship? |
|---|---|---|---|
| ResNet18 best checkpoint (44.8 MB) | `rangkai-ai/artifacts/run_resnet18_baseline/best.pt` | [O] trained here, [D]-restricted | NO without author review |
| ResNet18 resume checkpoint (134 MB) | `.../run_resnet18_baseline/last.pt` | [O], [D]-restricted | NO |
| Sanity checkpoints (44.8 + 134 MB) | `rangkai-ai/artifacts/run_sanity/*.pt` | [O], disposable | NO (delete before release) |
| Torchvision ResNet18 base weights (46.8 MB) | `rangkai-ai/.cache/torch/...` | [T] torchvision/ImageNet | NO (cache; redownloads) |
| Metrics JSONs, histories, labels | `rangkai-ai/artifacts/.../*.json` | [O] | Yes (no media inside) |
| Training curves (4 PNGs) | `.../curves_loss.png`, `curves_val.png` (x2 runs) | [O] plots of our numbers | Yes |
| Confusion matrices (3 PNGs) | `.../confusion_matrix.png` (train, sanity, test_eval) | [O] plots of our numbers | Yes (baseline + test only; drop sanity) |

All `*.pt` files are Git-excluded via `rangkai-ai/.gitignore`. No model card
exists yet; see MODEL_LICENSE_REVIEW.md.

## Dataset media ([D] — never ship)

| Asset | Location | Notes |
|---|---|---|
| 1,600 original MP4s + ZIP | `rangkai-ai/dataset/raw/` | Git-excluded; see DATASET_ATTRIBUTION.md |
| 25,600 extracted JPEG frames | `rangkai-ai/dataset/processed/frames/<split>/` | Git-excluded derivatives |

No dataset frame is committed anywhere in Git, and no presentation image in
this repo contains dataset pixels (verified: the only PNGs are matplotlib
plots). If a future slide embeds sample frames, record each frame here with
source filename + label, e.g.
`processed/frames/test/signer0_label0_sample10_f03.jpg (label 0 "Air")`.

Required caption for any slide showing dataset samples:

> Sign frames: WL-BISINDO dataset (Kindy et al., 2025), CC BY-NC 4.0,
> kaggle.com/datasets/glennleonali/wl-bisindo. Used for non-commercial
> research demonstration.

## Application + template images ([T]/[O])

| Asset | Location | Provenance | Ship? |
|---|---|---|---|
| 5 default Next.js/Vercel SVGs | `frontend/my-app/public/*.svg` | [T] create-next-app template | Yes (template license) |
| Default favicon | `frontend/my-app/src/app/favicon.ico` | [T] template | Yes (replace ideally) |

No AI-generated illustrations exist in this repo. No app screenshot is
committed; screenshots taken for slides are [O] (our UI, mock-data badges
must stay visible per PRESENTATION_GUIDE.md).

## Secrets (never ship, never commit)

| File | Git status |
|---|---|
| `backend/expressjs/.env` | Excluded (nested .gitignore) |
| `backend/expressjs/service-account.json` | Excluded (nested .gitignore) |
| `frontend/my-app/.env` | Excluded (nested .gitignore) |

No `kaggle.json` exists in the repo (dataset was fetched by manual browser
download). `.env.example` files are safe and SHOULD ship.

## Hygiene flags (not assets, but release blockers if committed)

- Root `.gitignore` now exists (covers `.venv/`, `torchinductor_*/`,
  `__pycache__/`, secrets/weights backstops, scratch dirs). Verify with the
  `git ls-files` checklist in DATASET_ATTRIBUTION.md before release.
- `torchinductor_arche/` exists at repo root AND `backend/fastapi/` (torch
  compile caches, regenerable) — exclude, do not commit.
- `backend/fastapi/__pycache__/` — exclude, do not commit.
- Root `test_predict.py` is a disposable probe — delete after Phase 5
  testing. Root `validate_preprocessing.py` is durable — keep.
- Git could not be inspected from this environment (ownership check); before
  release, the owner must run the `git ls-files` checklist in
  DATASET_ATTRIBUTION.md to prove ignored files were never tracked.
