# Perch

Student housing near campus, ranked by true weekly cost and public-transport time.
First segment: Monash Clayton rooms, sublets and lease transfers.

> Phase 1 direct MVP (local dev loop) for Eb's review. Not launched, not deployed.
> No hosted database, accounts, email sending, payments or outreach. Persistence
> is a labelled dev JSON file behind a repository interface; production Postgres
> schema/RLS lives in `packages/db/migrations`. Illustrative seed is quarantined:
> off by default in search, forced off with `PERCH_PRODUCTION_MODE=1`.

## Run locally
```bash
npm install
npm test
npm run lint          # ESLint flat config, zero warnings
npm run typecheck
npm run check:migrations
npm run build
PERCH_ALLOW_DEV_MODERATION=1 npm run dev   # local loop only: enables unauthenticated /moderate
```
Then open http://localhost:3000 — try the loop: Post a listing → /moderate
approve → /search finds it → shortlist/compare → report/reconfirm/expire.
Dev data lands in `apps/web/.perch-dev/store.json` (gitignored).

## What works in Phase 1
- Post: room/sublet/lease transfer/studio/whole/homestay, suburb, rent, bills
  included or estimate, bond, availability, lease, bed/bath, optional household
  count/age/gender, right-to-list declaration, sublet consent status,
  relay-only contact, photo placeholder/upload interface (names only, no image
  bytes stored), validation, preview, submit to moderation.
- Moderation queue: listings AND room-wanted posts held for approval
  (approve/reject/request changes/remove), risk flags, duplicate check,
  expiry/reconfirm, reports on listings/wanted (3 demote), audit log.
  Contact details in public text are rejected; contact details in relay
  enquiry bodies and report reasons are scrubbed before storage. Enquiry
  rate limits are per listing+key and per key.
- Search approved listings: campus/suburb/type/max true cost/available-by/
  lease/household filters, true-cost + PT-estimate ranking, click-expand lift
  cards, household box, shortlist + compare (max 4, localStorage), room-wanted
  board with match counts. PT times come from a GTFS-shaped fixture timetable
  for the Clayton corridors (walk + wait=headway/2 capped + ride, labelled
  estimate, not PTV data) in `packages/geo`.
- Consented relay: paste your own text/link, parse preview, rights attestation;
  private_capture cannot publish until the rights holder confirms and
  moderation approves. Expiry 7 days rooms/sublets, 14 days others; single-use
  reconfirm tokens (hashed at rest).
- Trust: report flow, scam warnings, no payments, no public emails/phones,
  draft privacy/terms (not legal advice), rate-limit/abuse stubs.
- Readiness code (no accounts/hosting): env validation that fails loud in
  production mode (names only in `.env.example`), session/role guard helpers
  (`apps/web/lib/auth.ts`), repository adapters — dev JSON + memory + a
  Postgres stub that throws not-configured (`apps/web/lib/repository.ts`) —
  and a migration checker (`npm run check:migrations`) validating order,
  RLS enablement and the private-capture invariant.
- Tests: API-level integration tests drive the real route handlers
  (post→moderate→search, private capture cannot publish, wanted moderation,
  enquiry scrub/rate-limit, shortlist/compare). Playwright deliberately not
  added (browser download + no CI browser step); rendering is checked with
  `scripts/screenshots.mjs` (system Chrome over CDP, zero dependencies).

## Layout
- `apps/web` — Next.js App Router site, API routes, store + repository
  adapters + auth/env readiness (`lib/`)
- `apps/worker` — job registry stub (expiry/alerts/GTFS later)
- `packages/core` — true cost, ranking, validation, risk, duplicates, search, wanted
- `packages/db` — Postgres schema/migrations/RLS, campus seed
- `packages/ingest` — direct/paste relay parsers (never scrapes, never fetches links)
- `packages/geo` — GTFS-ready commute model + fixture Clayton corridors
  (real PTV GTFS, CC BY 4.0 with attribution, replaces the fixture later)
- `packages/email` — alert consent + templates
- `docs/` — architecture, data rights, moderation, runbook, decisions, CI

## Honest limits
No auth provider (moderation + rights-confirmation are disabled unless PERCH_ALLOW_DEV_MODERATION=1 locally, always off in production mode; role guards exist but no accounts), no hosted DB/storage/email (Postgres adapter is a throwing stub), PT times are
fixture-timetable estimates not PTV GTFS, photos are placeholders, shortlist is per-device, rate-limit keys are spoofable stubs.
Perch name/logo are working assets, not trademark/domain cleared. Hero image to
be bought at commercial launch. `.github/workflows/ci.yml` is Eb's file on main
and is never overwritten by agent snapshots.
