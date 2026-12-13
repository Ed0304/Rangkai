"""PyTorch data loading for the WL-BISINDO baseline.

Video-level design: each sample is one video = 16 frames. Frames from a video
never span splits (splits were fixed in dataset/splits/*.csv before extraction).

Transforms:
  train: Resize(short side 256) -> RandomCrop 224 -> rotation (±10 deg) ->
         brightness/contrast jitter -> ToTensor -> ImageNet normalize.
         Random parameters are sampled ONCE per video and applied identically
         to all 16 frames (video-level consistency). NO horizontal flip
         (mirroring can change a sign's meaning or dominant hand).
  val/test: Resize -> CenterCrop 224 -> ToTensor -> normalize (deterministic).

Stored frames are already resized to short side 256, so the Resize here is a
no-op safety net kept for robustness.

Usage:
  from src.dataset import BisindoVideoDataset, make_loader
  train_ds = BisindoVideoDataset("train")
"""

import csv
import random
from pathlib import Path

import torch
from torch.utils.data import Dataset
from torchvision.transforms import functional as F
from torchvision.transforms import InterpolationMode

from PIL import Image

HERE = Path(__file__).resolve().parent
DATASET_DIR = HERE.parent / "dataset"
PROCESSED_DIR = DATASET_DIR / "processed"

NUM_FRAMES = 16
RESIZE_SHORT_SIDE = 256
CROP_SIZE = 224
NUM_CLASSES = 32

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)

# Conservative augmentation (train only), per the approved plan.
ROTATION_DEGREES = 10
BRIGHTNESS_JITTER = 0.15
CONTRAST_JITTER = 0.15


def _photo_params(rng: random.Random) -> tuple[float, float, float]:
    angle = rng.uniform(-ROTATION_DEGREES, ROTATION_DEGREES)
    brightness = rng.uniform(1 - BRIGHTNESS_JITTER, 1 + BRIGHTNESS_JITTER)
    contrast = rng.uniform(1 - CONTRAST_JITTER, 1 + CONTRAST_JITTER)
    return angle, brightness, contrast


def _train_video_transform(frames: list[Image.Image],
                           rng: random.Random) -> torch.Tensor:
    resized = [F.resize(img, [RESIZE_SHORT_SIDE],
                        interpolation=InterpolationMode.BILINEAR)
               if min(img.size) != RESIZE_SHORT_SIDE else img
               for img in frames]
    w, h = resized[0].size
    top = rng.randint(0, h - CROP_SIZE)
    left = rng.randint(0, w - CROP_SIZE)
    angle, brightness, contrast = _photo_params(rng)
    out = []
    for img in resized:
        img = F.crop(img, top, left, CROP_SIZE, CROP_SIZE)
        img = F.rotate(img, angle, interpolation=InterpolationMode.BILINEAR)
        img = F.adjust_brightness(img, brightness)
        img = F.adjust_contrast(img, contrast)
        out.append(F.normalize(F.to_tensor(img), IMAGENET_MEAN, IMAGENET_STD))
    return torch.stack(out)


def eval_video_transform(frames: list[Image.Image]) -> torch.Tensor:
    """Deterministic eval preprocessing shared by training and serving."""
    out = []
    for img in frames:
        if min(img.size) != RESIZE_SHORT_SIDE:
            img = F.resize(img, [RESIZE_SHORT_SIDE],
                           interpolation=InterpolationMode.BILINEAR)
        img = F.center_crop(img, [CROP_SIZE, CROP_SIZE])
        out.append(F.normalize(F.to_tensor(img), IMAGENET_MEAN, IMAGENET_STD))
    return torch.stack(out)


class BisindoVideoDataset(Dataset):
    """One sample = one video: tensor (16, 3, 224, 224) + label + metadata."""

    def __init__(self, split: str, seed: int = 42):
        if split not in ("train", "val", "test"):
            raise ValueError(f"Unknown split: {split!r}.")
        self.split = split
        self.rng = random.Random(seed)
        manifest = PROCESSED_DIR / "frame_manifest.csv"
        if not manifest.exists():
            raise FileNotFoundError(
                f"{manifest} not found. Run src/preprocessing.py first.")
        videos: dict[str, dict] = {}
        with open(manifest, newline="") as fh:
            for row in csv.DictReader(fh):
                if row["split"] != split:
                    continue
                key = row["video_file"]
                entry = videos.setdefault(key, {
                    "video_file": key,
                    "label": int(row["label"]),
                    "gloss": row["gloss"],
                    "signer": int(row["signer"]),
                    "sample_id": int(row["sample_id"]),
                    "frames": [""] * NUM_FRAMES,
                })
                entry["frames"][int(row["t_index"])] = row["frame_file"]
        for key, entry in videos.items():
            missing = [i for i, f in enumerate(entry["frames"]) if not f]
            if missing:
                raise ValueError(f"{key} is missing t positions {missing}.")
        self.videos = sorted(videos.values(), key=lambda v: v["video_file"])

    def __len__(self) -> int:
        return len(self.videos)

    def __getitem__(self, idx: int):
        entry = self.videos[idx]
        frames = []
        for rel in entry["frames"]:
            with Image.open(DATASET_DIR / rel) as img:
                frames.append(img.convert("RGB"))
        if self.split == "train":
            video = _train_video_transform(frames, self.rng)
        else:
            video = eval_video_transform(frames)
        return {
            "video": video,  # (16, 3, 224, 224)
            "label": torch.tensor(entry["label"], dtype=torch.long),
            "signer": torch.tensor(entry["signer"], dtype=torch.long),
            "video_file": entry["video_file"],
        }


def seed_worker(worker_id: int) -> None:
    import numpy as np
    from torch.utils.data import get_worker_info

    worker_seed = torch.initial_seed() % 2**32
    random.seed(worker_seed)
    np.random.seed(worker_seed)
    torch.set_num_threads(1)
    info = get_worker_info()
    if info is not None and hasattr(info.dataset, "rng"):
        info.dataset.rng.seed(worker_seed)


def make_loader(split: str, batch_size: int = 16, shuffle: bool | None = None,
                num_workers: int = 0, seed: int = 42):
    """DataLoader with a seeded generator for reproducible shuffling."""
    from torch.utils.data import DataLoader

    if shuffle is None:
        shuffle = split == "train"
    gen = torch.Generator()
    gen.manual_seed(seed)
    return DataLoader(BisindoVideoDataset(split, seed=seed),
                      batch_size=batch_size, shuffle=shuffle,
                      num_workers=num_workers,
                      persistent_workers=num_workers > 0,
                      worker_init_fn=seed_worker, generator=gen)
