# Deploying Rangkai on Railway

Three services, one repo: **FastAPI** (recognition), **Express** (API +
Telegram), **Next.js** (frontend). Firebase (Auth + Firestore + Storage)
and Telegram stay managed externally. Railway provides HTTPS domains,
which the app needs for the Telegram webhook and for webcam access
(browsers only allow cameras in secure contexts).

Estimated first-time setup: 30–60 minutes, mostly waiting on the Torch
install and typing env vars.

## 0. What is already deployment-ready

These changes are committed in the repo; no code edits are needed:

- Express CORS allows one configurable origin (`FRONTEND_URL`,
  default `http://localhost:3000`).
- Express accepts Firebase credentials as inline JSON
  (`FIREBASE_SERVICE_ACCOUNT_JSON`) for hosts with no key file.
- FastAPI `requirements.txt` uses headless OpenCV (no system libGL).
- `backend/fastapi/start.sh` downloads the model weights at boot when
  they are not on disk, then starts uvicorn on Railway's `$PORT`.
- Root `requirements.txt` is a one-line shim so Railway detects the
  Python service from the repo root (the app imports `rangkai-ai`).

## 1. Prerequisites

- This repo pushed to GitHub; a Railway account with a project.
- Firebase project with **Email/Password sign-in enabled** and a
  Firestore database created (mode does not matter — only the Express
  backend touches Firestore, via the Admin SDK).
- A service account key: Firebase console → Project Settings →
  Service Accounts → Generate new private key (keep the JSON).
- A Telegram bot token from BotFather, and a fresh random webhook
  secret: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
- The trained files on your machine:
  `rangkai-ai/artifacts/run_resnet18_baseline/best.pt` and `labels.json`.

## 2. Host the model weights

`best.pt` is git-ignored, so Railway never sees it. Upload both files
to Firebase Storage (console → Storage → Get started → upload), then
copy each file's download URL (the `?alt=media&token=…` link). Save as:

- `WEIGHTS_URL` → download URL of `best.pt`
- `LABELS_URL` → download URL of `labels.json`

The boot script fetches them on every deploy (~45 MB, seconds).

## 3. FastAPI service (recognition)

Railway → New → Deploy from GitHub repo → this repo, then Settings:

| Setting | Value |
|---|---|
| Root Directory | `/` (repo root — the app imports `rangkai-ai`) |
| Build Command | `pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision && pip install -r backend/fastapi/requirements.txt` |
| Start Command | `sh backend/fastapi/start.sh` |

The two-step install keeps the CPU-only Torch (~200 MB) instead of the
multi-GB CUDA bundle; inference runs on CPU regardless.

Variables: `WEIGHTS_URL`, `LABELS_URL` from §2. Optional:
`RANGKAI_MIN_CONFIDENCE` (default 0.50), `RANGKAI_MIN_MARGIN` (0.20).

Networking → Generate Domain. Verify:
`https://<fastapi-domain>/health` shows `"model_loaded": true`.
First boot takes minutes (Torch install + weight download + model
load); watch Deploy Logs, not the clock.

## 4. Express service (API + Telegram)

New service from the same repo:

| Setting | Value |
|---|---|
| Root Directory | `backend/expressjs` |
| Build Command | `npm install && npm run build` |
| Start Command | `npm run start` |

Variables (Railway injects `PORT` itself — do not set it):

| Variable | Value |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT_JSON` | full service-account JSON from §1 |
| `FRONTEND_URL` | `https://<frontend-domain>` (§5; edit after it exists) |
| `FASTAPI_URL` | `https://<fastapi-domain>` (no trailing slash) |
| `TELEGRAM_BOT_USERNAME` | bot username without `@` |
| `TELEGRAM_BOT_TOKEN` | BotFather token |
| `TELEGRAM_WEBHOOK_SECRET` | fresh secret from §1 |
| `TELEGRAM_PAIRING_TTL_MINUTES` | `15` |
| `TELEGRAM_TIMEOUT_MS` | `30000` |
| `TELEGRAM_SENDS_PER_HOUR` | `20` |

Generate a domain. Verify: `https://<express-domain>/api/health`.

## 5. Frontend service (Next.js)

New service from the same repo. **Set variables BEFORE the first
deploy** — `NEXT_PUBLIC_*` values bake into the build; changing them
later requires a redeploy.

| Setting | Value |
|---|---|
| Root Directory | `frontend/my-app` |
| Build Command | `npm install && npm run build` |
| Start Command | `npm run start` |

Variables: `NEXT_PUBLIC_FIREBASE_API_KEY`,
`NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`,
`NEXT_PUBLIC_FIREBASE_APP_ID` (Firebase console → Project Settings →
Your apps; public by design), plus `NEXT_PUBLIC_API_URL` =
`https://<express-domain>`.

Generate a domain, then go back to the Express service and set
`FRONTEND_URL` to it (Railway redeploys Express automatically).

## 6. Register the Telegram webhook

Pairing only works if Telegram can reach Express — now it can. Run
once (PowerShell), with the bot token owner:

```powershell
$bot = "<TELEGRAM_BOT_TOKEN>"
$secret = "<TELEGRAM_WEBHOOK_SECRET from the Express service>"
Invoke-RestMethod "https://api.telegram.org/bot$bot/setWebhook" `
  -Method Post -ContentType "application/json" `
  -Body (@{ url = "https://<express-domain>/api/messaging/telegram/updates"
             secret_token = $secret } | ConvertTo-Json)
```

Verify with `.../getWebhookInfo` (same `url`, `pending_update_count`
near 0). To tear down: `.../deleteWebhook`.

## 7. Verify end to end

1. Open the frontend domain, register an account, sign in.
2. Studio → record or upload a clip → Analyze → word + confidence.
3. Save the message; check Saved messages.
4. Telegram panel → Connect → open the link → START → welcome
   arrives → "check again" shows connected.
5. Send the composer text and one saved message; both arrive in
   Telegram. Disconnect removes the link.

## Known limitations on Railway

- **Reference clips need hosting.** The WL-BISINDO videos are
  git-ignored and stay on your machine. To show them: upload the 32
  `signer5_label*_sample16.mp4` files from
  `rangkai-ai/dataset/raw/wl-bisindo/` to a Hugging Face dataset repo
  (same free account as §2; keep exact file names), then set
  `REFERENCE_VIDEOS_BASE_URL=https://huggingface.co/datasets/<you>/<repo>/resolve/main`
  on the Express service — it redirects each clip request there.
  Without it, players show an honest "unavailable" message. Only
  host these publicly with the signer's consent (identifiable video).
- **CPU inference is slower** than a CUDA laptop, and the first
  request after a cold start waits for model load (~tens of seconds).
- **No auto-scaling tuning.** Defaults are fine for a demo; do not
  treat this as production-hardened (no global rate limits, no
  uptime SLO).

## Troubleshooting

| Symptom | Cause → fix |
|---|---|
| Browser CORS errors calling the API | `FRONTEND_URL` missing/wrong on Express → set to the exact frontend origin, redeploys automatically |
| Frontend calls localhost | `NEXT_PUBLIC_API_URL` was empty at build time → set it, then redeploy the frontend |
| Express boot crash, Firebase error | `FIREBASE_SERVICE_ACCOUNT_JSON` malformed → re-paste the complete JSON object |
| FastAPI boot crash, missing checkpoint | `WEIGHTS_URL`/`LABELS_URL` wrong or unreachable → check URLs, redeploy FastAPI |
| `/predict` 500s, health `model_loaded:false` | model load threw → read FastAPI deploy logs |
| Pairing START never completes | webhook not registered or wrong secret → re-run §6, compare `secret_token` with the Express variable |
| Telegram send fails, welcome never arrives | `TELEGRAM_BOT_TOKEN` wrong → verify with `getMe`, fix, redeploy |
| Torch install takes very long | expected on first build (~200 MB CPU wheels); later builds cache |

## What is NOT deployed

`n8n/` (deprecated Phase 5 artifact), `*.md` phase reports,
`rangkai-ai/experiments/`, `rangkai-ai/artifacts/` (except the two
weight files fetched at boot), and the dataset stay out of Railway —
code services only, secrets only in service variables.
