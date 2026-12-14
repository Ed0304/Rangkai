# Phase 7.5 Report — Private Message Ownership and History

## Files changed

Backend (`backend/expressjs/src/`):
- `services/messages.ts` — `ownerUid` on `Message`; UID-scoped
  create/list/get/delete; ownerless records read as not-found.
- `routes.ts` — `requireAuth` on all four message routes; UID threaded
  from the verified token only.
- `services/messages.test.ts` — rewritten: validation + A/B ownership,
  spoof rejection, legacy denial.
- `middleware/requireAuth.test.ts`, `routes.auth.test.ts` — new: token
  handling and route-wiring guards.

Frontend (`frontend/my-app/src/`):
- `lib/messages.ts` + `lib/messages.test.ts` — new: authenticated
  save/list/delete client (never sends any UID).
- `components/studio/message-history.tsx` — new: per-account history
  container (keyed by UID) + presentational list with loading/empty/
  error/retry/delete states.
- `components/studio/message-composer.tsx` — Save button with
  idle/saving/saved/error/signed-out states.
- `components/studio/studio-view.tsx` — save flow with duplicate guard,
  history mounting, no other behavior changes.
- `lib/studio-strings.ts` — `messages` section (EN + ID).

No model, checkpoint, dataset, split, evaluation, FastAPI, or Firebase
project changes. No user data created, modified, or deleted.

## Updated message API contract

All endpoints require `Authorization: Bearer <Firebase ID token>`
(401 otherwise). Owner UID is derived server-side; `ownerUid`/`uid` in
bodies are ignored.

- `POST /api/messages` `{text, predictions?}` → 201 `Message`
  (now includes `ownerUid`).
- `GET /api/messages?limit=` → `Message[]`, caller's own, newest first.
- `GET /api/messages/:id` → `Message`, or 404 when missing, foreign, or
  ownerless (no existence oracle).
- `DELETE /api/messages/:id` → 204, same ownership rule.
- No update endpoint exists (unchanged); nothing to secure there.

## Firestore schema changes

`messages/{id}` gains `ownerUid: string` (authoritative, server-stamped).
Reads use a single-field `where("ownerUid", "==", uid)` query with
in-memory newest-first sort, so no composite-index deployment is needed.
No schema rewrite; no backfill performed.

## Authentication and ownership enforcement

- `requireAuth` unchanged in behavior, now covered by unit tests (missing/
  malformed/invalid/valid token).
- Route-wiring test asserts `requireAuth` guards POST/GET/GET:id/DELETE
  on `/messages` plus POST `/predict` by middleware reference.
- Spoofed or missing UIDs can never escalate: create stamps the token UID,
  reads filter by it, and mismatches 404.

## Frontend save/history implementation

Studio flow: compose → Save (disabled while saving, when empty, when
logged out, or when text matches the last saved snapshot — repeated
clicks cannot duplicate records) → saved confirmation → history refreshes.
History loads on login inside a UID-keyed container, so no list ever
flashes across accounts; each row offers confirm-then-delete. All
loading/empty/error/retry states implemented in both locales.

## User A/User B test results

Backend suite: 54/54 pass, including: A creates with A's UID; body-spoofed
UID ignored; list query filtered by UID; A reads own record while B gets
404; B's delete rejected with no write while A's succeeds; ownerless
records 404 for both. Frontend suite: 22/22 pass, including save/list/
delete mapping, bearer headers, no-UID body assertion, and error mapping.
`tsc` and `eslint` clean on both sides.

## Legacy-data migration status

Read-only inspection of Firestore `messages` (field names only, no
content): **0 documents** — the collection is empty, so no legacy records
exist, no ownership is ambiguous, and no migration is necessary. Standing
proposal if ownerless documents ever appear: keep deny-by-default (404 for
everyone) and backfill only with explicit, evidenced owner mapping —
never auto-assign to whoever reads first.

## Regression results

- Auth, registration/login, profile, Studio prediction, FastAPI inference:
  untouched code paths; prediction + message unit suites green.
- `/me`, placeholder profile/register routes: unchanged.
- Existing message validation preserved; only additive `ownerUid` output.

## Outstanding issues

- Live browser + Firestore round-trip still needs the Phase 7 manual
  script on an unrestricted machine (save → history → delete as two
  accounts to confirm isolation visually).
- `next build` likewise still pending on your machine.
- Per-user history pagination beyond the 100-item cap is future work.
