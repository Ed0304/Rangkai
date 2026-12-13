# WL-BISINDO Dataset Attribution

Canonical attribution record for the third-party dataset used by Rangkai.
Our source code is a separate work; this file covers dataset obligations only.

## Source

- Dataset: WL-BISINDO (Word-Level BISINDO, Banten regional variant)
- Download: https://www.kaggle.com/datasets/glennleonali/wl-bisindo
- Creators: Grace Oktaviani Kindy, Glenn Leonali, Henry Lucky
- Contributors (signers): Marvel, Tazkia, Kevita
- Paper: Kindy et al., "Word-Level BISINDO: A Novel Video Indonesian Sign
  Language Dataset and Baseline Methods", Procedia Computer Science 269,
  pp. 249–258 (2025). doi:10.1016/j.procs.2025.08.277
- Official code: https://github.com/AceKinnn/WL-BISINDO

## License

CC BY-NC 4.0 (Attribution-NonCommercial 4.0 International).
Non-commercial use only, with attribution. Full text:
https://creativecommons.org/licenses/by-nc/4.0/

What this means for Rangkai:

- Training, evaluation, and academic/bootcamp demonstration: permitted.
- Commercial deployment or sale: NOT permitted without a separate agreement
  with the dataset authors.
- Redistribution of the MP4s, the ZIP, or extracted frames: do not redistribute
  outside this project without author permission.
- Public demo/API serving model predictions: review with the authors; the
  NonCommercial clause travels with the data and arguably with weights
  derived from it (see MODEL_LICENSE_REVIEW.md).

## Local holdings (never committed, never uploaded)

| Holding | Location | Size | Git status |
|---|---|---|---|
| Original ZIP | `rangkai-ai/dataset/raw/archive.zip` | ~2.1 GB | Excluded (`dataset/raw/`) |
| Original MP4s (1,600) | `rangkai-ai/dataset/raw/wl-bisindo/` | ~2.0 GB | Excluded (`dataset/raw/`) |
| Extracted frames (25,600) | `rangkai-ai/dataset/processed/frames/` | ~1 GB | Excluded (`dataset/processed/`) |
| Frame manifest | `rangkai-ai/dataset/processed/frame_manifest.csv` | small | Excluded (`dataset/processed/`) |

Derived metadata that stays in Git (filenames, labels, splits, metrics) is
our own documentation of the dataset, not a redistribution of its media.

## Attribution gaps fixed by this file

- `dataset/DATASET_INSPECTION.md` cites the source URL but carries no license
  line; treat this file as the canonical license record.
- `dataset/labels.json` carries no provenance field; do not publish it
  standalone without this attribution.
- Slides or docs showing dataset sample frames must carry the caption in
  ASSET_REGISTER.md ("Slides" section).

## Verification checklist (run before any public push)

- [ ] `git ls-files | grep -E 'raw/|processed/|\.mp4$|\.zip$'` returns nothing.
- [ ] `git ls-files | grep -E '\.pt$|\.pth$|service-account|\.env$|kaggle.json'` returns nothing.
- [ ] No Hugging Face dataset/model repo contains project media (no upload
      config exists in this repo as of this audit).
