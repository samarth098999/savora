import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const keyId = Deno.env.get("RAZORPAY_KEY_ID")!;
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET")!;
    const auth = req.headers.get("Authorization");
    if (!auth) return reply({ error: "Sign in first." }, 401);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) return reply({ error: "Sign in first." }, 401);
    const { planId } = await req.json();
    const admin = createClient(url, service);
    const { data: plan, error: planError } = await admin.from("subscription_plans").select("*").eq("id", planId).eq("active", true).single();
    if (planError || !plan) return reply({ error: "Subscription plan unavailable." }, 400);

    const gateway = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { "Authorization": "Basic " + btoa(keyId + ":" + keySecret), "Content-Type": "application/json" },
      body: JSON.stringify({ amount: plan.amount_paise, currency: plan.currency, receipt: crypto.randomUUID(), notes: { user_id: user.id, plan_id: plan.id } })
    });
    const order = await gateway.json();
    if (!gateway.ok) return reply({ error: "Payment provider could not create an order." }, 502);
    const { error: insertError } = await admin.from("payment_orders").insert({
      user_id: user.id, plan_id: plan.id, gateway_order_id: order.id, amount_paise: plan.amount_paise, currency: plan.currency
    });
    if (insertError) throw insertError;
    return reply({ keyId, orderId: order.id, amount: plan.amount_paise, currency: plan.currency, planName: plan.name, customerEmail: user.email ?? "" });
  } catch (e) {
    console.error(e);
    return reply({ error: "Could not start payment. Please try again." }, 500);
  }
});
