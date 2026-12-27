# Runbook (Phase 1 local)
Run: npm install; npm test; npm run typecheck; npm run build; npm run dev.
Loop check: post at /post, approve at /moderate, find it at /search, shortlist
and compare at /shortlist, wanted board at /wanted, relay capture at /capture.
Dev store: apps/web/.perch-dev/store.json (delete to reset). Set
PERCH_PRODUCTION_MODE=1 to force illustrative seed off.
Incidents later: scam report -> demote listing, preserve audit log, notify Eb;
rights complaint -> hide listing, check provenance/licence; DB/security ->
rotate secrets, check RLS tests, restore from backup. No launch without backup
restore test, privacy/terms approval, moderator auth, and Eb merge/publish approval.
