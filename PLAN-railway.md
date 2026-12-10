# Railway Deployment Plan (PARKED — local work first)

Status: parked. Do not implement until the user explicitly asks.
Last updated: 2026-12-10 session.

## Goal

Deploy Rangkai to Railway: Next.js frontend, Express API, and (later) FastAPI
inference service, keeping Firebase usage on the Spark plan (Firestore only,
no Firebase hosting).

## Services (one per folder)

| Service | Root directory | Build | Start |
|---|---|---|---|
| `rangkai-web` | `frontend/my-app` | `npm ci && npm run build` | `npm run start` |
| `rangkai-api` | `backend/expressjs` | `npm ci && npm run build` | `npm run start` |
| `rangkai-ai` (later) | `backend/fastapi` | TBD (pip install) | TBD (uvicorn) |

Existing `build`/`start` scripts are reused; no new scripts expected.

## Configuration notes (to verify at implementation time)

- Railway injects `PORT`; all services already honor `process.env.PORT`
  (Express defaults to 4000, FastAPI to follow the same pattern).
- Express CORS origin must change from `http://localhost:3000` to the
  deployed web URL via env var.
- Next.js needs the deployed API base URL via env var (no hardcoded
  `localhost:4000` in fetch calls).
- Firestore credentials on Railway: set `GOOGLE_APPLICATION_CREDENTIALS`
  content via Railway env vars (exact file-vs-inline approach TBD).
- FastAPI service waits until the inference endpoint exists.

## Suggested order

1. Deploy `rangkai-api` first, verify `/api/health`.
2. Deploy `rangkai-web` pointed at the API URL.
3. Add `rangkai-ai` once `/predict` exists, wire Express → FastAPI URL.

## Open questions (answer when unparking)

- Railway project/service names and region.
- Whether preview environments per PR are wanted.
- Exact Railway config format to commit (`railway.json` vs dashboard-only).

## Sources to check when unparking

- Railway docs for monorepo service roots, `railway.json` schema, and
  environment variable handling (not yet inspected — verify before writing
  config).
