# Perch

Student housing near campus, ranked by true weekly cost and public-transport time.
First segment: Monash Clayton rooms, sublets and lease transfers.

> Phase 0 scaffolding for Eb's review. Not launched. No live listings, no hosted
> database, no live auth backend, no outreach. Seed listings in the web shell are
> clearly labelled illustrative and are separated from production data.

## Run locally
```bash
npm install
npm test
npm run typecheck
npm run build
npm run dev
```
Then open http://localhost:3000

## Layout
- `apps/web` — Next.js TypeScript App Router shell (home, search shell, site details)
- `apps/worker` — job registry stub (ingestion, expiry, alerts, GTFS refresh)
- `packages/core` — true cost, ranking, freshness, risk flags, validation, rights invariant
- `packages/db` — schema, SQL migration, RLS notes, campus seed
- `packages/ingest` — direct/paste/CSV parsers, REAXML stub, fixtures and tests
- `packages/geo` — commute estimate interface (PTV GTFS later, labelled estimate now)
- `packages/email` — alert consent + templates
- `docs/` — architecture, data rights, moderation, runbook, decisions, CI

## Honest limits
Perch name/logo are working assets, not trademark/domain cleared. Hero image to be
bought at commercial launch. CI workflow file is intentionally not in this
snapshot; see `docs/CI.md` for the exact `ci.yml` to add directly.
