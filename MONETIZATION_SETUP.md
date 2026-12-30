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
2. Deploy the Edge Functions `create-subscription-order` and `verify-subscription-payment` from the matching folders.
3. Set function secrets in Supabase: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`. Use Razorpay test keys first. Keep secrets out of GitHub.
4. In Razorpay, configure the webhook only after deploying a webhook handler. For the initial integration, the browser return is verified server-side by the verification function; never trust a client-side success callback alone.
5. Add the Razorpay Checkout script to the site and call the two Edge Functions from the signed-in checkout flow. Activate Premium only after the verification function returns success.
6. Add server-side premium checks to episode playback / media delivery. Hiding a button in JavaScript is not access control; private video objects or signed URLs must be issued only after checking an active subscription.
7. Before live payments: complete the payment provider's KYC/business requirements, configure refund/support details, privacy/terms pages, cancellation process and applicable Indian tax/compliance requirements. An adult/guardian should handle provider onboarding and financial accounts if the account holder is under 18.

## Important current limitation
The current SAVORA app uses sample drama data and test video clips in `app.js`. This branch adds the secure database and payment-function foundation, but it does not yet make checkout live or protect real episode files. Do not accept real customer payments until the remaining frontend integration, premium media authorization, webhook/refund handling and end-to-end test payments are completed.
