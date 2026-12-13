"""ResNet18 video classifier for the WL-BISINDO baseline.

Frame encoder: torchvision ResNet18 pretrained on ImageNet, classification
head replaced with 32 outputs. Each of the 16 frames is scored individually;
frame-level probabilities are averaged over time (temporal mean pooling) into
one video-level prediction, per the approved plan.
"""

import torch
import torch.nn.functional as F
from torch import nn
from torchvision.models import ResNet18_Weights, resnet18

NUM_CLASSES = 32


def build_frame_encoder(num_classes: int = NUM_CLASSES) -> nn.Module:
    weights = ResNet18_Weights.IMAGENET1K_V1
    model = resnet18(weights=weights)
    model.fc = nn.Linear(model.fc.in_features, num_classes)
    return model


class VideoClassifier(nn.Module):
    """Wraps a frame encoder; forward maps (N, T, C, H, W) -> video logits.

    Aggregation averages frame-level *probabilities* over time (approved
    spec), returned as log-probabilities so NLLLoss applies directly.
    """

    def __init__(self, num_classes: int = NUM_CLASSES):
        super().__init__()
        self.encoder = build_frame_encoder(num_classes)

    def forward_frame_logits(self, video: torch.Tensor) -> torch.Tensor:
        n, t, c, h, w = video.shape
        return self.encoder(video.reshape(n * t, c, h, w)).reshape(n, t, -1)

    def forward(self, video: torch.Tensor) -> torch.Tensor:
        frame_log_probs = F.log_softmax(self.forward_frame_logits(video), dim=-1)
        return frame_log_probs.mean(dim=1)  # (N, C) video log-probs

    @torch.no_grad()
    def predict_video_proba(self, video: torch.Tensor) -> torch.Tensor:
        frame_probs = F.softmax(self.forward_frame_logits(video), dim=-1)
        return frame_probs.mean(dim=1)
