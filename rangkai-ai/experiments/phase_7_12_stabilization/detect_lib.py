"""Phase 7.12 — generalized MediaPipe detection library.

Derived from Phase 7.11's extract_landmarks.py (which stays byte-identical as
the baseline). Generalizations: configurable detection/presence/tracking
thresholds, optional conservative frame preprocessing, and a config_id column
so multiple experiments share one output file.

At thresholds 0.5/0.5/0.5 with variant 'orig', output must reproduce the
7.11 baseline exactly; run_experiments.py checks frame and landmark rows
against the 7.11 artifacts at the end of each experiment run.
"""
from __future__ import annotations

import time
from pathlib import Path

import cv2
import numpy as np

LANDMARK_NAMES = [
    "wrist", "thumb_cmc", "thumb_mcp", "thumb_ip", "thumb_tip",
    "index_mcp", "index_pip", "index_dip", "index_tip",
    "middle_mcp", "middle_pip", "middle_dip", "middle_tip",
    "ring_mcp", "ring_pip", "ring_dip", "ring_tip",
    "pinky_mcp", "pinky_pip", "pinky_dip", "pinky_tip",
]

FRAME_HEADER = ["config_id", "video_id", "frame_index", "timestamp_ms",
                "num_hands", "hand0_handedness", "hand0_score",
                "hand1_handedness", "hand1_score", "infer_ms", "note"]
LM_HEADER = ["config_id", "video_id", "frame_index", "hand_index", "handedness",
             "handedness_score", "landmark_id", "landmark_name",
             "x", "y", "z", "world_x", "world_y", "world_z"]


def open_landmarker(model_path: Path, det: float, pres: float, track: float):
    import mediapipe as mp
    from mediapipe.tasks.python import vision

    base = mp.tasks.BaseOptions(model_asset_path=str(model_path))
    options = vision.HandLandmarkerOptions(
        base_options=base,
        running_mode=vision.RunningMode.VIDEO,
        num_hands=2,
        min_hand_detection_confidence=det,
        min_hand_presence_confidence=pres,
        min_tracking_confidence=track,
    )
    return vision.HandLandmarker.create_from_options(options), mp


def preprocess_frame(frame_bgr, variant: str):
    """Conservative preprocessing variants. 'orig' is the untouched reference.

    - unsharp: mild unsharp mask (amount 0.6, sigma 2.0).
    - clahe: CLAHE on the L channel (clip 2.0), color preserved.
    - gamma12: mild brightening (gamma 1/1.2) for dark-background clips.
    None of these can recover motion information lost to blur; they only
    change what the detector sees.
    """
    if variant == "orig":
        return frame_bgr
    if variant == "unsharp":
        blur = cv2.GaussianBlur(frame_bgr, (0, 0), 2.0)
        return cv2.addWeighted(frame_bgr, 1.6, blur, -0.6, 0)
    if variant == "clahe":
        lab = cv2.cvtColor(frame_bgr, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        l = cv2.createCLAHE(clipLimit=2.0,
                            tileGridSize=(8, 8)).apply(l)
        return cv2.cvtColor(cv2.merge([l, a, b]), cv2.COLOR_LAB2BGR)
    if variant == "gamma12":
        table = np.array([((i / 255.0) ** (1.0 / 1.2)) * 255
                          for i in range(256)]).astype("uint8")
        return cv2.LUT(frame_bgr, table)
    raise ValueError(f"unknown variant: {variant}")


def process_video(cap_path: Path, landmarker, mp, frame_writer, lm_writer,
                  config_id: str, video_id: str,
                  variant: str = "orig", stride: int = 1) -> dict:
    """Sequential decode; infer on selected frames while retaining timestamps."""
    if stride < 1:
        raise ValueError("stride must be >= 1")
    cap = cv2.VideoCapture(str(cap_path))
    if not cap.isOpened():
        raise RuntimeError(f"cannot open {cap_path}")
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    n_frames = n_ge1 = n_ge2 = n_err = 0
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
        if frame_index % stride:
            frame_index += 1
            continue
        frame_rgb = cv2.cvtColor(preprocess_frame(frame_bgr, variant),
                                 cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
        t0 = time.perf_counter()
        try:
            result = landmarker.detect_for_video(mp_image, ts_ms)
        except Exception as exc:  # keep going; record the failure
            n_err += 1
            frame_writer.writerow([config_id, video_id, frame_index, ts_ms, -1,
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
        frame_writer.writerow([config_id, video_id, frame_index, ts_ms, n_hands,
                               hinfo[0], hinfo[1], hinfo[2], hinfo[3],
                               f"{infer_ms:.2f}", ""])
        for h, lm_list in enumerate(hands):
            w_list = worlds[h] if h < len(worlds) else None
            hn, hs = hinfo[2 * h], hinfo[2 * h + 1]
            for i, lm in enumerate(lm_list):
                w = w_list[i] if w_list is not None else None
                lm_writer.writerow([
                    config_id, video_id, frame_index, h, hn, hs, i,
                    LANDMARK_NAMES[i],
                    f"{lm.x:.6f}", f"{lm.y:.6f}", f"{lm.z:.6f}",
                    f"{w.x:.6f}" if w else "", f"{w.y:.6f}" if w else "",
                    f"{w.z:.6f}" if w else "",
                ])
        frame_index += 1
    cap.release()
    return {
        "video_id": video_id,
        "total_frames": n_frames,
        "frames_ge1": n_ge1,
        "frames_ge2": n_ge2,
        "errors": n_err,
        "wall_s": round(time.perf_counter() - t_video, 2),
        "mean_infer_ms": round(infer_ms_total / max(n_frames, 1), 2),
    }
