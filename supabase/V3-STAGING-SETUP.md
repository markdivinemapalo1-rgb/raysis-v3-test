# Raysis V3 staging database setup

**Target project:** `raysis-v3-staging` only  
**Project ref:** `ltudsfdtaruxsrmgrpaw`

## Safety

- This is a fresh-install V3 staging bootstrap. Do not run it against Raysis V2 production.
- The V2 migrations are retained under `supabase/archive-v2-migrations/` for reference and are intentionally outside the active migration folder.
- Do not run any archived V2 SQL against the empty V3 staging project.
- Review the SQL and confirm the Supabase dashboard project ref before execution.

## Active V3 migration order

1. `supabase/migrations/202612200001_raysis_v3_core_bootstrap.sql`
2. `supabase/migrations/202612200002_raysis_v3_retail_foundation.sql`

For the initial staging setup, execute these two files in this order in the SQL Editor of the dedicated V3 staging project. Do not execute the archived V2 files. Do not run the retail migration before the core migration.

## CEO user administration Edge Function

The web app calls `ceo-user-admin` for CEO-only user listing, creation, and enable/disable actions. Deploy `supabase/functions/ceo-user-admin/index.ts` to the V3 staging project and configure the function's `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` secrets there. The service-role key must remain a server-side function secret and must never be placed in the website, GitHub Pages, or a publishable-key secret.

## Current verification status

- GitHub Pages deployment checks the configured staging URL host and publishable-key placeholder replacement.
- GitHub Actions deployment does not execute database SQL.
- The SQL files have been reviewed and ordered in the repository, but have **not** been executed or database-tested yet.
- The V3 website still contains the existing V2-style application UI; a successful Pages deployment does not certify every database feature.
