# Customer email notifications

The migration creates an email outbox and queues customer emails for:
- New orders and order status changes.
- Every wallet ledger transaction, including debits and credits.
- Deposit approval or rejection.
- Replies from store admins to customer support tickets.

## Required Supabase setup

1. Apply `supabase/migrations/20261221120000_customer_email_notifications.sql`.
2. Deploy the Edge Function `send-customer-email`.
3. In Supabase Edge Function secrets, set:
   - `RESEND_API_KEY`: Resend API key.
   - `HAMO_EMAIL_FROM`: verified sender, e.g. `HAMO STORE <notifications@your-verified-domain.com>`.
   - `HAMO_EMAIL_WEBHOOK_SECRET`: a long random secret.
   Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.
4. In Supabase Database Webhooks, create an INSERT webhook on `public.store_email_outbox` targeting:
   `https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-customer-email`
   Add header `x-hamo-webhook-secret` with the same `HAMO_EMAIL_WEBHOOK_SECRET` value.
5. Verify the sender domain in Resend before sending real customer mail. Use a test customer first.

The function reads recipient addresses from Supabase Auth server-side. No email addresses, provider keys, or service-role keys are exposed in the browser. The outbox has no client access. Failed sends are marked failed for review; automatic retries should be configured before production if required.
