"""Frame extraction for the WL-BISINDO baseline.

Reads the approved video-level splits, samples 16 deterministic uniform frame
indices per video, resizes the shorter side to 256px, and writes one JPEG per
frame plus a frame manifest that maps every frame back to its source video.

Cropping (random for train, center for val/test), normalization, and
augmentation happen at load time in `dataset.py`, not here, so stored frames
stay augmentation-free and reproducible.

Outputs (all under rangkai-ai/dataset/processed/, git-ignored):
  frames/<split>/<video_stem>_f<ii>.jpg   extracted frames (ii = 0..15)
  frame_manifest.csv                      frame -> video mapping + metadata
  failures.csv                            videos that failed extraction (if any)

Usage:
  python -m src.preprocessing            # from rangkai-ai/
  python src/preprocessing.py            # from rangkai-ai/
"""

import csv
import sys
from pathlib import Path

import cv2

HERE = Path(__file__).resolve().parent
DATASET_DIR = HERE.parent / "dataset"
SPLITS = ("train", "val", "test")

NUM_FRAMES = 16
RESIZE_SHORT_SIDE = 256
JPEG_QUALITY = 95


def sample_frame_indices(n_frames: int, num_frames: int = NUM_FRAMES) -> list[int]:
    """Deterministic uniform indices over [0, n_frames). Index-based (not
    time-based) because container fps metadata is unreliable in this dataset."""
    if n_frames <= 0:
        raise ValueError(f"Need >= 1 frame, got {n_frames}.")
    if n_frames >= num_frames:
        return [round(i * (n_frames - 1) / (num_frames - 1)) for i in range(num_frames)]
    # Fallback for short videos (unused here: shortest video has 42 frames).
    return list(range(n_frames)) + [n_frames - 1] * (num_frames - n_frames)


def resize_short_side(frame, short_side: int = RESIZE_SHORT_SIDE):
    h, w = frame.shape[:2]
    scale = short_side / min(h, w)
    return cv2.resize(frame, (round(w * scale), round(h * scale)),
                      interpolation=cv2.INTER_AREA)


def extract_video_frames(video_path: Path) -> list:
    """Read all frames sequentially (robust for VFR phone recordings where
    seeking by index can be unreliable) and return the sampled, resized ones."""
    cap = cv2.VideoCapture(str(video_path))
    if not cap.isOpened():
        raise IOError(f"Cannot open video: {video_path}")
    frames = []
    try:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            frames.append(frame)
    finally:
        cap.release()
    if not frames:
        raise IOError(f"No decodable frames: {video_path}")
    keep = sample_frame_indices(len(frames))
    return [resize_short_side(frames[i]) for i in keep]


def main() -> int:
    processed_dir = DATASET_DIR / "processed"
    frames_root = processed_dir / "frames"
    manifest_rows: list[list] = []
    failures: list[list] = []
    total = 0

    for split in SPLITS:
        split_csv = DATASET_DIR / "splits" / f"{split}.csv"
        if not split_csv.exists():
            print(f"Missing split file: {split_csv}", file=sys.stderr)
            return 1
        out_dir = frames_root / split
        out_dir.mkdir(parents=True, exist_ok=True)
        with open(split_csv, newline="") as fh:
            videos = list(csv.DictReader(fh))
        for v in videos:
            total += 1
            video_path = DATASET_DIR / v["file"]
            stem = Path(v["file"]).stem
            try:
                sampled = extract_video_frames(video_path)
            except Exception as exc:  # noqa: BLE001 - collected, not hidden
                failures.append([v["file"], v["label"], v["signer"], split, str(exc)])
                continue
            for t, frame in enumerate(sampled):
                name = f"{stem}_f{t:02d}.jpg"
                rel = f"processed/frames/{split}/{name}"
                ok = cv2.imwrite(str(frames_root / split / name), frame,
                                 [cv2.IMWRITE_JPEG_QUALITY, JPEG_QUALITY])
                if not ok:
                    failures.append([v["file"], v["label"], v["signer"], split,
                                     f"imwrite failed for {name}"])
                    break
                manifest_rows.append([rel, v["file"], v["label"], v["gloss"],
                                      v["signer"], v["sample_id"], split, t])
        print(f"{split}: {len(videos)} videos processed.")

    with open(processed_dir / "frame_manifest.csv", "w", newline="") as fh:
        wtr = csv.writer(fh)
        wtr.writerow(["frame_file", "video_file", "label", "gloss", "signer",
                      "sample_id", "split", "t_index"])
        wtr.writerows(manifest_rows)

    with open(processed_dir / "failures.csv", "w", newline="") as fh:
        wtr = csv.writer(fh)
        wtr.writerow(["video_file", "label", "signer", "split", "reason"])
        wtr.writerows(failures)

    print(f"videos={total} frames_written={len(manifest_rows)} "
          f"failures={len(failures)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
