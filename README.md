# SAVORA
SAVORA – Premium short-drama streaming platform.

## Project status
The current browser app is a front-end prototype with sample catalogue/playback content. Supabase authentication and admin CRUD are present. Real production streaming, subscription checkout, entitlements, moderation, and operational launch checks still require setup and testing.

## Payment foundation
See [PAYMENTS_SETUP.md](PAYMENTS_SETUP.md). Razorpay order creation and signed webhook processing are scaffolded under `supabase/functions`; the SQL migration must be applied and provider secrets configured before checkout can run. No live payments are enabled by this commit.
