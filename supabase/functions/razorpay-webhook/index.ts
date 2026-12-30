import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-razorpay-signature", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const reply = (body: unknown, status=200) => new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
const hex=(buf:ArrayBuffer)=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,"0")).join("");
async function signature(secret:string,body:string){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return hex(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(body)));
}
function equal(a:string,b:string){
 const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let diff=x.length^y.length;
 for(let i=0;i<Math.min(x.length,y.length);i++)diff|=x[i]^y[i];
 return diff===0;
}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"Method not allowed"},405);
 try{
  const raw=await req.text(),provided=req.headers.get("x-razorpay-signature")||"";
  const secret=Deno.env.get("RAZORPAY_WEBHOOK_SECRET")||"";
  if(!secret||!equal(await signature(secret,raw),provided))return reply({error:"Invalid webhook signature"},401);
  const event=JSON.parse(raw);
  if(event.event!=="payment.captured"&&event.event!=="order.paid")return reply({received:true,ignored:true});
  const payment=event.payload?.payment?.entity;
  const orderEntity=event.payload?.order?.entity;
  const orderId=payment?.order_id||orderEntity?.id;
  const paymentId=payment?.id;
  if(!orderId||!paymentId)return reply({received:true,ignored:true});
  const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const {data:order,error}=await admin.from("payment_orders").select("id,user_id,amount_paise,currency").eq("gateway_order_id",orderId).single();
  if(error||!order)return reply({error:"Order not found"},404);
  if(payment&&(payment.amount!==order.amount_paise||payment.currency!==order.currency||payment.status!=="captured"))return reply({error:"Payment details do not match order"},400);
  const {error:finalizeError}=await admin.rpc("finalize_subscription_payment",{
   p_order_id:order.id,p_gateway_payment_id:paymentId,p_paid_at:new Date().toISOString(),p_user_id:order.user_id
  });
  if(finalizeError)throw finalizeError;
  return reply({received:true,activated:true});
 }catch(e){console.error(e);return reply({error:"Webhook processing failed"},500);}
});
