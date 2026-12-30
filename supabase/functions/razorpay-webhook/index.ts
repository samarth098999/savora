import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function toHex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return toHex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message)));
}
function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("RAZORPAY_WEBHOOK_SECRET");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !url || !serviceKey) return new Response("Webhook not configured", { status: 503 });

  const raw = await req.text();
  const signature = req.headers.get("x-razorpay-signature") ?? "";
  const eventId = req.headers.get("x-razorpay-event-id") ?? "";
  if (!signature || !eventId || !safeEqual(await hmac(secret, raw), signature)) {
    return new Response("Invalid signature", { status: 400 });
  }

  try {
    const event = JSON.parse(raw);
    if (event.event !== "payment.captured") return new Response("Event ignored", { status: 200 });
    const payment = event.payload?.payment?.entity;
    if (!payment?.order_id || !payment?.id || payment.status !== "captured" || !Number.isSafeInteger(payment.amount) || typeof payment.currency !== "string") {
      return new Response("Invalid payment payload", { status: 400 });
    }
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { error } = await admin.rpc("savora_activate_subscription", {
      p_order_id: payment.order_id,
      p_payment_id: payment.id,
      p_event_id: eventId,
      p_event_type: event.event,
      p_amount: payment.amount,
      p_currency: payment.currency,
    });
    if (error) {
      console.error("Subscription activation failed", error.message);
      return new Response("Could not process payment event", { status: 500 });
    }
    return new Response("ok", { status: 200 });
  } catch {
    return new Response("Invalid webhook body", { status: 400 });
  }
});
