# Raysis V3 test deployment

This repository is an isolated test build. It must use a separate Supabase staging project.

## Required GitHub repository secrets

Add these under Settings → Secrets and variables → Actions → New repository secret:

- `SUPABASE_STAGING_URL`: URL of the separate staging Supabase project.
- `SUPABASE_STAGING_PUBLISHABLE_KEY`: that staging project's publishable/anon key.

The deployment workflow deliberately fails if either secret is missing. It injects these values into the static app at build time. Do not add a service-role key or production project URL/key.

## Enable GitHub Pages

In Settings → Pages, set Build and deployment source to **GitHub Actions**. The workflow deploys on pushes to `main` once the two staging secrets exist.

## Test scope and current limitations

The current V3 codebase contains the V2 printing workflow, authentication, branch handling, quotations, sales/payments and audit/reconciliation code. The retail/electronics specification is currently a design baseline; the repository does not yet contain the retail catalogue/device/IMEI/accessory/purchase/transfer/warranty implementation or its database migrations. Do not mark retail as tested or deploy it as a working module yet.

## Safe test sequence

1. Create a separate Supabase staging project; do not use the live Raysis project.
2. Apply reviewed migrations to staging only, in timestamp order.
3. Create staging CEO and Mansa/Chinsali branch test accounts.
4. Test login/logout, branch isolation, quotations, sales, payments, offline sync and audit/reconciliation.
5. Build the retail modules and staging migrations, then test IMEI uniqueness, stock movement, transfers, warranty and sales before calling retail complete.
