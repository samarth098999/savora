// Subscription checkout and billing views. Payment confirmation is always verified by the Supabase Edge Function.
function SubscriptionScreen(){
  const {useState,useEffect}=React;
  const [plans,setPlans]=useState([]),[sub,setSub]=useState(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState('');
  const [user,setUser]=useState(null);
  useEffect(()=>{(async()=>{
    const {data:{user}}=await sb.auth.getUser(); setUser(user||null);
    const [{data:ps,error:pe},{data:ss,error:se}]=await Promise.all([
      sb.from('subscription_plans').select('id,name,amount_paise,duration_days,currency').eq('active',true).order('amount_paise'),
      user?sb.from('subscriptions').select('id,plan_id,status,starts_at,ends_at').eq('user_id',user.id).eq('status','active').gt('ends_at',new Date().toISOString()).order('ends_at',{ascending:false}).limit(1):Promise.resolve({data:[],error:null})
    ]);
    if(pe||se){setMsg((pe||se).message);return;} setPlans(ps||[]);setSub(ss?.[0]||null);
  })();},[]);
  const buy=async plan=>{
    if(!user){setMsg('Please log in before subscribing.');location.hash='profile';return;}
    if(!window.Razorpay){setMsg('Payment checkout is loading. Refresh and try again.');return;}
    setBusy(true);setMsg('');
    try{
      const {data:order,error}=await sb.functions.invoke('create-subscription-order',{body:{planId:plan.id}});
      if(error||!order?.orderId)throw new Error(order?.error||error?.message||'Could not create payment order.');
      const checkout=new window.Razorpay({key:order.keyId,amount:order.amount,currency:order.currency, name:'SAVORA',description:order.planName+' Premium',order_id:order.orderId,
        prefill:{email:order.customerEmail},theme:{color:'#e50b20'},
        handler:async response=>{
          try{
            const {data:verified,error:verifyError}=await sb.functions.invoke('verify-subscription-payment',{body:response});
            if(verifyError||!verified?.success)throw new Error(verified?.error||verifyError?.message||'Payment verification is pending.');
            setMsg('Payment verified. SAVORA Premium is active.');location.hash='subscribe';
          }catch(e){setMsg(e.message+' If money was deducted, keep your payment ID and contact support.');}
          setBusy(false);
        },
        modal:{ondismiss:()=>{setBusy(false);setMsg('Checkout closed. No subscription was activated.');}}
      });
      checkout.on('payment.failed',r=>{setBusy(false);setMsg(r.error?.description||'Payment failed. Please try again.');});
      checkout.open();
    }catch(e){setMsg(e.message);setBusy(false);}
  };
  return h('div',null,h('header',{className:'brand'},'SAVORA PREMIUM'),
    h('div',{className:'pad'},h('h2',null,'Unlock every story'),
      h('p',{className:'dim'},'Enjoy premium episodes with a SAVORA subscription.'),
      !user&&h('p',{className:'toast'},'Log in or create an account before checkout.'),
      sub&&h('div',{className:'ep'},h('b',null,'Premium active'),h('span',{className:'dim'},'Until '+new Date(sub.ends_at).toLocaleDateString())),
      plans.length?plans.map(p=>h('div',{key:p.id,className:'plan-card'},
        h('div',null,h('b',null,p.name),h('p',{className:'dim'},p.duration_days+' days')),
        h('strong',null,'₹'+(p.amount_paise/100).toFixed(0)),
        h('button',{className:'btn',disabled:busy,onClick:()=>buy(p)},busy?'Please wait…':'Subscribe'))):h('p',{className:'dim'},'Subscription plans are not available yet.'),
      h('p',{className:'toast',role:'status'},msg),
      h('p',{className:'dim'},'Payments are processed securely by Razorpay. Premium activates only after server-side payment verification.'))));
}

function AdminBilling(){
  const {useState,useEffect}=React;
  const [orders,setOrders]=useState([]),[subs,setSubs]=useState([]),[msg,setMsg]=useState('');
  useEffect(()=>{(async()=>{
    const [{data:o,error:oe},{data:s,error:se}]=await Promise.all([
      sb.from('payment_orders').select('id,user_id,plan_id,amount_paise,currency,status,gateway_payment_id,created_at,paid_at').order('created_at',{ascending:false}).limit(100),
      sb.from('subscriptions').select('id,user_id,plan_id,status,starts_at,ends_at').order('created_at',{ascending:false}).limit(100)
    ]);
    if(oe||se){setMsg((oe||se).message);return;}setOrders(o||[]);setSubs(s||[]);
  })();},[]);
  const paid=orders.filter(x=>x.status==='paid');
  const total=paid.reduce((n,x)=>n+x.amount_paise,0);
  return h('div',{className:'admin'},h('div',{className:'pad'},h('button',{className:'btn ghost',onClick:()=>location.hash='admin'},'Back to dashboard')),
    h('h2',null,'Payments & Revenue'),
    h('div',{className:'stats pad'},[['Gross collected','₹'+(total/100).toFixed(2)],['Paid orders',paid.length],['Active subscriptions',subs.filter(x=>x.status==='active'&&new Date(x.ends_at)>new Date()).length]].map(([a,b])=>h('div',{key:a},h('b',null,b),h('span',{className:'dim'},a)))),
    h('h2',null,'Recent transactions'),
    orders.length?orders.map(o=>h('div',{key:o.id,className:'ep'},h('span',null,o.plan_id+' · '+o.status,h('small',{className:'dim'},' '+new Date(o.created_at).toLocaleString())),h('b',null,'₹'+(o.amount_paise/100).toFixed(2)))):h('p',{className:'pad dim'},'No transactions yet.'),
    h('h2',null,'Subscriptions'),
    subs.length?subs.map(s=>h('div',{key:s.id,className:'ep'},h('span',null,s.plan_id+' · '+s.status),h('small',{className:'dim'},'Ends '+new Date(s.ends_at).toLocaleDateString()))):h('p',{className:'pad dim'},'No subscriptions yet.'),
    h('p',{className:'pad dim'},msg||'Gross collected is before gateway fees, refunds and applicable taxes.'));
}
