# SAVORA
SAVORA is an interactive AI stories app where users explore story worlds, talk with characters, and shape what happens next.

## Project status
The current browser app is an interactive AI stories prototype with sample story worlds and character conversations. Supabase authentication and admin tools are present. Real AI responses require a configured provider; payment checkout and coin-credit flows require provider setup and end-to-end testing.

## Payment foundation
See [PAYMENTS_SETUP.md](PAYMENTS_SETUP.md). Razorpay order creation and signed webhook processing are scaffolded under `supabase/functions`; the SQL migration must be applied and provider secrets configured before checkout can run. No live payments are enabled by this commit.
