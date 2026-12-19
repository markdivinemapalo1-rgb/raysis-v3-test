# Raysis V3 Independent Technical Review

Review date: 2026-12-19  
Repository: markdivinemapalo1-rgb/raysis-v3-test  
Branch reviewed: main

## Scope

Static review of the current V3 staging HTML/JavaScript, GitHub Pages deployment workflow, Supabase core and retail migrations, CEO administration Edge Function, and existing test/deployment notes. No live database writes, payments, user changes, or production operations were performed.

## Changes made during this review

- Added a cloud-backed **Payment receipts PDF** action to sales rows when a cloud-confirmed sale has recorded payments.
- The PDF includes one page per recorded payment, a stable receipt reference derived from branch and payment ID, payment date, amount, method, payment reference, sale and invoice references, cumulative amount received, and remaining balance.
- Corrected the audit page description to say it displays cloud-backed audit records.
- Corrected the footer branding from V2 prototype to V3 staging.
- CEO header remains **CEO • All branches**.

## Findings

### Confirmed by user-run tests
- Chinsali staff could see the Chinsali test sale.
- Mansa staff could not see that Chinsali sale.
- CEO could see both branches and combined branch performance.
- Staff menus did not expose User Administration.
- A Chinsali sale INSERT was present in public.audit_logs with actor ID, branch, record ID and row image.

### Static code review observations
- The GitHub Pages workflow injects only a staging Supabase URL and publishable key from repository secrets and validates the expected staging project host.
- The service-role key is used only by the CEO Edge Function; it is not embedded in index.html.
- CEO administration checks the bearer token with Supabase Auth and checks the caller's profile role before actions.
- The CEO Edge Function explicitly prevents the caller from disabling or enabling their own account.
- Additional payments use a SECURITY DEFINER RPC, lock the sale row, enforce branch ownership, reject amounts above the outstanding balance, and use an idempotency UUID.
- The core migration defines audit triggers for sales, quotations, payments, invoices, delivery notes, stock movements and correction requests.
- The retail migration is a foundation for catalogue, serialized handsets and accessory stock; it explicitly leaves retail sales, purchasing, transfers, warranty and repairs for later stages.

## Important limitations / not yet verified

- The new payment receipt PDF has not yet been exercised in a browser with an actual recorded payment. It should be tested on a dedicated test transaction before production use.
- GitHub Pages deployment success does not execute SQL migrations. The V3 setup note says the active V3 migrations must be applied manually to the dedicated staging Supabase project.
- Static review cannot prove live RLS behavior for every table or RPC. Direct backend authorization tests remain required.
- The JSON backup is a data snapshot, not a full Supabase database backup or restore.
- Offline payment recording is not supported by the current payment flow; additional payments require an online cloud session.
- Full cross-device, offline retry, restoration, and production regression tests still require user-operated browser/device checks.
- The core SQL is a fresh-install V3 bootstrap and must not be run against the V2 production database.

## Recommended remaining work

1. Wait for the latest GitHub Pages workflow to complete successfully, then verify the new Payment receipts PDF button appears after a payment is recorded.
2. Test a payment on a dedicated staging-only sale and inspect the corresponding payments and audit_logs rows.
3. Test direct backend calls as branch users against CEO-only functions and cross-branch records.
4. Review and execute the active V3 migrations only after confirming the Supabase project ref is the dedicated staging project.
5. Test quotation conversion, stock, expenses/cashbook, corrections, reports, offline sync and backup behavior.
6. Complete a final regression and security review before any production migration or launch.

## Safety boundary

No production records, existing user accounts, V2 code, or live financial records were modified by this review.

### Follow-up fix (2026-12-19)

- Updated `downloadSaleDocument()` to recover a requested sale from the authenticated staging Supabase `sales` table when the in-memory list no longer contains it. The recovered row is mapped into the same document data shape and cached locally for subsequent actions.
- Replaced the generic missing-transaction alert with a more useful message, and report cloud retrieval errors explicitly.
- Commit: `c88f941a141a63622617dc3ed384386a9a1d3ae9`.
- This is a code-level recovery path only; it still requires the staging deployment and browser test with a known sale before being marked verified.


### Retail stock adjustment improvement (2026-12-19)

- Added an **Adjust** action to accessory stock rows in the V3 retail foundation.
- CEO users can adjust either branch; branch users are restricted in the UI to their own branch. The database RPC remains the authoritative branch authorization check.
- Adjustments require a non-zero whole-number quantity change, a reference, optional notes, and confirmation before removing stock.
- The existing `raysis_adjust_retail_accessory_stock` SECURITY DEFINER RPC applies the change and writes a `retail_stock_movements` record; the UI reloads the stock list after success.
- Commit: `20a2b0bc87298cd8f54b799280fe031a91ecbc6c`.
- This is a code change only. It has not yet been browser-tested against staging; the retail migration must already be applied for the feature to work.


### Retail stock movement history (2026-12-19)

- Added a recent stock movement panel to the Retail & Phones page.
- The panel reads the latest 50 rows from `retail_stock_movements`, showing timestamp, product, branch, movement type, quantity change, resulting quantity, and reference.
- Added a refresh action that reloads the retail datasets.
- Commit: `c190aa07f607182ba736de9e796e79ee6c7969f4`.
- Code-only change; requires the V3 retail migration and browser verification.


## Retail supplier stock receiving

- Added a branch-scoped **Receive** action to accessory stock lines.
- Receiving requires a positive whole-number quantity, supplier invoice/delivery reference, optional notes and explicit confirmation.
- The action records the movement through `raysis_adjust_retail_accessory_stock` with movement type `purchase`; it does not directly edit stock quantities in the browser.
- Branch authorization and non-negative stock enforcement remain in the database RPC. The movement appears in recent stock history.
- This is a stock receipt record only; supplier master records, purchase orders, cost allocation and supplier balances remain future work.


## Supplier register and accessory purchasing (V3 staging build)

- Added additive staging migration `202612200003_raysis_v3_retail_purchasing.sql` for supplier master records, purchase headers and purchase line items.
- Added `raysis_receive_retail_purchase`, a SECURITY DEFINER transaction that validates the caller's role/branch, validates supplier and active non-phone catalogue items, writes the purchase and line items, and records each stock increase through the existing stock movement RPC. Purchase header and stock receipt commit or roll back together.
- Added the retail UI supplier register (CEO-managed), branch-scoped purchase receiving form, and recent purchase list.
- Migration is committed but has **not** been applied to Supabase staging by this code deployment. Apply it only to project `ltudsfdtaruxsrmgrpaw` after reviewing the SQL; the website workflow deploys frontend code only.
- Current purchase UI records one accessory/electronics product line per purchase submission. Multi-line purchase entry, supplier balances/payables, handset receiving linked to purchase lines, purchase void/reversal and full accounting integration remain future work.


### Supplier and purchase UI follow-up

- The retail page now loads active suppliers and recent purchase headers, renders both registers, and offers a CEO-only supplier form.
- Branch users can submit accessory/electronics purchase receipts only for their assigned branch; the database RPC is the authoritative permission check.
- Purchase entry currently accepts one product line per submission. No supplier balances or payable ledger are created.


## Serialized handset purchasing

- Added staging migration `202612200004_raysis_v3_handset_purchasing.sql` to link handset records to supplier purchase headers and purchase lines.
- Added `raysis_receive_retail_handset_purchase`, which validates role/branch, supplier, phone catalogue product, price values and identifier presence, then creates one individually identified `retail_devices` row per physical handset within the purchase transaction. Each handset is linked to its supplier and purchase; the purchase line links back to the device.
- Added a handset receiving UI with one row per physical phone, IMEI 1/2, manufacturer serial, purchase cost and selling price.
- IMEI/serial uniqueness remains enforced by the existing device identifier trigger and unique indexes. Do not apply this migration until the preceding retail purchasing migration has been applied to V3 staging.
- This is receiving/inventory capture only; retail handset sale, device reservation, transfers, warranty and repair workflows remain incomplete.


## Accessory branch transfers

- Added staging migration `202612200005_raysis_v3_retail_transfers.sql` with transfer headers, branch-scoped reads, dispatch and receipt RPCs, and audit trigger.
- Dispatch deducts source stock using the existing stock movement RPC and leaves the transfer in `dispatched` state. Destination receipt adds stock and changes status to `received`; both actions are database-authorized and transactional.
- Added UI for dispatching accessory/electronics transfers and confirming receipt at the destination branch. Branch users can dispatch only from their own branch and receive only into their own branch; CEO can manage both.
- This does not yet transfer serialized handsets. Transfer migration depends on the retail purchasing and retail foundation migrations having been applied first.


## Retail sales, handset warranty and repair register

- Added staging migration `202612200006_raysis_v3_retail_sales_warranty_repairs.sql`.
- `raysis_create_retail_sale` creates a standard Raysis `public.sales` record, preserves the retail line items, links serialized handset sales to `sale_id`, marks devices Sold, and deducts accessory stock using the audited stock movement RPC. Initial payments use the existing sale payment trigger; later balances use the existing additional-payment RPC.
- Sale creation is retry-safe through a required client operation UUID. Branch authorization and stock/device availability checks are enforced in the database function.
- Added branch-scoped repair intake and status updates, repair audit trigger, default 12-month handset warranty calculation, and warranty expiry display.
- Retail sales/repair UI and SQL are committed but not production tested. The migration depends on retail foundation, supplier purchasing, and handset purchasing migrations being applied first to isolated V3 staging. No database migration was applied by the Pages deployment.
- Retail sale UI supports one item per line; serialized handsets are sold individually. Refunds/returns, handset transfers, warranty claims/repair cost accounting and automated warranty notifications remain future work.

- Retail sale UI now persists the operation UUID and exact submitted payload in browser storage before RPC submission; retrying an unchanged sale after a connection interruption reuses the same UUID, preventing duplicate sale/payment records. A changed payload is treated as a new sale.


## Retail returns and serialized handset transfers

- Added staging migration `202612200007_raysis_v3_retail_returns.sql` and return intake/history UI. Return RPC validates original retail sale, branch ownership and remaining quantity; serialized handsets are returned once, while accessory returns cannot exceed quantities sold. Items may be restocked or held for inspection. Restocked accessories create audited stock movements.
- Added staging migration `202612200008_raysis_v3_handset_transfers.sql` and handset dispatch/receipt UI. Dispatch locks an in-stock device and marks it In transfer; destination receipt updates its branch and returns it to In stock. Both operations are branch-authorized and audited.
- Return records do not issue cash refunds or alter original sale/payment totals. Process customer refunds separately through an approved financial workflow. Handset transfers are not tested against a live V3 staging database yet.
