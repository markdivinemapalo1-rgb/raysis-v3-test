# Raysis Printing House Management System — V3 Test

Isolated public test copy of the V3 development branch. This repository is for testing only; it is not connected to production deployment or the live Supabase database.

Before deployment, configure a dedicated Supabase staging project and review the migrations in `supabase/migrations/`. Never put Supabase secret/service-role keys in this repository.


## V3 retail foundation

The test app now includes a first-stage Retail & Electronics workspace for a reusable product catalogue, serialized handset register (IMEI 1, IMEI 2 and manufacturer serial), and branch-level accessory stock. Apply `supabase/migrations/202612190001_raysis_retail_foundation.sql` to the dedicated staging Supabase project before using it. This migration is not approved for production. Retail sales, supplier purchasing, branch transfers, warranty and repairs remain subsequent stages.
