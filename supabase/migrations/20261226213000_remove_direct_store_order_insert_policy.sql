-- Align the repository with production (verified 2026-12-26).
-- Production has no INSERT policy on public.store_orders: direct inserts by
-- authenticated customers are rejected by RLS, and orders are created only
-- through the create_store_order_with_coupon RPC, which checks the wallet.
-- Migrations 001 and 009 created the policy below; dropping it here keeps a
-- fresh database built from this repository from reopening direct inserts.
-- On production this is a no-op because the policy is already absent.
drop policy if exists "Customers can create their own store orders"
  on public.store_orders;
