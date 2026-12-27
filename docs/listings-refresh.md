# Listings: real, continually updated, accurate (staging demonstration)

Eb priority (2026-12-27): get real listings online first, continually
updated and accurate, truly functional demonstration on private staging.
Proper sustainable methodology before public launch.

## How listings get in now
1. Individual public pages are read one by one (Flatmates, Gumtree,
   portals, providers, university boards). Factual observations only:
   suburb, price, type, availability, bills/bond if shown, source link,
   checked-at timestamp, confidence. Original Perch summaries; licensed
   suburb photography labelled illustrative. No copied photos or copy,
   no bulk scraping, no private-group bypass.
2. Capture imports (paste/CSV/JSON) feed the same observation format:
   `node scripts/refresh-listings.mjs <file.json|file.csv>` merges into
   `apps/web/app/observations.json`, dedupes by source URL (newest check
   wins), logs price/availability changes to `refresh-log.json`, drops
   observations not rechecked within 21 days.
3. Search enriches every observation: true weekly cost (rent + estimated
   bills), PT estimate, freshness/accuracy label (source, checked date,
   confidence), stale demotion after 7 days, expiry 7 days rooms/sublets
   and 14 days others from last check. View source opens the original.
4. Refresh loop: worker job `listings-refresh` is registered; today the
   recheck itself is a manual/agent research pass plus manual import,
   change log and stale removal — no scheduler fetches sources yet.
   Expiry cliff: rooms/sublets checked 2026-12-27 expire 2027-01-03 and
   the rest 2027-01-10 unless rechecked, so recheck before then.
   Enquiries/payments
   to real posters do not go through Perch yet; View source is the path.

## Honest limits
- Staging only (SSO-private, noindex). Public-source observations are
  excluded in production mode in code.
- Availability is as checked, not live inventory. Cards say so.
- PT times are fixture estimates until real PTV GTFS is loaded.

## Pre-public-launch methodology backlog (must do before public)
- Source registry with per-source terms/rights status, allowed method,
  robots/rate-limit policy, attribution, kill switch; default deny publish.
- Partner feeds/APIs under licence (uhomes/Amber/AHN, REAXML/CSV),
  Domain only with written approved purpose, no REA/Flatmates/Facebook
  scraping. Facebook/forum supply via consented relay + admin/captain
  invites only.
- Rights gate, moderation, invite queue, hosted DB/auth, legal review of
  privacy/terms, trademark/domain clearance, bought hero photography.
