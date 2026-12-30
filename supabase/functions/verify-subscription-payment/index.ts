import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2,"0")).join("");
async function hmac(secret: string, value: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)));
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, secret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const auth = req.headers.get("Authorization");
    if (!auth) return reply({ error: "Sign in first." }, 401);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user } } = await userClient.auth.getUser();
    if (!user) return reply({ error: "Sign in first." }, 401);
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
    if (![razorpay_order_id, razorpay_payment_id, razorpay_signature].every(v => typeof v === "string" && v.length > 0)) return reply({ error: "Payment details are incomplete." }, 400);
    const expected = await hmac(secret, razorpay_order_id + "|" + razorpay_payment_id);
    if (expected.length !== razorpay_signature.length || !crypto.subtle.timingSafeEqual) {
      // Deno Web Crypto does not expose timingSafeEqual; use constant-time byte comparison below.
      const a = new TextEncoder().encode(expected), b = new TextEncoder().encode(razorpay_signature);
      let diff = a.length ^ b.length; for (let i=0;i<Math.min(a.length,b.length);i++) diff |= a[i]^b[i];
      if (diff !== 0) return reply({ error: "Payment signature is invalid." }, 400);
    }
    const admin = createClient(url, service);
    const { data: order, error: orderError } = await admin.from("payment_orders").select("*,subscription_plans(*)").eq("gateway_order_id", razorpay_order_id).eq("user_id", user.id).single();
    if (orderError || !order) return reply({ error: "Payment order not found." }, 404);
    if (order.status === "paid") return reply({ success: true, message: "Subscription already activated." });
    const gatewayRes = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(razorpay_payment_id), {
      headers: { "Authorization": "Basic " + btoa(Deno.env.get("RAZORPAY_KEY_ID")! + ":" + secret) }
    });
    const payment = await gatewayRes.json();
    if (!gatewayRes.ok || payment.order_id !== razorpay_order_id || payment.amount !== order.amount_paise || payment.currency !== order.currency || !["authorized","captured"].includes(payment.status)) return reply({ error: "Payment could not be verified as successful." }, 400);
    if (payment.status === "authorized") {
      const capture = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(razorpay_payment_id) + "/capture", {
        method: "POST", headers: { "Authorization": "Basic " + btoa(Deno.env.get("RAZORPAY_KEY_ID")! + ":" + secret), "Content-Type": "application/json" },
        body: JSON.stringify({ amount: order.amount_paise, currency: order.currency })
      });
      if (!capture.ok) return reply({ error: "Payment is authorised but capture is pending. Contact support if access does not activate." }, 409);
    }
    const { data: existing } = await admin.from("subscriptions").select("ends_at").eq("user_id", user.id).eq("status","active").gt("ends_at",new Date().toISOString()).order("ends_at",{ascending:false}).limit(1).maybeSingle();
    const start = existing?.ends_at && new Date(existing.ends_at) > new Date() ? new Date(existing.ends_at) : new Date();
    const end = new Date(start.getTime() + order.subscription_plans.duration_days * 86400000);
    const { error: paidError } = await admin.from("payment_orders").update({ status:"paid", gateway_payment_id:razorpay_payment_id, paid_at:new Date().toISOString() }).eq("id",order.id).eq("status","created");
    if (paidError) throw paidError;
    const { error: subError } = await admin.from("subscriptions").insert({ user_id:user.id, plan_id:order.plan_id, payment_order_id:order.id, status:"active", starts_at:start.toISOString(), ends_at:end.toISOString() });
    if (subError) throw subError;
    return reply({ success:true, endsAt:end.toISOString() });
  } catch (e) {
    console.error(e);
    return reply({ error:"Payment verification failed. If money was deducted, contact SAVORA support with your payment ID." },500);
  }
});
