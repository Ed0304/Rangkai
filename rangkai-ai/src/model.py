"""ResNet18 video classifier for the WL-BISINDO baseline.

Frame encoder: torchvision ResNet18 pretrained on ImageNet, classification
head replaced with 32 outputs. Each of the 16 frames is scored individually.

Two related but distinct aggregations exist by design (Phase 2 finding):
- Training loss uses the MEAN OF PER-FRAME LOG-PROBABILITIES
  (`forward` + NLLLoss). Do not change: the checkpoint was trained this way.
- Decisions (offline eval AND serving) use the MEAN OF PER-FRAME
  PROBABILITIES via `aggregate_video_proba`, so identical inputs give
  identical predictions in every pipeline.
"""

import torch
import torch.nn.functional as F
from torch import nn
from torchvision.models import ResNet18_Weights, resnet18

NUM_CLASSES = 32


def aggregate_video_proba(frame_logits: torch.Tensor) -> torch.Tensor:
    """Canonical video-level probabilities shared by eval and serving.

    Temporal mean of per-frame softmax probabilities over dim 1 of an
    (N, T, C) logit tensor. Returns (N, C) normalized probabilities.
    """
    if frame_logits.dim() != 3:
        raise ValueError(f"Expected (N, T, C), got {tuple(frame_logits.shape)}.")
    return F.softmax(frame_logits, dim=-1).mean(dim=1)


def build_frame_encoder(num_classes: int = NUM_CLASSES) -> nn.Module:
    weights = ResNet18_Weights.IMAGENET1K_V1
    model = resnet18(weights=weights)
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    return model


class VideoClassifier(nn.Module):
    """Wraps a frame encoder; forward maps (N, T, C, H, W) -> video logits.

    `forward` returns mean per-frame LOG-probabilities for the NLLLoss
    training objective. Decisions must use `predict_video_proba`
    (mean probabilities), never argmax of `forward`.
    """

    def __init__(self, num_classes: int = NUM_CLASSES):
        super().__init__()
        self.encoder = build_frame_encoder(num_classes)

    def forward_frame_logits(self, video: torch.Tensor) -> torch.Tensor:
        n, t, c, h, w = video.shape
        return self.encoder(video.reshape(n * t, c, h, w)).reshape(n, t, -1)

    def forward(self, video: torch.Tensor) -> torch.Tensor:
        # Mean log-probs: the NLLLoss training objective. NOT the decision
        # rule — argmax here can differ from argmax of mean probabilities.
        frame_log_probs = F.log_softmax(self.forward_frame_logits(video), dim=-1)
        return frame_log_probs.mean(dim=1)  # (N, C) video log-probs

    @torch.no_grad()
    def predict_video_proba(self, video: torch.Tensor) -> torch.Tensor:
        return aggregate_video_proba(self.forward_frame_logits(video))
