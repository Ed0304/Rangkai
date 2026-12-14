"""Phase 7.11 — MediaPipe Hand Landmarker extraction (exploratory, isolated).

Reads experiments sample.csv, runs Hand Landmarker in VIDEO mode with up to
two hands, and writes per-frame detection records plus per-landmark rows.

Missing detections produce NO landmark rows (never zero-filled); the frame
record keeps num_hands=0 so absence stays distinguishable from a detection.

Usage (from repo root, with .venv-mediapipe active):
    python rangkai-ai/experiments/phase_7_11_mediapipe/extract_landmarks.py
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import time
from pathlib import Path

import cv2

EXP_DIR = Path(__file__).resolve().parent
REPO_ROOT = EXP_DIR.parents[2]

LANDMARK_NAMES = [
    "wrist", "thumb_cmc", "thumb_mcp", "thumb_ip", "thumb_tip",
    "index_mcp", "index_pip", "index_dip", "index_tip",
    "middle_mcp", "middle_pip", "middle_dip", "middle_tip",
    "ring_mcp", "ring_pip", "ring_dip", "ring_tip",
    "pinky_mcp", "pinky_pip", "pinky_dip", "pinky_tip",
]


def sha256_of(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def open_landmarker(model_path: Path):
    import mediapipe as mp
    from mediapipe.tasks.python import vision

    base = mp.tasks.BaseOptions(model_asset_path=str(model_path))
    options = vision.HandLandmarkerOptions(
        base_options=base,
        running_mode=vision.RunningMode.VIDEO,
        num_hands=2,
        min_hand_detection_confidence=0.5,
        min_hand_presence_confidence=0.5,
        min_tracking_confidence=0.5,
    )
    return vision.HandLandmarker.create_from_options(options), mp


def process_video(cap_path: Path, landmarker, mp, frame_writer, lm_writer,
                  video_id: str) -> dict:
    cap = cv2.VideoCapture(str(cap_path))
    if not cap.isOpened():
        raise RuntimeError(f"cannot open {cap_path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    n_frames = n_ge1 = n_ge2 = n_err = 0
    hand_counts: list[int] = []
    t_video = time.perf_counter()
    infer_ms_total = 0.0
    frame_index = 0
    prev_ts = -1
    while True:
        ok, frame_bgr = cap.read()
        if not ok:
            break
        ts_ms = int(round(frame_index / fps * 1000.0))
        ts_ms = max(ts_ms, prev_ts + 1)  # VIDEO mode needs increasing stamps
        prev_ts = ts_ms
        frame_rgb = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
        t0 = time.perf_counter()
        try:
            result = landmarker.detect_for_video(mp_image, ts_ms)
        except Exception as exc:  # keep going; record the failure
            n_err += 1
            frame_writer.writerow([video_id, frame_index, ts_ms, -1,
                                   "", "", "", "", 0.0, f"ERROR: {exc}"[:200]])
            frame_index += 1
            continue
        infer_ms = (time.perf_counter() - t0) * 1000.0
        infer_ms_total += infer_ms
        hands = result.hand_landmarks or []
        worlds = result.hand_world_landmarks or []
        handed = result.handedness or []
        n_hands = len(hands)
        n_frames += 1
        hand_counts.append(n_hands)
        if n_hands >= 1:
            n_ge1 += 1
        if n_hands >= 2:
            n_ge2 += 1
        hinfo = []
        for h in range(2):
            if h < len(handed) and handed[h]:
                cat = handed[h][0]
                hinfo += [cat.category_name, f"{cat.score:.4f}"]
            else:
                hinfo += ["", ""]
        frame_writer.writerow([video_id, frame_index, ts_ms, n_hands,
                               hinfo[0], hinfo[1], hinfo[2], hinfo[3],
                               f"{infer_ms:.2f}", ""])
        for h, lm_list in enumerate(hands):
            w_list = worlds[h] if h < len(worlds) else None
            hn, hs = hinfo[2 * h], hinfo[2 * h + 1]
            for i, lm in enumerate(lm_list):
                w = w_list[i] if w_list is not None else None
                lm_writer.writerow([
                    video_id, frame_index, h, hn, hs, i, LANDMARK_NAMES[i],
                    f"{lm.x:.6f}", f"{lm.y:.6f}", f"{lm.z:.6f}",
                    f"{w.x:.6f}" if w else "", f"{w.y:.6f}" if w else "",
                    f"{w.z:.6f}" if w else "",
                ])
        frame_index += 1
    cap.release()
    wall_s = time.perf_counter() - t_video
    return {
        "video_id": video_id,
        "total_frames": n_frames,
        "frames_ge1": n_ge1,
        "frames_ge2": n_ge2,
        "errors": n_err,
        "wall_s": round(wall_s, 2),
        "mean_infer_ms": round(infer_ms_total / max(n_frames, 1), 2),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--sample-csv", default=str(EXP_DIR / "sample.csv"))
    ap.add_argument("--dataset-root", default=str(REPO_ROOT / "rangkai-ai" / "dataset"))
    ap.add_argument("--model", default=str(EXP_DIR / "artifacts" / "hand_landmarker.task"))
    ap.add_argument("--artifacts", default=str(EXP_DIR / "artifacts"))
    args = ap.parse_args()

    artifacts = Path(args.artifacts)
    artifacts.mkdir(parents=True, exist_ok=True)
    model_path = Path(args.model)
    if not model_path.exists():
        raise SystemExit(f"model bundle missing: {model_path}")

    import csv as _csv
    with open(args.sample_csv, newline="", encoding="utf-8") as f:
        sample = list(_csv.DictReader(f))
    dataset_root = Path(args.dataset_root)

    import mediapipe as mp  # noqa: F401  (version print + Image class)
    from mediapipe.tasks.python import vision  # noqa: F401
    print(f"mediapipe version: {mp.__version__}")
    print(f"model: {model_path.name}  sha256={sha256_of(model_path)[:16]}…")

    frames_path = artifacts / "frames.csv"
    lm_path = artifacts / "landmarks_full.csv"
    with (open(frames_path, "w", newline="", encoding="utf-8") as ff,
          open(lm_path, "w", newline="", encoding="utf-8") as lf):
        fw = csv.writer(ff)
        fw.writerow(["video_id", "frame_index", "timestamp_ms", "num_hands",
                     "hand0_handedness", "hand0_score",
                     "hand1_handedness", "hand1_score",
                     "infer_ms", "note"])
        lw = csv.writer(lf)
        lw.writerow(["video_id", "frame_index", "hand_index", "handedness",
                     "handedness_score", "landmark_id", "landmark_name",
                     "x", "y", "z", "world_x", "world_y", "world_z"])
        t_all = time.perf_counter()
        for row in sample:
            cap_path = dataset_root / row["file"]
            # Fresh landmarker per video: VIDEO mode requires increasing
            # timestamps per stream, and tracking must not leak across videos.
            landmarker, _mp = open_landmarker(model_path)
            with landmarker:
                stats = process_video(cap_path, landmarker, _mp, fw, lw,
                                      row["video_id"])
            det = stats["frames_ge1"] / max(stats["total_frames"], 1)
            print(f"{stats['video_id']}: frames={stats['total_frames']} "
                  f"det_rate={det:.2f} two_hand={stats['frames_ge2']} "
                  f"errors={stats['errors']} wall={stats['wall_s']}s "
                  f"infer={stats['mean_infer_ms']}ms", flush=True)
        print(f"TOTAL wall={(time.perf_counter() - t_all):.1f}s")
    print(f"wrote {frames_path} and {lm_path}")


if __name__ == "__main__":
    main()
