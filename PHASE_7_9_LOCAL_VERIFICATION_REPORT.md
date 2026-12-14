# Phase 7.9 — Final Local End-to-End Verification Report

Verification-first pass over the full Rangkai workflow. No defects were
found, so no code was changed in this phase. Everything automatable
without live sockets was executed fresh; everything needing a running
server, browser, or cloud round-trip is marked BLOCKED with the exact
manual procedure. Nothing unexecuted is labeled passed.

## 1. Reports inspected

- `LOCAL_TESTING_REPORT.md` — startup commands, env vars, manual scripts
  A–D, prior fixes; source of the commands below (verified, not invented).
- `PHASE_7_5_REPORT.md` — message ownership contract, A/B test evidence.
- `CONFIDENCE_DIAGNOSTICS_REPORT.md` — Phase 7.6 diagnostic contract.
- `threshold_analysis_7_7/PHASE_7_7_THRESHOLD_ANALYSIS.md` — candidates.
- `PHASE_7_8_UNSEEN_SIGNER_PROTOCOL.md` — pending eval workflow.
- README files: none exist (no root README, no per-service README).
  Startup commands live only in `LOCAL_TESTING_REPORT.md` §"Service
  startup commands" — still accurate (routes/ports unchanged since).

## 2. Environment and git safety — PASS

- Python: `.venv`, torch 2.15.0+cu132, fastapi/uvicorn/cv2 importable.
- Node v26.13.1; `node_modules` present in both projects.
- Env files present (key names only, values never displayed): Express
  `.env` holds `PORT`, `GOOGLE_APPLICATION_CREDENTIALS`, `FASTAPI_URL`
  plus copied Firebase public keys (inert for Express); frontend `.env`
  holds only the 7 `NEXT_PUBLIC_FIREBASE_*` keys.
  `backend/expressjs/service-account.json` present (2379 bytes).
- `git check-ignore` confirms all six sensitive paths ignored: both
  `.env` files, `service-account.json`, dataset videos, `*.pt`
  checkpoints, and `unseen_signer_eval/**/*.mp4`.
- Branch `master` tracking `origin/master`; substantial uncommitted work
  remains (expected — no commit was requested or made).
- Secret-pattern scan (`private_key`, `AIza…`, PEM blocks, token
  prefixes) over tracked source: zero hits.
- Note: `git status` needed a `-c safe.directory=` flag because this
  sandbox runs under a different UID than the repo owner (read-only
  workaround; nothing was configured or changed).

## 3. Service startup — BLOCKED (fresh evidence)

`bind()` succeeds but `listen()` fails with WinError 10013, and `uvicorn`
crashes in `socketpair()` during event-loop init — so no FastAPI,
Express, or Next.js server can run here. This re-confirms the sandbox
limit documented since Phase 7 with a new direct probe. Startup-log
review and all live health checks are therefore BLOCKED; the documented
commands (FastAPI :8000, Express :4000, Next :3000) were re-verified by
inspection against `routes.ts` (`/api/health`, `/messages*`, `/me`,
`/predict`) and remain correct. Ports and configuration were not changed.

## 4. Manual browser workflow — BLOCKED

No browser or live server exists in this sandbox, so every item below is
BLOCKED as a live test. Automation coverage that *does* exist is noted;
none of it is claimed as a browser pass.

| Area | Live | Automation backstop (mocked, PASS) |
|---|---|---|
| Sign in/out, protected routes | BLOCKED | `requireAuth` token unit tests; route-wiring guards |
| Webcam record → Analyze → prediction + diagnostics | BLOCKED | Client mapping incl. diagnostics; camera unit tests |
| MP4/WebM/MOV upload + invalid/oversized handling | BLOCKED | Upload-gate checks (400/413/422); genuine-WebM parity |
| Edit word, Append, append-once | BLOCKED | Composer/append state tests |
| Save → history → delete | BLOCKED | Save/list/delete mapping + duplicate-guard tests |
| Two-account isolation (A/B) | BLOCKED | Backend A/B ownership suite (create/list/404/delete, spoof rejection) |
| Failure injection (service down, bad token, save failure) | BLOCKED | Timeout/unavailable/error-mapping tests; safe-message assertions |

Manual procedure for an unrestricted machine: run Phase 7 script C from
`LOCAL_TESTING_REPORT.md`, extended with: (a) confirm the diagnostics
block renders under the confidence bar (runner-up, margin, threshold
verdict, experimental note); (b) as two accounts, save → history →
cross-account read/delete denial → delete-own; (c) stop FastAPI mid-run
to confirm the Express 503 path in the UI. Use a dedicated test account
and `TEST-`-prefixed texts — the single shared Firebase project
(`rangkai-bf6da`) has no staging split.

## 5. Production builds — MIXED

| Check | Result |
|---|---|
| Express `tsc` build (`npm run build`) | PASS — exit 0, zero errors, `dist/index.js` emitted (git-ignored) |
| FastAPI import + startup (`_load_model`, `health`) | PASS — epoch 18, 32 classes, CUDA, `model_loaded: true` |
| Express + Next `tsc --noEmit` | PASS — both clean |
| ESLint over `frontend/my-app/src` | PASS — no errors (benign Pages-directory notice only; Express has no lint gate) |
| `next build` | BLOCKED — third consecutive attempt; 10+ minutes with zero output before termination (same font-fetch stall signature as the two prior tries). Must run on an unrestricted machine. |

Automated suites re-run fresh in this phase: FastAPI 40/40, Express
vitest 66/66 (4 files), frontend vitest 32/32 (4 files).

## 6. Remaining blockers

1. Live three-service stack + browser click-through (spec §4–§5) —
   needs an unrestricted machine; procedure in §4 above.
2. `next build` — same machine.
3. Empirical unseen-signer evaluation — needs consented recordings
   (Phase 7.8 protocol ready).
4. No root/service READMEs — startup knowledge lives only in reports.
5. Single shared Firebase project — isolate test data by convention.

## 7. Verdict

Code, contracts, builds (except `next build`), and automated coverage
are verified green with zero new defects; the application is still
**NOT READY for release** until blockers 1–2 pass on a real machine.
No model, data, threshold, runtime, or evaluation changes were made; no
deployment, commit, or push was performed.
