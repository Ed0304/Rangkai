# Rangkai Local End-to-End Testing Report (Phase 7)

## Environment and test configuration

- Machine: Windows 11, NVIDIA RTX 4060 Laptop GPU (8 GB), Node v26.13.1.
- Firebase project: `rangkai-bf6da` (frontend config and service account
  match). Single project — no separate staging project exists.
- Critical environment limit: this sandbox forbids socket creation, so no
  live HTTP server, browser, or Firebase/Firestore round-trip could run
  here. Everything automatable without sockets was executed; everything
  needing a live server, browser, or cloud write is marked BLOCKED with an
  exact manual script below. Nothing unexecuted is labeled passed.

## Service startup commands (verified by inspection, not executed here)

```powershell
# 1. Inference — http://localhost:8000 (needs .venv + checkpoint)
cd backend/fastapi
../../.venv/Scripts/python.exe -m uvicorn app:app --port 8000

# 2. API — http://localhost:4000 (needs .env: PORT, GOOGLE_APPLICATION_CREDENTIALS, FASTAPI_URL)
cd backend/expressjs
npm run dev

# 3. Web — http://localhost:3000 (needs .env with NEXT_PUBLIC_FIREBASE_* only)
cd frontend/my-app
npm run dev
```

Required env: Express `FASTAPI_URL=http://localhost:8000`,
`GOOGLE_APPLICATION_CREDENTIALS=./service-account.json`; frontend Firebase
keys; `NEXT_PUBLIC_API_URL` optional (defaults to localhost:4000).

## Tests performed

### A. Automated suites — PASS

| Suite | Result |
|---|---|
| Express vitest (`npm test` in backend/expressjs) | 39/39 PASS |
| Next.js vitest (`npm test` in frontend/my-app) | 13/13 PASS |
| FastAPI suite (`test_inference.py`) | 25/25 PASS |
| Express `tsc --noEmit`, Next `tsc --noEmit`, `eslint` | clean |
| `next build` | BLOCKED (sandbox stalls the Geist font fetch; run on your machine) |

### B. Real-model inference (direct service calls, val videos) — PASS

| Sample (val split) | Expected | Predicted | Confidence |
|---|---|---|---|
| signer0_label0_sample2.mp4 | Air | Air | 0.635 |
| signer0_label11_sample4.mp4 | Tuli | Tuli | 0.894 |
| signer0_label1_sample2.mp4 | Belajar | Belajar | 0.822 |
| signer0_label2_sample8.mp4 | Cari | Cari | 0.635 |
| signer0_label4_sample1.mp4 | Ingat | Ingat | 0.820 |
| Genuine VP8 WebM transcode of sample 1 | Air | Air | 0.623 |

Sealed test set untouched. Contract alignment (Studio→Express→FastAPI field
names, endpoint, auth header) verified statically: PASS.

### C. Manual E2E scripts — BLOCKED (needs live servers + browser)

Run in order on an unrestricted machine. Assumes the three services above
plus a dedicated test account (e.g. `qa+rangkai@example.com`).

1. Health: `GET localhost:8000/health` (model_loaded, epoch 18),
   `GET localhost:4000/api/health` (`{"ok":true}`), open localhost:3000.
2. Auth: register test account → login → open /profile (shows /api/me data)
   → logout → protected route redirects to login.
3. Studio: login → record webcam clip → Analyze → expect Indonesian gloss,
   English gloss, confidence bar → edit word → Append (button disables,
   shows Added) → repeat Analyze on a new clip (append re-enables).
4. Upload: same with a dataset val MP4 (expect its known label) and a
   phone-recorded clip.
5. Edge cases: >50 MB file, .txt renamed, corrupt bytes, camera denied
   (browser site settings), refresh mid-inference — expect the generic
   error card, no crash, no console leak of paths/keys.
6. Failure injection: stop FastAPI → Analyze shows error (Express 503);
   restart; stop Express → frontend error state (status 0 path).
7. Check browser console throughout: no errors, no secrets.

### D. Firestore and message flows

- API-level save/validation (mocked Firestore unit tests): PASS.
- UI save/retrieve/history: FAIL — no save UI exists; the composer is
  local-state only, so §6 steps 7–8 cannot execute. API routes work;
  building the UI is feature work, intentionally not started.
- User isolation: FAIL (pre-existing design) — `/api/messages` is global
  and unauthenticated; any caller can read/write all messages. Fixing
  needs per-user auth scoping (architecture change, out of scope).
- Live Firestore persistence check: BLOCKED (needs running backend;
  also note the single shared Firebase project — use the dedicated test
  account and a recognizable `TEST-` text prefix, then delete test docs).

## Performance observations (measured, this machine)

- FastAPI end-to-end inference (decode + 16 frames + model, RTX 4060):
  0.44–1.42 s, mean ~0.7 s across 6 runs.
- Browser-to-prediction, upload, and save latencies: NOT TESTED (need live
  stack; record during script C).
- No memory issues observed; serving holds ~3.1 GB VRAM peak.
- Model behavior note (from val diagnostics): mean confidence 0.77, with
  77/224 correct val videos under 0.7 — the model is systematically
  underconfident, so a 0.6 live read is normal, not breakage. Errors
  cluster on similar gestures (Sore/Malam→Siang, Apa→Siapa). Live
  unseen-signer accuracy will trail the 99.2% same-signer test score;
  that is a data-coverage limitation, not a defect in this phase.

## Bugs discovered and fixes made

| # | Finding | Action |
|---|---|---|
| 1 | Express forwarded every upload renamed to `clip.mp4` | FIXED: original filename/type forwarded; FastAPI now accepts .mp4/.webm/.mov by extension and verifies by decoding; genuine-VP8 parity test added |
| 2 | `PORT=4000` (plus a backend key) sat in frontend `.env`, which would collide with Express or misconfigure Next | FIXED: removed both lines; frontend `.env` now holds only Firebase keys |
| 3 | `.env` line fusion (`service-account.jsonFASTAPI_URL=...`) crashed Express at startup | FIXED earlier: lines split; verified key list |
| 4 | No save UI; messages API global + unauthenticated | REPORTED, not fixed (feature/architecture scope) |

Code changed in Phase 7: `backend/fastapi/app.py` (extensions, content
types), `backend/fastapi/test_inference.py` (+2 WebM checks),
`backend/expressjs/src/services/predict.ts` (filename passthrough),
`backend/expressjs/src/services/predict.test.ts` (filename assertion),
`frontend/my-app/.env` (key removal). No model, checkpoint, dataset, split,
or evaluation changes.

## Regression results

- All automated suites re-run after the Phase 7 fixes: 39 + 13 + 25 green.
- Landing, auth, profile, Studio, recording, upload, composer: code paths
  preserved (no changes except listed); live click-through BLOCKED (script C).
- `next build`: BLOCKED (sandbox font-fetch stall); run on your machine
  before any deployment decision.

## Outstanding risks

1. Live end-to-end never executed here — script C is mandatory before release.
2. Unseen-signer live accuracy unknown; expect below test numbers.
3. Single shared Firebase project — test writes land next to real data.
4. Message user-isolation absent by design.
5. No save/history UI despite the test plan assuming it.

## Deployment readiness: NOT READY

The integration code, contracts, and automated coverage are verified, but
the app is not releasable until: (a) manual script C passes on a real
machine, (b) `next build` succeeds there, (c) the message save/isolation
scope is explicitly accepted or scheduled. No deployment performed.
