# Phase 7.10 — Local Release Readiness Runbook

Perform these checks on an unrestricted Windows machine. All commands,
paths, ports, and variable names below come from the actual repository
(see §1); nothing is invented. This runbook changes nothing — it only
verifies. Do not deploy, commit, push, or tag from these steps.

## 1. Sources used

- `PHASE_7_9_LOCAL_VERIFICATION_REPORT.md` — what is verified vs BLOCKED.
- `PHASE_7_5_REPORT.md` — message ownership contract + A/B evidence.
- `CONFIDENCE_DIAGNOSTICS_REPORT.md` — diagnostic fields + defaults.
- `rangkai-ai/artifacts/run_resnet18_baseline/threshold_analysis_7_7/`
  — threshold candidates (analysis only; runtime default unchanged).
- `PHASE_7_8_UNSEEN_SIGNER_PROTOCOL.md` — pending eval workflow.
- `LOCAL_TESTING_REPORT.md` — startup commands, env vars, manual scripts.
- READMEs: none exist (root or services) — this runbook is now the
  startup reference.
- Env examples: `backend/expressjs/.env.example`,
  `frontend/my-app/.env.example`; ports/routes from
  `backend/expressjs/src/index.ts` + `src/routes.ts`,
  `frontend/my-app/next.config.ts`, `backend/fastapi/app.py`.

## 2. Windows PowerShell startup guide

Use three separate PowerShell terminals, one per service, all starting
at the repo root (`D:\Projects\Ruangguru Bootcamp Final Project` —
adjust if your checkout lives elsewhere). Start in this order.

### Terminal 1 — FastAPI inference (port 8000)

```powershell
cd backend/fastapi
../../.venv/Scripts/python.exe -m uvicorn app:app --port 8000
```

Expected: `Uvicorn running on http://127.0.0.1:8000`, no traceback.
First request loads the epoch-18 checkpoint at startup (lifespan), not
per request. Needs `.venv` + `rangkai-ai/artifacts/run_resnet18_baseline/`.

### Terminal 2 — Express API (port 4000)

Needs `backend/expressjs/.env` (copy from `.env.example`): `PORT=4000`,
`GOOGLE_APPLICATION_CREDENTIALS=./service-account.json`,
`FASTAPI_URL=http://localhost:8000`. The service-account JSON must exist
— the service fails fast at boot with a clear message if it is missing.

```powershell
cd backend/expressjs
npm run dev
```

Expected: `Server is running on port 4000`. If the port is taken, the
server prints which port collides and exits 1 — stop the other process
instead of changing ports.

### Terminal 3 — Next.js web (port 3000)

Needs `frontend/my-app/.env` (see `.env.example` for the variable
names): the four `NEXT_PUBLIC_FIREBASE_*` keys; `NEXT_PUBLIC_API_URL`
defaults to `http://localhost:4000` when unset.

```powershell
cd frontend/my-app
npm run dev
```

Expected: `Ready in ...` with `Local: http://localhost:3000`. First
page load compiles and is slow; that is normal for `next dev`.

### Verify all three (fourth terminal or browser)

```powershell
Invoke-RestMethod http://localhost:8000/health
Invoke-RestMethod http://localhost:4000/api/health
Invoke-WebRequest http://localhost:3000 -UseBasicParsing | Select-Object StatusCode
```

Expected: FastAPI `{ok: True, model_loaded: True, checkpoint_epoch: 18,
num_classes: 32}`; Express `{"ok":true}`; Next `200`. Then open
`http://localhost:3000` in a real browser (Chrome/Edge) for §4.

### Stop services safely

Press `Ctrl+C` once in each of the three terminals and wait for the
prompt to return. If a terminal is stuck, close that window — no cleanup
beyond that is needed (uploads stay in memory; no disk temps persist).

## 3. Production build verification

Run from the repo root, services stopped (builds do not need them).

| Check | Command | Success looks like | Failure smells like |
|---|---|---|---|
| Express build | `npm run build --prefix backend/expressjs` | exit 0, `backend/expressjs/dist/index.js` emitted | `error TS…` lines, nonzero exit |
| FastAPI import | `.venv/Scripts/python.exe -c "import sys; sys.path.insert(0,'backend/fastapi'); sys.path.insert(0,'rangkai-ai'); import app; app._load_model(); print(app.health())"` | `model_loaded: True, checkpoint_epoch: 18` on CUDA/CPU | traceback, `Missing checkpoint`, epoch ≠ 18 |
| FastAPI suite | `.venv/Scripts/python.exe backend/fastapi/test_inference.py` | `RESULT: 40/40 checks passed.` | any `[FAIL]` line |
| Express tests | `npm test --prefix backend/expressjs` | `66 passed (66)` | failing file name + diff |
| Frontend tests | `npm test --prefix frontend/my-app` | `32 passed (32)` | failing file name + diff |
| Typechecks | `backend/expressjs/node_modules/.bin/tsc --noEmit -p backend/expressjs` and `frontend/my-app/node_modules/.bin/tsc --noEmit -p frontend/my-app` | silent, exit 0 | `error TS…` lines |
| Frontend lint | `frontend/my-app/node_modules/.bin/eslint frontend/my-app/src` | no errors (a Pages-directory notice is benign) | rule violations listed |
| **Next.js build** | `npm run build --prefix frontend/my-app` | `✓ Compiled successfully`, `✓ Generating static pages`, exit 0 | hang with no output (the sandbox stall — retry here), type/lint errors, fetch failures |

**The Next.js build is NOT claimed passing.** It stalled three times in
the sandbox (10+ minutes, zero output, font-fetch signature) and this
runbook's most important job is getting one real result on your machine.
Allow up to 10 minutes on first run (cold cache), then treat a silent
hang as a failure to investigate, not background noise. Do not deploy.

## 4. Browser click-through checklist

Preconditions for everything below: all three services running (§2),
browser at `http://localhost:3000`, DevTools console open, one (later
two) test account on project `rangkai-bf6da`. Use `TEST-`-prefixed texts
— there is no staging project. Copy each block into your evidence log
(§8) and fill Actual / Pass / Evidence.

### 4.1 Authentication and sign-out

- Pre: logged out. Action: register a test account, then log in.
  Expected: landing → login → Studio opens; `/profile` shows `/api/me`
  data. Actual: ___. Pass: ___. Evidence: screenshot of Studio authed.
- Action: log out, then open a protected route directly.
  Expected: redirect to login; no Studio content renders. Actual: ___.
  Pass: ___. Evidence: screenshot of redirect.

### 4.2 Webcam recording

- Pre: logged in, Studio → Webcam tab. Action: allow the camera, step
  back so head + torso are visible, record ~3 s of a known gesture,
  press Analyze.
  Expected: Indonesian gloss + English gloss + confidence bar appear;
  no crash if permission was denied earlier (re-test by blocking the
  camera in site settings → friendly error, UI recovers). Actual: ___.
  Pass: ___. Evidence: screenshot of prediction card; note the
  negotiated resolution if shown.

### 4.3 MP4 upload

- Pre: logged in. Action: upload a validation-split MP4 with a known
  label (never a sealed-test video).
  Expected: prediction matches the known label (same-signer clips
  should; see the underconfidence note in §8). Actual: ___. Pass: ___.
  Evidence: filename + predicted gloss + confidence.

### 4.4 WebM and MOV upload

- Pre: logged in. Action: upload a genuine WebM (phone/OBS export, not
  a renamed MP4) and a MOV if available.
  Expected: both infer normally (FastAPI accepts `.mp4/.webm/.mov` by
  extension and verifies by decoding). Actual: ___. Pass: ___.
  Evidence: filenames + results.

### 4.5 Prediction diagnostics

- Pre: a completed prediction. Action: inspect below the confidence bar.
  Expected: subtle "Diagnostics (experimental)" block with runner-up
  gloss + %, top-1/top-2 margin %, a "Would pass…" / "Would be
  flagged…" verdict, and the experimental disclaimer; the top-1 word
  and Append stay fully available regardless of the verdict.
  Actual: ___. Pass: ___. Evidence: screenshot.

### 4.6 Editing predicted text

- Pre: a completed prediction. Action: change the word in the edit
  field.
  Expected: draft updates; nothing saves or appends until you act.
  Actual: ___. Pass: ___. Evidence: none required (visual).

### 4.7 Append-once behavior

- Pre: edited prediction. Action: press Append, then press it again;
  then Analyze a new clip.
  Expected: first press appends and the button flips to Added/disabled;
  second press cannot duplicate; a new prediction re-enables Append.
  Actual: ___. Pass: ___. Evidence: composer screenshot after steps.

### 4.8 Saving messages

- Pre: composer has words, logged in. Action: press Save (try a rapid
  double-click once).
  Expected: saving → saved confirmation; exactly one record created
  (duplicate guard); Save disabled while empty or logged out.
  Actual: ___. Pass: ___. Evidence: screenshot of saved state.

### 4.9 Message history

- Pre: at least one saved message. Action: open history.
  Expected: newest-first list with your `TEST-` text; loading/empty
  states sane on a fresh account. Actual: ___. Pass: ___.
  Evidence: screenshot.

### 4.10 Deleting messages

- Pre: history with a `TEST-` message. Action: delete it, confirm.
  Expected: row disappears after confirm; cancel keeps it. Actual: ___.
  Pass: ___. Evidence: before/after screenshots.

### 4.11 Two-account data isolation

- Pre: accounts A and B, all on `TEST-` texts. Actions: (1) as A, save
  a message; (2) as B, open history; (3) as B, attempt to open/delete
  A's message (via UI; API-level denial is already unit-tested).
  Expected: B's history never shows A's text; cross-account access is
  denied (404-style, no existence leak); each account sees only its
  own. Clean up all `TEST-` rows afterward. Actual: ___. Pass: ___.
  Evidence: side-by-side history screenshots.

### 4.12 Invalid and oversized uploads

- Pre: logged in. Actions, one at a time: empty file, `.txt` renamed
  to `.mp4`, corrupt bytes, >50 MB video.
  Expected: each shows the generic error card, no crash, no stack
  trace or path in the UI or console. Actual: ___. Pass: ___.
  Evidence: error-card screenshot + console screenshot.

### 4.13 Backend and inference failure handling

- Pre: logged in with a valid clip ready. Actions: (1) stop FastAPI
  (Ctrl+C in Terminal 1), press Analyze; (2) restart FastAPI, stop
  Express (Terminal 2), press Analyze; (3) restart Express, retry.
  Expected: (1) friendly error (Express 503 path); (2) frontend error
  state (status-0 path); (3) full recovery. No internal addresses,
  credentials, or traces leak anywhere. Actual: ___. Pass: ___.
  Evidence: screenshots + relevant log lines (redact secrets).

## 5. Firebase security review (console + config — change nothing)

Perform in Firebase console (project `rangkai-bf6da`) plus local checks:

1. Authentication → Sign-in method: only the intended providers are
   enabled; note which.
2. Authentication → Settings → Authorized domains: contains exactly
   `localhost` (dev) plus the intended production domain(s) — no
   stray entries. Add nothing yet; record what is there.
3. Firestore → Rules: there is NO `firestore.rules`/`firebase.json`
   in this repo — rules live only in the console. Confirm the client
   cannot read/write `messages` directly (all access goes through
   Express with Admin SDK + token-UID scoping); paste the active rules
   into your evidence log for review.
4. Ownership spot-check: in Firestore → Data → `messages`, confirm
   every document has an `ownerUid` string and no ownerless docs exist
   (ownerless docs 404 for everyone by design).
5. Production env: confirm `.env` files and `service-account.json`
   exist only on the machine(s) that need them, are listed in
   `.gitignore`, and have never been committed (§6 proves the last).
6. Credential handling: service-account key shows no signs of sharing
   (one key per environment; rotate in console if a key was ever
   pasted into chat, docs, or screenshots).

Record every finding; fix nothing during this runbook.

## 6. Git and release safety

Run from the repo root. On the sandbox UID use
`git -c safe.directory='<repo>'` as prefix; on your own machine plain
`git` works. Commit, push, tag, and deploy nothing.

```powershell
git branch --show-current            # expect: master
git status --short                   # review every M/?? line before release
git ls-files | Select-String '\.env$|service-account|kaggle\.json|\.pem$|\.key$'
# expect: NO output (no tracked secrets; .env.example files are fine)
git ls-files | Select-String '\.mp4$|\.webm$|\.mov$|\.pt$|\.pth$|\.zip$|dataset/raw/|dataset/processed/'
# expect: NO output (no tracked media/weights; CSV/MD/plots are fine)
git check-ignore -v backend/expressjs/.env frontend/my-app/.env backend/expressjs/service-account.json rangkai-ai/dataset/raw/wl-bisindo/signer0_label0_sample2.mp4 rangkai-ai/artifacts/run_resnet18_baseline/best.pt rangkai-ai/dataset/unseen_signer_eval/new_signer_01/label00_Air/take01.mp4
# expect: each line shows the .gitignore rule that excludes it
```

Also verify no `my-clip*.mp4` personal experiments are tracked
(`git ls-files | Select-String 'my-clip'`, expect no output) and skim
the `??` untracked list for anything that should have been ignored.

## 7. Release decision

Exactly one outcome. Check the boxes with evidence attached.

- [ ] `next build` exit 0 on the release machine (§3).
- [ ] All §4 click-through items Pass (4.1–4.13).
- [ ] §5 Firebase review complete with no open critical finding.
- [ ] §6 git safety clean (no tracked secrets/media/weights).
- [ ] No `my-clip*` personal videos tracked or shipped.
- [ ] Known limitation accepted: same-distribution test accuracy
  (99.2%) does not transfer to unseen signers; diagnostics are
  advisory only; no rejection UX is enabled.

**READY FOR RELEASE** — every box checked, evidence logged.
**BLOCKED — REQUIRED CHECKS INCOMPLETE** — any box unchecked for want
of execution (this was the Phase 7.9 outcome: build + browser pending).
**NOT READY — VERIFIED DEFECTS** — any check executed and failed.

A release must not be marked ready while the Next.js build or any
mandatory browser test is still incomplete.

## 8. Evidence collection template + standing notes

```text
Runbook executed by: ___
Date/machine: ___
Commit/branch: (git rev-parse --short HEAD + git status --short pasted below)
Next build: exit ___, time ___, log excerpt ___
FastAPI suite: ___/40 | Express: ___/66 | Frontend: ___/32
Click-through 4.1–4.13: Pass ___ / Fail ___ / Blocked ___
Firebase review notes: ___
Git safety notes: ___
Decision: READY / BLOCKED / NOT READY
```

Standing notes: (1) CORS in `backend/expressjs/src/index.ts` allows
only `http://localhost:3000` with a TODO — change it deliberately at
deploy time, not during this runbook. (2) The model is systematically
underconfident (mean val confidence 0.77; 77/224 correct val reads
under 0.7) — a 0.6 live read is normal, not breakage. (3) Keep the
`TEST-` convention until a staging Firebase project exists.

