# Model License Review — ResNet18 BISINDO Baseline

Interim review record. This is NOT a model card and NOT legal advice; it
exists to block accidental publication of weights until a human decision.

## Verdict: DO NOT PUBLISH WEIGHTS

`best.pt` / `last.pt` must stay local-only until all three boxes below are
checked by a human owner after reading the cited terms.

- [ ] WL-BISINDO authors permit this use/distribution of derived weights
      (dataset is CC BY-NC 4.0; NC plausibly encumbers commercial serving
      and may complicate any public weights release).
- [ ] Torchvision/ImageNet pretraining terms reviewed for redistribution
      (base: `ResNet18_Weights.IMAGENET1K_V1`, BSD-3 torchvision; ImageNet
      itself is research-only — fine for this bootcamp, flagged for product).
- [ ] A full model card is written (architecture, data, splits, metrics,
      limits, intended non-commercial use) and attached wherever weights go.

## Model facts (for the future card)

- Architecture: ResNet18, ImageNet-pretrained, 32-class head (~11.2M params).
- Training data: WL-BISINDO, 1,600 videos, 32 isolated signs, 5 signers,
  CC BY-NC 4.0 — https://www.kaggle.com/datasets/glennleonali/wl-bisindo
- Split: video-level stratified, seed 42 — train 1,120 / val 224 / test 256.
- Input: 16 uniform frames, 224x224, ImageNet norm; temporal mean of frame
  probabilities; video-level decision.
- Validation: acc 0.9911, macro F1 0.9913 (best epoch 18, stopped epoch 25).
- Test (sealed, one run): acc 0.9922, macro F1 0.9922 (254/256).
- Limits: signer-dependent baseline (signer overlap in splits); isolated
  vocabulary only, no continuous signing; Banten variant only.
- Intended use: non-commercial research/bootcamp demonstration.

## What MAY be published now

- Source code (once the team chooses a code license — none exists yet; see
  below), training scripts, configs, metrics JSONs, plots, documentation.
- Numbers and confusion matrices (our measurements, no dataset media).

## What MUST stay private

- `rangkai-ai/artifacts/**/best.pt`, `last.pt` (all runs).
- `rangkai-ai/dataset/raw/`, `rangkai-ai/dataset/processed/` (all media).
- `backend/expressjs/service-account.json`, all `.env` files.

## Repository license gaps

- No LICENSE file exists at root or in any package: our own code currently
  has NO stated license (defaults to all-rights-reserved). Choosing one
  (e.g. MIT for code) is a team decision this audit cannot make — but note
  the code license can never override the dataset's CC BY-NC 4.0 on the
  data or the review flag on the weights.
- No Hugging Face upload code, config, or CI exists in this repo (searched
  2026-12-13): there is currently no automated path that could publish
  weights or media. Keep it that way until the verdict boxes are checked.
- No MODEL_CARD.md exists. Draft one from "Model facts" above before any
  weights release, and record the chosen code license + dataset license in it.
