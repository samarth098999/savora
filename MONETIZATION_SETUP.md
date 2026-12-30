# SAVORA monetization setup (GitHub Pages + Supabase + Razorpay)

## Proposed launch plans
- Monthly: ₹99 / 30 days
- Quarterly: ₹249 / 90 days
- Yearly: ₹799 / 365 days

These are configurable launch prices, not a claim that payment processing is live.

## Architecture
GitHub Pages is the static frontend. Supabase Auth identifies users; Supabase Postgres stores plans, orders and subscriptions; Supabase Edge Functions create Razorpay orders and verify signatures; Razorpay processes checkout. Never expose the Razorpay secret or Supabase service-role key in browser code.

## Setup order
1. In the Supabase project connected to SAVORA, open SQL Editor and run `supabase/migrations/202612300001_monetization.sql`.
2. Deploy the Edge Functions `create-subscription-order`, `verify-subscription-payment`, and `razorpay-webhook` from the matching folders. For example, with the Supabase CLI linked to this project: `supabase functions deploy create-subscription-order`, `supabase functions deploy verify-subscription-payment`, and `supabase functions deploy razorpay-webhook`.
3. Set function secrets in Supabase: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Use Razorpay test keys first. Keep secrets out of GitHub.
4. In Razorpay test mode, configure a webhook URL pointing to the deployed `razorpay-webhook` Edge Function and subscribe to `payment.captured`. Use the same webhook secret in Supabase function secrets. Browser return and webhook both call the same idempotent database finalizer.
5. The subscription page and checkout UI are included in `billing.js`; it is linked from Profile. The admin dashboard has a Payments & Revenue view. The checkout invokes the two payment functions and activates Premium only after server verification.
6. Add server-side premium checks to episode playback / media delivery. Hiding a button in JavaScript is not access control; private video objects or signed URLs must be issued only after checking an active subscription.
7. Before live payments: complete the payment provider's KYC/business requirements, configure refund/support details, privacy/terms pages, cancellation process and applicable Indian tax/compliance requirements. An adult/guardian should handle provider onboarding and financial accounts if the account holder is under 18.

## Important current limitation
The current SAVORA app uses sample drama data and test video clips in `app.js`. This branch adds the secure database and payment-function foundation, but it does not yet make checkout live or protect real episode files. Do not accept real customer payments until the remaining frontend integration, premium media authorization, webhook/refund handling and end-to-end test payments are completed.
