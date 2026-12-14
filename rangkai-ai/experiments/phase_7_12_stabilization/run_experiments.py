"""Run the isolated Phase 7.12 MediaPipe tracking experiments.

Uses only the 18 validation clips in sample.csv. All outputs go to this
phase's ignored artifacts directory; Phase 7.11 files are read-only inputs.
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import os
import sys
import time
from pathlib import Path

EXP = Path(__file__).resolve().parent
ROOT = EXP.parents[2]
BASE = ROOT / "rangkai-ai" / "experiments" / "phase_7_11_mediapipe"
ART = EXP / "artifacts"
MODEL_DEFAULT = BASE / "artifacts" / "hand_landmarker.task"

# Threshold grid changes one or more controls, with the 7.11 settings retained.
THRESHOLDS = [
    ("baseline", .50, .50, .50),
    ("det_low", .35, .50, .50),
    ("presence_low", .50, .35, .50),
    ("tracking_low", .50, .50, .35),
    ("balanced_high", .65, .65, .65),
]

def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()

def load_csv(path: Path):
    with path.open(newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))

def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--sample", type=Path, default=EXP / "sample.csv")
    p.add_argument("--dataset-root", type=Path, default=ROOT / "rangkai-ai" / "dataset")
    p.add_argument("--model", type=Path, default=MODEL_DEFAULT)
    p.add_argument("--artifacts", type=Path, default=ART)
    p.add_argument("--only", nargs="*", help="optional config IDs to run")
    args = p.parse_args()
    args.artifacts.mkdir(parents=True, exist_ok=True)
    if not args.model.is_file():
        raise SystemExit(f"MediaPipe model missing: {args.model}")
    rows = load_csv(args.sample)
    if len(rows) != 18 or any(r["split"] != "val" for r in rows):
        raise SystemExit("sample must contain exactly the 18 validation videos")

    # Motion-blur cases documented in Phase 7.11, plus low detection Maaf.
    focus = {"s1_l23_s10", "s0_l6_s4"}
    configs = [(cid, d, pr, tr, "orig", 1, "grid")
               for cid, d, pr, tr in THRESHOLDS]
    configs.append(("baseline_focus", .5, .5, .5, "orig", 1, "focus"))
    for variant in ("unsharp", "clahe", "gamma12"):
        configs.append((f"{variant}_focus", .5, .5, .5, variant, 1, "focus"))
    configs.append(("stride2_focus", .5, .5, .5, "orig", 2, "focus"))
    if args.only:
        wanted = set(args.only)
        configs = [c for c in configs if c[0] in wanted]
        missing = wanted - {c[0] for c in configs}
        if missing:
            raise SystemExit(f"unknown config IDs: {sorted(missing)}")
        if (args.artifacts / "experiment_frames.csv").exists():
            existing={r["config_id"] for r in load_csv(args.artifacts / "experiment_frames.csv")}
            duplicate=existing & wanted
            if duplicate:
                raise SystemExit(f"config already exists in output: {sorted(duplicate)}; use a fresh --artifacts directory")

    sys.path.insert(0, str(EXP))
    from detect_lib import FRAME_HEADER, LM_HEADER, open_landmarker, process_video
    import mediapipe as mp
    print(f"Python: {sys.executable}")
    print(f"MediaPipe: {mp.__version__}; model sha256: {sha256(args.model)}")
    frames_path = args.artifacts / "experiment_frames.csv"
    lm_path = args.artifacts / "experiment_landmarks.csv"
    append = bool(args.only and frames_path.exists() and lm_path.exists())
    with frames_path.open("a" if append else "w", newline="", encoding="utf-8") as ff, \
         lm_path.open("a" if append else "w", newline="", encoding="utf-8") as lf:
        fw, lw = csv.writer(ff), csv.writer(lf)
        if not append or frames_path.stat().st_size == 0:
            fw.writerow(FRAME_HEADER)
        if not append or lm_path.stat().st_size == 0:
            lw.writerow(LM_HEADER)
        for cid, det, pres, track, variant, stride, scope in configs:
            selected = rows if scope == "grid" else [r for r in rows if r["video_id"] in focus]
            print(f"CONFIG {cid} ({len(selected)} clips)", flush=True)
            total_start = time.perf_counter()
            for row in selected:
                video = args.dataset_root / row["file"]
                if not video.is_file():
                    raise SystemExit(f"missing validation clip: {video}")
                detector, mp_api = open_landmarker(args.model, det, pres, track)
                try:
                    with detector:
                        stats = process_video(video, detector, mp_api, fw, lw,
                                              cid, row["video_id"], variant, stride)
                finally:
                    pass
                print(f"  {row['video_id']}: evaluated={stats['total_frames']} "
                      f"det={stats['frames_ge1']}/{stats['total_frames']} "
                      f"mean={stats['mean_infer_ms']}ms wall={stats['wall_s']}s",
                      flush=True)
            print(f"  config wall={time.perf_counter()-total_start:.1f}s", flush=True)
    # Guard the central baseline invariant on every run where source artifacts
    # are available. Timing columns are intentionally excluded.
    source_frames=BASE/"artifacts"/"frames.csv"
    source_lm=BASE/"artifacts"/"landmarks_full.csv"
    if source_frames.exists() and source_lm.exists():
        new_f=load_csv(frames_path); old_f=load_csv(source_frames)
        cols_f=["video_id","frame_index","timestamp_ms","num_hands","hand0_handedness","hand0_score","hand1_handedness","hand1_score","note"]
        got=[tuple(r[c] for c in cols_f) for r in new_f if r["config_id"]=="baseline"]
        ref=[tuple(r[c] for c in cols_f) for r in old_f]
        new_l=load_csv(lm_path); old_l=load_csv(source_lm)
        cols_l=["video_id","frame_index","hand_index","handedness","handedness_score","landmark_id","landmark_name","x","y","z","world_x","world_y","world_z"]
        got_l=[tuple(r[c] for c in cols_l) for r in new_l if r["config_id"]=="baseline"]
        ref_l=[tuple(r[c] for c in cols_l) for r in old_l]
        if got!=ref or got_l!=ref_l:
            raise SystemExit("baseline integrity check failed against Phase 7.11 artifacts")
        print(f"Baseline integrity: exact match ({len(got)} frames, {len(got_l)} landmarks; timing excluded)")
    print(f"Wrote {frames_path} and {lm_path}")

if __name__ == "__main__":
    main()
