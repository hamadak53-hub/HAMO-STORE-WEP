# Production state snapshot — 26 December 2026

Read-only verification of the live HAMO STORE systems. No customer rows or
secret values were read. This file records what production actually runs so
the repository can be aligned with it step by step.

## Supabase

- Project `hamo-store`, region eu-west-2, status `ACTIVE_HEALTHY`.
- 29 tables/views in the `public` schema; RLS enabled on all except
  `public_provider_service_catalog` (a public catalog view).
- 43 RLS policies and 56 functions in `public`.
- 13 active Edge Functions: paymob-create-intention, paymob-webhook,
  manage-store-staff, drd3m-catalog, drd3m-order-gateway, drd3m-cron,
  reseller-api, reseller-management, send-admin-web-push,
  send-customer-email, smooth-endpoint, update-binance-p2p and
  wallet-notification-ingest. Five run with `verify_jwt=false`
  (paymob-webhook, reseller-api, send-admin-web-push, send-customer-email,
  wallet-notification-ingest); their internal authentication still needs
  review.
- `store_orders` has three policies in production (customer read, admin
  read, admin update) and **no INSERT policy**, so direct inserts by
  authenticated customers are rejected by RLS. Orders are created through
  the `create_store_order_with_coupon` RPC, which locks the user row,
  computes the wallet balance from transactions and checks supplier limits.
  The RPC exists in two overloads (7 and 8 parameters); whether the older
  one is still callable is not yet confirmed.
- A `claim_store_provider_submission` function and a
  `store_provider_submission_guard` table exist, suggesting the atomic
  supplier-submission claim may already be implemented; not yet confirmed.

## Render

- 7 services. `hamo-store-static` and `rona-turk-store` serve this
  repository from `main`; `hamo-store-api` runs from the
  `feature/multi-provider` branch, not `main`.
- The Telegram bot runs as the `TikTok.coins.H-1` background worker.
- `hamo-store-preview` and `hamo-store-web` are suspended.

## Known gaps between production and this repository

- Migrations 001 and 009 create a direct-insert policy on `store_orders`
  that production does not have; applying the repository as-is would reopen
  direct inserts. The migration in this change drops that policy.
- Only 4 of the 13 active Edge Functions are in this repository
  (reseller-api, reseller-management, send-admin-web-push,
  update-binance-p2p). Missing: paymob-create-intention, paymob-webhook,
  manage-store-staff, drd3m-order-gateway, drd3m-catalog, drd3m-cron,
  send-customer-email, smooth-endpoint, wallet-notification-ingest.
- Whether the 24 migrations fully represent the 29 tables and 56 live
  functions needs a definition-by-definition comparison.
- The production API service deploys from `feature/multi-provider`, so
  `main` alone does not describe what is running.

## Not yet verified

- A restorable Supabase backup and bot database backup.
- The supplier-submission claim definition and its coverage of all paths.
- The older `create_store_order_with_coupon` overload's callability.
- Internal authentication of the `verify_jwt=false` functions.
