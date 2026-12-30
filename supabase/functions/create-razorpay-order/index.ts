import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const appOrigin = Deno.env.get("APP_ORIGIN");
const cors = {
  "Access-Control-Allow-Origin": appOrigin ?? "null",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply({ error: "Method not allowed" }, 405);
  if (!appOrigin) return reply({ error: "Payment service is not configured yet." }, 503);
  const requestOrigin = req.headers.get("Origin");
  if (requestOrigin && requestOrigin !== appOrigin) return reply({ error: "Origin not allowed." }, 403);

  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const razorpayKey = Deno.env.get("RAZORPAY_KEY_ID");
  const razorpaySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
  if (!url || !anon || !serviceKey || !razorpayKey || !razorpaySecret) {
    return reply({ error: "Payment service is not configured yet." }, 503);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return reply({ error: "Please log in first." }, 401);
    const userClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return reply({ error: "Your session is invalid. Please log in again." }, 401);

    const body = await req.json();
    const planId = Number(body?.plan_id);
    if (!Number.isSafeInteger(planId) || planId <= 0) return reply({ error: "Choose a valid plan." }, 400);

    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const { data: plan, error: planError } = await admin.from("subscription_plans")
      .select("id,name,amount_paise,currency,is_active").eq("id", planId).eq("is_active", true).single();
    if (planError || !plan) return reply({ error: "This plan is not available." }, 404);

    const basic = btoa(razorpayKey + ":" + razorpaySecret);
    const orderResponse = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: { Authorization: "Basic " + basic, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: plan.amount_paise, currency: plan.currency, receipt: crypto.randomUUID(),
        notes: { user_id: user.id, plan_id: String(plan.id) },
      }),
    });
    const order = await orderResponse.json();
    if (!orderResponse.ok) return reply({ error: "The payment provider could not create an order." }, 502);

    const { error: saveError } = await admin.from("payments").insert({
      user_id: user.id, plan_id: plan.id, razorpay_order_id: order.id,
      amount_paise: plan.amount_paise, currency: plan.currency, status: "created",
    });
    if (saveError) return reply({ error: "Could not save the payment order. Please contact support before retrying." }, 500);

    return reply({
      key_id: razorpayKey, order_id: order.id, amount: order.amount,
      currency: order.currency, plan_name: plan.name,
    });
  } catch {
    return reply({ error: "Unable to start checkout. Please try again." }, 500);
  }
});
