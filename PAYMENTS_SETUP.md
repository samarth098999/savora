# SAVORA payment setup

This repository change adds a secure Razorpay + Supabase payment foundation. It does not activate live payments until the owner configures provider credentials and applies the SQL migration.

## 1. Database
Run `supabase/migrations/202612300001_payments.sql` in the Supabase SQL Editor. It creates subscription plans, payment records, subscription entitlements, webhook idempotency records, row-level security, and a service-role-only activation function.

No plan prices are seeded because SAVORA's prices have not been approved. Add plans in Supabase after deciding the price and duration. Keep plans inactive until checkout is ready. The current checkout is a prepaid fixed-duration purchase; it does not implement automatic recurring billing.

## 2. Edge Functions
Deploy:
- `supabase/functions/create-razorpay-order/index.ts`
- `supabase/functions/razorpay-webhook/index.ts`

Set Edge Function secrets (never put these in browser code or Git):
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `APP_ORIGIN` set to the exact production origin (required for checkout CORS)

Configure the Razorpay webhook URL as `https://YOUR_PROJECT_REF.supabase.co/functions/v1/razorpay-webhook` and subscribe to `payment.captured`. Use Razorpay test mode first.

## 3. Frontend integration\nThe customer profile screen now lists active plans and launches Razorpay Checkout. The admin dashboard can create/activate plans and view recent payment records. These screens require the migration, deployed Edge Functions, and configured secrets.\n\n## 4. Checkout integration
Supabase Edge Function gateway settings are committed in `supabase/config.toml`: checkout requires a user JWT and the Razorpay webhook bypasses Supabase JWT verification because it authenticates with Razorpay's HMAC signature.\n\nThe signed-in client invokes `create-razorpay-order` with `{ "plan_id": <active plan id> }`, then opens Razorpay Checkout with the returned `key_id`, `order_id`, `amount`, and `currency`. Treat the browser success callback as display-only: paid access is granted only after the signed webhook is verified and processed server-side.

## 5. Launch checks
- Add at least one reviewed plan and show its price, currency, fixed duration, expiry terms, and owner-approved refund/cancellation policy before payment. The current implementation does not auto-renew.
- Complete Razorpay merchant KYC and bank settlement setup with an eligible adult/business owner where required.
- Configure allowed production origins and Supabase Auth redirect URLs.
- Test success, failed, abandoned, duplicate webhook, wrong signature, and expired-session cases in test mode.
- Have the owner review legal, tax, privacy, consumer and subscription disclosures before accepting real payments.

Do not commit API secrets, service-role keys, live payment credentials, or customer payment data.
