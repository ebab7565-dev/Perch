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
npm run typecheck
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
- Moderation queue: approve/reject/request changes/remove, risk flags,
  duplicate check, expiry/reconfirm, reports (3 demote), audit log.
- Search approved listings: campus/suburb/type/max true cost/available-by/
  lease/household filters, true-cost + PT-estimate ranking, click-expand lift
  cards, household box, shortlist + compare (max 4, localStorage), room-wanted
  board with match counts.
- Consented relay: paste your own text/link, parse preview, rights attestation;
  private_capture cannot publish until the rights holder confirms and
  moderation approves. Expiry 7 days rooms/sublets, 14 days others; single-use
  reconfirm tokens (hashed at rest).
- Trust: report flow, scam warnings, no payments, no public emails/phones,
  draft privacy/terms (not legal advice), rate-limit/abuse stubs.

## Layout
- `apps/web` — Next.js App Router site, API routes, dev repository (`lib/store.ts`)
- `apps/worker` — job registry stub (expiry/alerts/GTFS later)
- `packages/core` — true cost, ranking, validation, risk, duplicates, search, wanted
- `packages/db` — Postgres schema/migrations/RLS, campus seed
- `packages/ingest` — direct/paste relay parsers (never scrapes, never fetches links)
- `packages/geo` — commute estimate interface (PTV GTFS later, labelled estimate now)
- `packages/email` — alert consent + templates
- `docs/` — architecture, data rights, moderation, runbook, decisions, CI

## Honest limits
No auth (moderation + rights-confirmation are disabled unless PERCH_ALLOW_DEV_MODERATION=1 locally, always off in production mode), no hosted DB/storage/email, PT times are
suburb estimates not PTV GTFS, photos are placeholders, shortlist is per-device.
Perch name/logo are working assets, not trademark/domain cleared. Hero image to
be bought at commercial launch. `.github/workflows/ci.yml` is Eb's file on main
and is never overwritten by agent snapshots.
