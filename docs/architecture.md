# Architecture
Next.js TypeScript web, Node worker, Postgres, object storage, email provider.
One canonical listing model, three intake routes (direct, consented capture,
partner feed), one moderation/freshness engine. Private capture is separated in
schema and rights status, not just UI. RLS enabled on every hosted table and
tested; service key server-only. Commute precomputed listing x campus; PTV GTFS
CC BY 4.0 with attribution in Phase 2. See PERCH_BUILD_PLAN in workspace.
