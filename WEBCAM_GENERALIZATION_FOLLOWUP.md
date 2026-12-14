# Webcam Generalization Follow-up — Full-Body Clip Analysis

Local-only diagnosis of `dataset/raw/my-clip-2.mp4` (user clip v2, intended
Air, 1280x720 after the adaptive-capture fix) with the frozen epoch-18
checkpoint. Nothing left the machine; no model, data, split, or evaluation
changes. Debug frames were viewed locally and deleted afterward.

## 1. Measurements

| Property | Clip v2 | Clip v1 (selfie) | Dataset Air ref |
|---|---|---|---|
| Resolution | 1280x720 | 368x368 | 1280x720 |
| Frames / duration | 146 / 5.06 s | 163 / 5.46 s | 60 / 2.12 s |
| Video top-1 | Hijau 0.27 | Bagaimana 0.40 | Air 0.64 |
| Top-1 − top-2 margin | 0.06 | 0.30 | 0.58 |
| Air probability | 0.02 (outside top-5) | 0.05 (5th) | 0.64 (1st) |

v2 per-frame votes fall into three phases: t00–t02 Hijau (up to 0.86),
t03–t05 Bagaimana (up to 0.81), t06–t11 Terima kasih (0.21–0.49),
t12–t15 Hijau (up to 0.75). Full per-frame top-5 tables follow; Air never
rises above #3 or 0.07 in any frame, and is absent from all six gesture
frames' (t06–t11) top-5 entirely.

### Per-frame top-5 — user clip v2 (intended Air)

| t | frame | #1 | #2 | #3 | #4 | #5 |
|---|-------|---|---|---|---|---|
| 00 | 0 | 20 Hijau 0.695 | 31 Malam 0.109 | 5 Lagi 0.046 | 26 Keluarga 0.045 | 0 Air 0.020 |
| 01 | 10 | 20 Hijau 0.857 | 31 Malam 0.041 | 26 Keluarga 0.023 | 5 Lagi 0.018 | 4 Ingat 0.010 |
| 02 | 19 | 20 Hijau 0.379 | 31 Malam 0.284 | 17 Bagaimana 0.089 | 5 Lagi 0.052 | 10 Terima kasih 0.047 |
| 03 | 29 | 17 Bagaimana 0.796 | 26 Keluarga 0.031 | 23 Berangkat 0.024 | 20 Hijau 0.023 | 27 Rumah 0.022 |
| 04 | 39 | 17 Bagaimana 0.809 | 26 Keluarga 0.045 | 11 Tuli 0.029 | 27 Rumah 0.022 | 8 Motor 0.012 |
| 05 | 48 | 17 Bagaimana 0.508 | 10 Terima kasih 0.072 | 26 Keluarga 0.066 | 31 Malam 0.060 | 20 Hijau 0.046 |
| 06 | 58 | 10 Terima kasih 0.212 | 17 Bagaimana 0.206 | 31 Malam 0.105 | 26 Keluarga 0.072 | 20 Hijau 0.050 |
| 07 | 68 | 10 Terima kasih 0.294 | 17 Bagaimana 0.144 | 31 Malam 0.119 | 26 Keluarga 0.073 | 28 Pagi 0.058 |
| 08 | 77 | 10 Terima kasih 0.303 | 17 Bagaimana 0.148 | 9 Saya 0.087 | 28 Pagi 0.065 | 26 Keluarga 0.059 |
| 09 | 87 | 10 Terima kasih 0.287 | 17 Bagaimana 0.185 | 31 Malam 0.110 | 26 Keluarga 0.082 | 28 Pagi 0.041 |
| 10 | 97 | 10 Terima kasih 0.446 | 17 Bagaimana 0.107 | 26 Keluarga 0.106 | 31 Malam 0.096 | 19 Kuning 0.030 |
| 11 | 106 | 10 Terima kasih 0.487 | 17 Bagaimana 0.179 | 31 Malam 0.087 | 19 Kuning 0.037 | 15 Di mana 0.026 |
| 12 | 116 | 20 Hijau 0.302 | 19 Kuning 0.204 | 31 Malam 0.143 | 5 Lagi 0.119 | 10 Terima kasih 0.067 |
| 13 | 126 | 20 Hijau 0.471 | 31 Malam 0.236 | 0 Air 0.061 | 23 Berangkat 0.043 | 30 Sore 0.030 |
| 14 | 135 | 20 Hijau 0.754 | 31 Malam 0.122 | 26 Keluarga 0.017 | 24 Datang 0.014 | 5 Lagi 0.014 |
| 15 | 145 | 20 Hijau 0.601 | 31 Malam 0.115 | 5 Lagi 0.050 | 0 Air 0.039 | 10 Terima kasih 0.038 |

### Per-frame top-5 — dataset Air reference

| t | frame | #1 | #2 | #3 | #4 | #5 |
|---|-------|---|---|---|---|---|
| 00 | 0 | 1 Belajar 0.171 | 2 Cari 0.144 | 0 Air 0.132 | 9 Saya 0.086 | 6 Maaf 0.082 |
| 01 | 4 | 1 Belajar 0.217 | 0 Air 0.185 | 2 Cari 0.134 | 3 Hari 0.075 | 11 Tuli 0.068 |
| 02 | 8 | 0 Air 0.270 | 2 Cari 0.177 | 1 Belajar 0.119 | 3 Hari 0.102 | 6 Maaf 0.069 |
| 03 | 12 | 0 Air 0.989 | 6 Maaf 0.003 | 5 Lagi 0.002 | 2 Cari 0.001 | 15 Di mana 0.001 |
| 04 | 16 | 0 Air 0.985 | 5 Lagi 0.003 | 2 Cari 0.003 | 6 Maaf 0.002 | 3 Hari 0.002 |
| 05 | 20 | 0 Air 0.901 | 2 Cari 0.064 | 5 Lagi 0.009 | 3 Hari 0.004 | 6 Maaf 0.004 |
| 06 | 24 | 0 Air 0.974 | 2 Cari 0.015 | 5 Lagi 0.002 | 28 Pagi 0.001 | 6 Maaf 0.001 |
| 07 | 28 | 0 Air 0.980 | 2 Cari 0.008 | 5 Lagi 0.002 | 3 Hari 0.002 | 28 Pagi 0.001 |
| 08 | 31 | 0 Air 0.986 | 2 Cari 0.004 | 5 Lagi 0.002 | 28 Pagi 0.001 | 15 Di mana 0.001 |
| 09 | 35 | 0 Air 0.992 | 2 Cari 0.002 | 15 Di mana 0.001 | 3 Hari 0.001 | 28 Pagi 0.001 |
| 10 | 39 | 0 Air 0.992 | 3 Hari 0.003 | 2 Cari 0.002 | 15 Di mana 0.001 | 6 Maaf 0.001 |
| 11 | 43 | 0 Air 0.987 | 2 Cari 0.006 | 6 Maaf 0.003 | 26 Keluarga 0.001 | 9 Saya 0.001 |
| 12 | 47 | 0 Air 0.445 | 3 Hari 0.358 | 2 Cari 0.083 | 1 Belajar 0.041 | 6 Maaf 0.018 |
| 13 | 51 | 0 Air 0.128 | 9 Saya 0.118 | 10 Terima kasih 0.114 | 2 Cari 0.111 | 1 Belajar 0.108 |
| 14 | 55 | 10 Terima kasih 0.159 | 1 Belajar 0.120 | 9 Saya 0.108 | 0 Air 0.102 | 6 Maaf 0.097 |
| 15 | 59 | 10 Terima kasih 0.183 | 6 Maaf 0.129 | 9 Saya 0.123 | 0 Air 0.115 | 1 Belajar 0.099 |

## 2. Frame inspection

- t00: extreme close-up (user leaning into the lens), no gesture visible —
  votes Hijau 0.86. The clip starts unusable; camera distance changes
  mid-recording.
- t08 (mid-clip): full upper body, right hand flat sweeping across the
  chest — a plausible Air execution — yet votes Terima kasih 0.30 with
  Air absent. Better framing did not recover the correct class.

## 3. Findings

1. **Not a consistent Bagaimana error.** v1 voted Bagaimana 14/16 frames;
   v2 wanders Hijau → Bagaimana → Terima kasih → Hijau. There is no stable
   wrong mapping — the new signer is off-distribution and errors are
   condition-dependent.
2. **Idle/rest appearance votes confidently wrong.** Static or badly framed
   portraits score 0.7–0.9 for unrelated classes (Hijau, Bagaimana),
   meaning the model keys strongly on overall scene composition, not just
   hand motion.
3. **Correct gesture shape is insufficient.** The mid-clip flat-hand sweep
   never reads as Air at any frame: representation is entangled with the
   five training signers' appearance (body, clothing, room). Better camera
   distance and 720p did not change this.
4. **Margins flag the failure.** v2's 0.06 top-1 margin vs 0.58 on the
   reference shows a margin/confidence threshold would catch these reads.

## 4. Conclusion

The failure mechanism is **unseen-signer domain shift**, not framing
resolution, not trimming alone, and not a pipeline bug. Recording
improvements are necessary but insufficient: this signer needs either
representation change (data) or adaptation — recording fixes cannot close
a gap where correct gesture shapes score Air 0.02.

## 5. Recommendations

1. Immediate: margin threshold + "re-record" UX so weak reads (margin
   < ~0.2) never present as answers.
2. Short term: guided capture (framing box, countdown, auto-trim) to kill
   the unusable close-up/idle segments seen at t00–t02.
3. Structural: collect clips from new signers (starting with this user),
   run signer-held-out evaluation, then fine-tune or retrain with
   signer-diverse data; consider temporal-attention or skeleton-based
   features that depend less on appearance.
