# Rangkai — From Sign to Text

Rangkai is a web application that helps bridge communication between
BISINDO (Bahasa Isyarat Indonesia) users and people who communicate
through conventional messaging. A user performs a BISINDO gesture in
front of a webcam, Rangkai recognizes it, and the recognized word
becomes editable Indonesian text — which the user can then send to
their own Telegram chat.

It is an accessibility-focused bootcamp project: an additional
communication option, not a replacement for sign language interpreters.

## What it does

- **Translation Studio** — record a gesture clip with your webcam
  (clip mode or continuous live mode) or upload a video (MP4/WebM/MOV,
  up to 50 MB) and get a predicted word with confidence.
- **32-word isolated vocabulary** — starter BISINDO words (greetings,
  questions, colors, family, times of day), each with a recorded
  reference clip on the References page.
- **Message composer** — append predictions, edit freely, undo, save
  messages to your account, and review saved history.
- **Telegram delivery** — link Telegram once via a secure pairing link,
  then send your confirmed composer text or any saved message to your
  own Telegram DM. One shared bot; each user links only their own chat.
- **Two languages** — full English and Indonesian UI with a toggle.

## Architecture

```text
Next.js frontend (:3000)
        |
        v
Express API (:4000) ── Firebase Auth + Firestore (users, links, messages)
        |
        +── FastAPI recognition (:8000) — ResNet18 BISINDO model
        |
        +── Telegram Bot API — direct sendMessage (no middleware)
```

- Recognition: ImageNet-pretrained ResNet18, 16 frames per clip,
  served by FastAPI; Express proxies uploads and returns predictions.
- Messaging: Express owns pairing, the UID→chat-ID mapping, and
  delivery; no message bodies are ever stored or logged.
- Bots/credentials: the Telegram bot token lives only in the backend
  `.env`, never in the frontend, logs, or Git.

## Repository layout

| Path | Contents |
|---|---|
| `frontend/my-app` | Next.js 16 app (landing, Studio, references, auth) |
| `backend/expressjs` | Express API (auth, messages, Telegram, FastAPI proxy) |
| `backend/fastapi` | Recognition service (`app.py`) + inference tests |
| `rangkai-ai` | Dataset, training, evaluation, experiments, artifacts |
| `n8n/` | Archived pre-Phase-6 workflow (not required to run) |
| `PHASE_*.md` | Investigation and implementation reports per phase |

## Quickstart

Prerequisites: Node 20+, Python 3.10+ with the Torch build from
`rangkai-ai/requirements.txt`, a Firebase project (Auth + Firestore),
and a Telegram bot token from BotFather.

1. **Recognition API** (serves the model):
   ```powershell
   cd backend/fastapi
   pip install -r requirements.txt
   uvicorn app:app --port 8000
   ```
2. **Express API** (auth, messages, Telegram):
   ```powershell
   cd backend/expressjs
   npm install
   Copy-Item .env.example .env   # fill in Firebase + Telegram values
   npm run dev                   # :4000
   ```
3. **Frontend**:
   ```powershell
   cd frontend/my-app
   npm install
   Copy-Item .env.example .env.local   # Firebase web config + API URL
   npm run dev                         # :3000
   ```

Environment details live in each `.env.example`. Telegram pairing on
localhost needs one extra step: Telegram can only deliver `/start`
updates to a public HTTPS URL, so expose Express with a tunnel and
register the webhook — see `PHASE_6_DIRECT_TELEGRAM_API_REPORT.md` §8.

Deploying publicly? Follow `RAILWAY_DEPLOYMENT.md` (three Railway
services, weights hosting, webhook registration, troubleshooting).

## Honest scope

- Isolated words only — no continuous signing or full BISINDO grammar.
- Recognition quality reflects a 32-class student-trained baseline;
  predictions are suggestions the user reviews and can always edit.
- Telegram delivery is send-to-self through one shared bot; there is
  no recipient picker and no WhatsApp integration.
- Laptop-local services are development only; production hosting is
  undecided (see the Phase 4 report).

## Learn more

- `PHASE_6_DIRECT_TELEGRAM_API_REPORT.md` — current messaging
  architecture, API docs, BotFather setup, and test evidence.
- `PHASE_1_RESNET18_DEBUG_REPORT.md`,
  `PHASE_2_INFERENCE_RELIABILITY_REPORT.md` — model diagnosis and fixes.
- `frontend/my-app`, `backend/expressjs`, `backend/fastapi`,
  `rangkai-ai` READMEs — component-level notes.
