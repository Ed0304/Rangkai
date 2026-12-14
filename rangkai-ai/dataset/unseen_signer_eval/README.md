# Unseen-signer evaluation recordings (Phase 7.8)

Consented recordings from signers who appear in NO training, validation, or
test split. This directory holds evaluation inputs only — never train or
tune on these videos.

## Layout

```
unseen_signer_eval/
  README.md                  this file
  manifest_template.csv      header-only template (copy to manifest.csv)
  manifest.csv               the evaluation manifest (you create this)
  new_signer_01/             one folder per signer (unique IDs, no real names)
    label00_Air/
      take01.mp4
      take02.mp4
    label17_Bagaimana/
      take01.mp4
  new_signer_02/
    ...
```

Rules:

- Signer folders use anonymous IDs (`new_signer_01`, ...). Never use real
  names in paths, filenames, or the manifest.
- Class folders are named `label<NN>_<Gloss>` using the official 32-class
  mapping in `artifacts/run_resnet18_baseline/labels.json`.
- Any number of takes per class; record every take in the manifest.
- MP4/WebM/MOV all decode; keep originals untouched.
- Recording-condition notes (room, lighting, framing, device) go in the
  manifest's `conditions` column, not in filenames.
- Regional BISINDO variant goes in `variant` when the signer reports one,
  else leave blank. Never guess.

## Manifest

Copy `manifest_template.csv` to `manifest.csv` and add one row per video:

| Column | Required | Meaning |
|---|---|---|
| `video_file` | yes | Path relative to this folder, e.g. `new_signer_01/label00_Air/take01.mp4` |
| `label` | yes | Intended gesture, integer 0–31 per `labels.json` |
| `signer_id` | yes | Anonymous signer ID, must match the folder name |
| `variant` | no | Regional BISINDO variant if reported, else blank |
| `conditions` | no | Free-text recording conditions |

The evaluator resolves `video_file` against the manifest's own folder and
probes format/resolution/FPS itself — do not add media-metadata columns.

## Privacy

Video files here are identifiable biometric data. They are git-ignored
(see `rangkai-ai/.gitignore`), must never be committed, published, or sent
to external services, and may be used only for the evaluation described in
`PHASE_7_8_UNSEEN_SIGNER_PROTOCOL.md` under the signer's consent.
