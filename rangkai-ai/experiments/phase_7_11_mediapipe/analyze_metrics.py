"""Phase 7.11 — metrics, stability analysis, and diagnostic figures.

Reads artifacts/frames.csv + landmarks_full.csv (from extract_landmarks.py)
and writes the two deliverable CSVs plus diagnostic images. No MediaPipe
dependency: pure pandas/matplotlib/OpenCV analysis.

Usage (from repo root, with .venv-mediapipe active):
    python rangkai-ai/experiments/phase_7_11_mediapipe/analyze_metrics.py
"""
from __future__ import annotations

import os
from pathlib import Path

EXP_DIR = Path(__file__).resolve().parent
REPO_ROOT = EXP_DIR.parents[2]
ART = EXP_DIR / "artifacts"
FIG = ART / "figures"

os.environ.setdefault("MPLCONFIGDIR", str(ART / ".mplconfig"))
import cv2  # noqa: E402
import matplotlib  # noqa: E402

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import pandas as pd  # noqa: E402

# Standard 21-point hand topology (wrist=0 … pinky_tip=20).
HAND_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4),
    (0, 5), (5, 6), (6, 7), (7, 8),
    (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16),
    (13, 17), (17, 18), (18, 19), (19, 20),
    (0, 17),
]
JUMP_THRESH = 0.15  # normalized units; above this = instability candidate
MATCH_THRESH = 0.25  # max wrist distance to link a hand across frames


def wrist_table(lm: pd.DataFrame) -> pd.DataFrame:
    """One row per (video, frame, hand): wrist x/y + handedness."""
    w = lm[lm.landmark_id == 0].copy()
    return w[["video_id", "frame_index", "hand_index", "handedness", "x", "y"]]


def link_tracks(w: pd.DataFrame) -> pd.DataFrame:
    """Greedy nearest-wrist linking of hands across consecutive detected frames.

    Returns the wrist rows with track_id + displacement from the matched
    predecessor (NaN when no predecessor matched). Hand index order from the
    detector is NOT trusted for identity.
    """
    w = w.sort_values(["video_id", "frame_index", "hand_index"]).copy()
    w["track_id"] = -1
    w["disp"] = float("nan")
    next_track = 0
    for vid, g in w.groupby("video_id", sort=False):
        prev = {}  # track_id -> (x, y)
        for fidx, fg in g.groupby("frame_index", sort=True):
            fg = fg.sort_values("hand_index")
            used = set()
            for idx, r in fg.iterrows():
                best, best_d = None, MATCH_THRESH
                for t, (px, py) in prev.items():
                    if t in used:
                        continue
                    d = ((r.x - px) ** 2 + (r.y - py) ** 2) ** 0.5
                    if d < best_d:
                        best, best_d = t, d
                if best is None:
                    best = next_track
                    next_track += 1
                else:
                    w.at[idx, "disp"] = best_d
                    used.add(best)
                w.at[idx, "track_id"] = best
            prev = {r.track_id: (r.x, r.y) for _, r in
                    fg.assign(track_id=w.loc[fg.index, "track_id"]).iterrows()}
    return w


def per_video_metrics(sample: pd.DataFrame, frames: pd.DataFrame,
                      tracks: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for _, s in sample.iterrows():
        vid = s.video_id
        f = frames[frames.video_id == vid].sort_values("frame_index")
        n = len(f)
        ge1 = int((f.num_hands >= 1).sum())
        two = int((f.num_hands == 2).sum())
        det = f.num_hands.to_numpy()
        losses = int(((det[:-1] >= 1) & (det[1:] == 0)).sum()) if n > 1 else 0
        # Longest consecutive run with >= 1 hand.
        best = cur = 0
        for v in det:
            cur = cur + 1 if v >= 1 else 0
            best = max(best, cur)
        # Handedness-label-set switches between consecutive detected frames.
        def labelset(r):
            labs = sorted(x for x in (r.hand0_handedness, r.hand1_handedness)
                          if isinstance(x, str) and x)
            return tuple(labs)
        fd = f[f.num_hands >= 1]
        switches = 0
        prev_labs = None
        for r in fd.itertuples():
            labs = labelset(r)
            if prev_labs is not None and labs != prev_labs:
                switches += 1
            prev_labs = labs
        scores = pd.concat([pd.to_numeric(f.hand0_score, errors="coerce"),
                            pd.to_numeric(f.hand1_score, errors="coerce")])
        scores = scores.dropna()
        t = tracks[tracks.video_id == vid]
        disp = t.disp.dropna()
        rows.append({
            "video_id": vid, "label": s.label, "gloss": s.gloss,
            "signer": s.signer, "sample_id": s.sample_id,
            "resolution": s.resolution, "total_frames": n,
            "frames_ge1": ge1, "frames_two_hands": two,
            "detection_rate": round(ge1 / n, 4),
            "two_hand_rate": round(two / n, 4),
            "avg_hands": round(float(det.mean()), 4),
            "missing_landmark_rate": round(1 - ge1 / n, 4),
            "mean_infer_ms": round(float(f.infer_ms.mean()), 2),
            "total_infer_s": round(float(f.infer_ms.sum()) / 1000, 2),
            "track_losses": losses, "longest_run": best,
            "handedness_switches": switches,
            "mean_hand_score": round(float(scores.mean()), 4) if len(scores) else "",
            "matched_pairs": int(len(disp)),
            "mean_wrist_disp": round(float(disp.mean()), 4) if len(disp) else "",
            "wrist_jump_rate": round(float((disp > JUMP_THRESH).mean()), 4)
            if len(disp) else "",
            "wrist_jumps": int((disp > JUMP_THRESH).sum()),
        })
    return pd.DataFrame(rows)


def read_frame_at(video_path: Path, target: int):
    """Sequential read to target index (robust for VFR; no seeking)."""
    cap = cv2.VideoCapture(str(video_path))
    frame = None
    try:
        for i in range(target + 1):
            ok, img = cap.read()
            if not ok:
                return None
            frame = img
    finally:
        cap.release()
    return frame


def draw_overlay(frame_bgr, lm_video_frame: pd.DataFrame):
    """Draw 21 landmarks + skeleton per hand; return image + hand bboxes."""
    img = frame_bgr.copy()
    h, w = img.shape[:2]
    boxes = []
    colors = [(0, 200, 0), (220, 120, 0)]
    for hi, (hand_idx, g) in enumerate(lm_video_frame.groupby("hand_index")):
        pts = {}
        for r in g.itertuples():
            px, py = int(r.x * w), int(r.y * h)
            pts[r.landmark_id] = (px, py)
        for a, b in HAND_CONNECTIONS:
            if a in pts and b in pts:
                cv2.line(img, pts[a], pts[b], colors[hi % 2], 2, cv2.LINE_AA)
        for (px, py) in pts.values():
            cv2.circle(img, (px, py), 3, (0, 0, 255), -1, cv2.LINE_AA)
        xs = [p[0] for p in pts.values()]
        ys = [p[1] for p in pts.values()]
        boxes.append((min(xs), min(ys), max(xs), max(ys)))
    return img, boxes


def hand_crop(img, boxes, pad_ratio=0.35, min_frac=0.25):
    """Square crop around hand bboxes (or frame center when boxes is empty).

    Keeps diagnostic images to the hand region so participant faces are
    excluded from the artifacts.
    """
    h, w = img.shape[:2]
    if boxes:
        x0 = min(b[0] for b in boxes)
        y0 = min(b[1] for b in boxes)
        x1 = max(b[2] for b in boxes)
        y1 = max(b[3] for b in boxes)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        side = max(x1 - x0, y1 - y0) * (1 + pad_ratio)
    else:
        cx, cy = w / 2, int(h * 0.55)
        side = min(w, h) * 0.6
    side = max(side, min(w, h) * min_frac)
    x0 = int(max(0, min(w - side, cx - side / 2)))
    y0 = int(max(0, min(h - side, cy - side / 2)))
    side = int(min(side, w - x0, h - y0))
    return img[y0:y0 + side, x0:x0 + side]


def crop_at(img, cx, cy, side):
    h, w = img.shape[:2]
    side = int(min(side, w, h))
    x0 = int(max(0, min(w - side, cx - side / 2)))
    y0 = int(max(0, min(h - side, cy - side / 2)))
    return img[y0:y0 + side, x0:x0 + side]


# Curated (video_id, frame_index) finals: verified face-free crops that show
# each phenomenon. Success frames are top detector scores; miss frames are
# mid-gesture losses cropped at the neighbouring detection's hand centroid.
FINAL_CASES = [
    ("overlay_1hand.png", "s4_l26_s3", 38, "one-hand success"),
    ("overlay_2hands.png", "s2_l25_s10", 46, "two-hand success"),
    ("overlay_failure.png", "s1_l23_s10", 19, "detection failure (motion blur)"),
    ("overlay_trackloss.png", "s0_l6_s4", 63, "mid-gesture tracking loss"),
]


def save_overlay_cases(sample, frames, lm, metrics, dataset_root: Path) -> None:
    FIG.mkdir(parents=True, exist_ok=True)
    files = sample.set_index("video_id").file
    for name, vid, fidx, desc in FINAL_CASES:
        img = read_frame_at(dataset_root / files[vid], fidx)
        if img is None:
            print(f"skip {name}: cannot decode frame")
            continue
        lvf = lm[(lm.video_id == vid) & (lm.frame_index == fidx)]
        if len(lvf):
            over, boxes = draw_overlay(img, lvf)
            crop = hand_crop(over, boxes, pad_ratio=0.2, min_frac=0.2)
        else:
            # Miss frame: crop where the hand is, from the nearest detection.
            det = frames[(frames.video_id == vid) & (frames.num_hands >= 1)]
            det = det.iloc[(det.frame_index - fidx).abs().argsort()].iloc[0]
            lmn = lm[(lm.video_id == vid)
                     & (lm.frame_index == det.frame_index)]
            h, w = img.shape[:2]
            crop = crop_at(img, float(lmn.x.mean() * w),
                           float(lmn.y.mean() * h), 0.30 * min(w, h))
        cv2.imwrite(str(FIG / name), crop)
        print(f"{name}: {vid} frame {fidx} ({desc})")


def save_trajectory_plot(sample, tracks, metrics) -> None:
    # One longest-track wrist path per video for 6 labels across the range.
    ordered = metrics.sort_values("label").reset_index(drop=True)
    pick = ordered.iloc[[0, 3, 6, 9, 12, 15]]
    fig, axes = plt.subplots(2, 3, figsize=(12, 8), sharex=True, sharey=True)
    for ax, (_, m) in zip(axes.flat, pick.iterrows()):
        t = tracks[tracks.video_id == m.video_id]
        if len(t) == 0:
            continue
        top = t.track_id.value_counts().idxmax()
        tr = t[t.track_id == top].sort_values("frame_index")
        sc = ax.scatter(tr.x, tr.y, c=tr.frame_index, cmap="viridis", s=12)
        ax.plot(tr.x, tr.y, color="gray", lw=0.8, alpha=0.6)
        ax.invert_yaxis()
        ax.set_title(f"{m.video_id} · {m.gloss} (L{m.label})", fontsize=9)
        ax.set_xlim(0, 1)
        ax.set_ylim(1, 0)
    fig.subplots_adjust(right=0.90)
    cbar_ax = fig.add_axes([0.92, 0.15, 0.02, 0.7])
    fig.colorbar(sc, cax=cbar_ax, label="frame index")
    fig.suptitle("Wrist trajectories (longest linked track per video, "
                 "normalized coords)")
    fig.savefig(FIG / "wrist_trajectories.png", dpi=120)
    plt.close(fig)


def save_stability_plot(tracks, metrics) -> None:
    disp_videos = metrics[metrics.matched_pairs > 10]
    calm = disp_videos.sort_values("wrist_jump_rate").iloc[0].video_id
    jumpy = disp_videos.sort_values("wrist_jump_rate").iloc[-1].video_id
    fig, axes = plt.subplots(2, 1, figsize=(10, 6), sharex=False)
    for ax, vid in zip(axes, (calm, jumpy)):
        t = tracks[tracks.video_id == vid].sort_values("frame_index")
        ax.plot(t.frame_index, t.disp, marker="o", ms=3, lw=1)
        ax.axhline(JUMP_THRESH, color="red", ls="--", lw=1,
                   label=f"jump threshold {JUMP_THRESH}")
        ax.set_title(f"{vid}: per-frame wrist displacement (normalized units)")
        ax.set_xlabel("frame index")
        ax.set_ylabel("displacement")
        ax.legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(FIG / "stability_displacement.png", dpi=120)
    plt.close(fig)


def main() -> None:
    dataset_root = REPO_ROOT / "rangkai-ai" / "dataset"
    sample = pd.read_csv(EXP_DIR / "sample.csv")
    frames = pd.read_csv(ART / "frames.csv")
    lm = pd.read_csv(ART / "landmarks_full.csv")

    # Integrity: every detected hand must contribute exactly 21 rows.
    expect = frames.assign(k=frames.num_hands.clip(lower=0) * 21).groupby(
        "video_id").k.sum()
    got = lm.groupby("video_id").size()
    for vid in sample.video_id:
        assert got.get(vid, 0) == expect.get(vid, 0), f"row mismatch {vid}"
    assert (lm.groupby(["video_id", "frame_index", "hand_index"]).size()
            == 21).all(), "a hand has != 21 landmarks"
    print(f"integrity OK: {len(frames)} frames, {len(lm)} landmark rows, "
          f"{len(sample)} videos")

    tracks = link_tracks(wrist_table(lm))
    metrics = per_video_metrics(sample, frames, tracks)
    metrics.to_csv(ART / "mediapipe_detection_metrics.csv", index=False)

    # Landmark sample: full rows for the best, most two-handed, worst videos.
    v_best = metrics.sort_values("detection_rate").iloc[-1].video_id
    v_two = metrics.sort_values("frames_two_hands").iloc[-1].video_id
    v_worst = metrics.sort_values("detection_rate").iloc[0].video_id
    trio = [v_best, v_two, v_worst]
    print(f"sample videos: best={v_best} two-hand={v_two} worst={v_worst}")
    lm[lm.video_id.isin(trio)].to_csv(ART / "mediapipe_landmarks_sample.csv",
                                      index=False)

    save_overlay_cases(sample, frames, lm, metrics, dataset_root)
    save_trajectory_plot(sample, tracks, metrics)
    save_stability_plot(tracks, metrics)

    print("\n=== per-video metrics ===")
    print(metrics[["video_id", "gloss", "signer", "total_frames",
                   "detection_rate", "two_hand_rate", "avg_hands",
                   "track_losses", "handedness_switches",
                   "mean_hand_score", "wrist_jump_rate",
                   "mean_infer_ms"]].to_string(index=False))
    print("\n=== aggregate ===")
    tot = metrics.total_frames.sum()
    print(f"videos={len(metrics)} frames={tot} "
          f"det_rate={metrics.frames_ge1.sum() / tot:.3f} "
          f"two_hand_rate={metrics.frames_two_hands.sum() / tot:.3f} "
          f"avg_hands={(frames.num_hands.clip(lower=0).sum() / len(frames)):.3f} "
          f"track_losses={metrics.track_losses.sum()} "
          f"switches={metrics.handedness_switches.sum()} "
          f"jumps={metrics.wrist_jumps.sum()}/{tracks.disp.notna().sum()} "
          f"infer_s={metrics.total_infer_s.sum():.1f}")
    print("\n=== per-signer ===")
    for s, g in metrics.groupby("signer"):
        t = g.total_frames.sum()
        print(f"signer {s}: videos={len(g)} det_rate={g.frames_ge1.sum() / t:.3f} "
              f"two_hand={g.frames_two_hands.sum()} "
              f"losses={g.track_losses.sum()} switches={g.handedness_switches.sum()} "
              f"jumps={g.wrist_jumps.sum()}")
    print("\n=== per-resolution ===")
    for r, g in metrics.groupby("resolution"):
        t = g.total_frames.sum()
        print(f"{r}: videos={len(g)} det_rate={g.frames_ge1.sum() / t:.3f}")


if __name__ == "__main__":
    main()

