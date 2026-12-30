// Subscription checkout and admin billing. Paid access is granted only by the verified server webhook.
function Membership(){
  const {useState,useEffect}=React;
  const [user,setUser]=useState(null),[plans,setPlans]=useState([]),[subscription,setSubscription]=useState(null);
  const [busy,setBusy]=useState(false),[msg,setMsg]=useState(''),[loading,setLoading]=useState(true);
  const load=async()=>{
    setLoading(true);
    try{
      const {data:{user:u}}=await sb.auth.getUser(); setUser(u||null);
      const {data:p,error:pe}=await sb.from('subscription_plans').select('id,name,description,amount_paise,currency,duration_days').eq('is_active',true).order('amount_paise');
      if(pe) throw pe; setPlans(p||[]);
      if(u){
        const {data:s,error:se}=await sb.from('subscriptions').select('id,current_period_end,subscription_plans(name)').eq('user_id',u.id).eq('status','active').gt('current_period_end',new Date().toISOString()).order('current_period_end',{ascending:false}).limit(1).maybeSingle();
        if(se) throw se; setSubscription(s||null);
      }else setSubscription(null);
    }catch(e){setMsg(e.message||'Could not load membership details.');}
    finally{setLoading(false);}
  };
  useEffect(()=>{load();const {data}=sb.auth.onAuthStateChange(()=>setTimeout(load,0));return()=>data.subscription.unsubscribe();},[]);
  const checkout=async plan=>{
    if(!user){setMsg('Please log in before choosing a plan.');return;}
    if(!window.Razorpay){setMsg('Secure checkout could not load. Please check your connection and retry.');return;}
    setBusy(true);setMsg('');
    try{
      const {data,error}=await sb.functions.invoke('create-razorpay-order',{body:{plan_id:plan.id}});
      if(error||!data?.order_id||!data?.key_id) throw new Error(data?.error||error?.message||'Could not start checkout.');
      const options={
        key:data.key_id,amount:data.amount,currency:data.currency,order_id:data.order_id,
        name:'SAVORA',description:plan.name+' subscription',prefill:{email:user.email||''},
        theme:{color:'#e50b20'},
        handler:()=>{setMsg('Payment submitted. SAVORA will unlock premium access after the payment provider’s signed confirmation is verified. Refresh membership status in a moment.');setTimeout(load,3500);},
        modal:{ondismiss:()=>setMsg('Checkout closed. No subscription was activated.')},
      };
      const checkoutWindow=new window.Razorpay(options);
      checkoutWindow.on('payment.failed',response=>setMsg(response.error?.description||'Payment was not completed. You have not been charged successfully.'));
      checkoutWindow.open();
    }catch(e){setMsg(e.message||'Checkout failed. Please retry.');}
    finally{setBusy(false);}
  };
  return h('section',{className:'pad membership'},
    h('h2',null,'SAVORA Membership'),
    loading?h('p',{className:'dim'},'Loading membership…'):null,
    !user?h('p',{className:'dim'},'Log in to view plans and manage your subscription.'):null,
    subscription?h('div',{className:'membership-active'},
      h('b',null,'Premium access active'),
      h('p',null,subscription.subscription_plans?.name||'SAVORA Premium'),
      h('p',{className:'dim'},'Valid until '+new Date(subscription.current_period_end).toLocaleDateString())):null,
    user&&!subscription?h('p',{className:'dim'},'No active subscription on this account.'):null,
    user&&plans.length?h('div',{className:'plan-grid'},plans.map(plan=>h('article',{className:'plan-card',key:plan.id},
      h('h3',null,plan.name),
      h('p',{className:'plan-price'},'₹'+(plan.amount_paise/100).toFixed(2)),
      h('p',{className:'dim'},plan.duration_days+' days'),
      plan.description?h('p',null,plan.description):null,
      h('button',{className:'btn',disabled:busy,onClick:()=>checkout(plan)},busy?'Please wait…':'Continue to secure payment')))):null,
    user&&!plans.length&&!loading?h('p',{className:'dim'},'Membership plans are not published yet. Please check back later.'):null,
    h('p',{className:'dim small'},'Payments are processed securely by Razorpay. Premium access is activated only after server-side payment verification. Review the plan duration and applicable terms before paying.'),
    msg?h('p',{className:'toast',role:'status'},msg):null,
    h('button',{className:'btn ghost',onClick:load,disabled:loading},'Refresh membership'));
}

function AdminBilling(){
  const {useState,useEffect}=React;
  const [plans,setPlans]=useState([]),[payments,setPayments]=useState([]),[form,setForm]=useState({name:'',description:'',price:'',days:'30',active:false});
  const [busy,setBusy]=useState(false),[msg,setMsg]=useState('');
  const load=async()=>{
    const [p,orders]=await Promise.all([
      sb.from('subscription_plans').select('*').order('created_at',{ascending:false}),
      sb.from('payments').select('id,amount_paise,status,created_at,razorpay_order_id').order('created_at',{ascending:false}).limit(100)
    ]);
    if(p.error)throw p.error;if(orders.error)throw orders.error;
    setPlans(p.data||[]);setPayments(orders.data||[]);
  };
  useEffect(()=>{load().catch(e=>setMsg(e.message));},[]);
  const save=async e=>{
    e.preventDefault();const price=Number(form.price),days=Number(form.days);
    if(!form.name.trim()||!Number.isFinite(price)||price<=0||price>100000||!Number.isInteger(days)||days<1||days>3660){setMsg('Enter a plan name, a price between ₹0.01 and ₹100,000, and a duration of 1–3660 days.');return;}
    setBusy(true);setMsg('');
    try{
      const {error}=await sb.from('subscription_plans').insert({name:form.name.trim(),description:form.description.trim(),amount_paise:Math.round(price*100),currency:'INR',duration_days:days,is_active:form.active});
      if(error)throw error;
      setForm({name:'',description:'',price:'',days:'30',active:false});await load();setMsg('Plan created.');
    }catch(e){setMsg(e.message||'Could not create plan.');}finally{setBusy(false);}
  };
  const toggle=async p=>{
    setBusy(true);setMsg('');
    try{const {error}=await sb.from('subscription_plans').update({is_active:!p.is_active,updated_at:new Date().toISOString()}).eq('id',p.id);if(error)throw error;await load();}
    catch(e){setMsg(e.message||'Could not update plan.');}finally{setBusy(false);}
  };
  const captured=payments.filter(p=>p.status==='captured');
  const revenue=captured.reduce((sum,p)=>sum+p.amount_paise,0);
  return h('section',{className:'admin-billing'},
    h('h2',null,'Subscriptions & Revenue'),
    h('div',{className:'stats pad'},
      h('div',null,h('b',null,'₹'+(revenue/100).toFixed(2)),h('span',{className:'dim'},'Captured · latest 100 orders')),
      h('div',null,h('b',null,captured.length),h('span',{className:'dim'},'Captured payments')),
      h('div',null,h('b',null,payments.length),h('span',{className:'dim'},'Recent orders'))),
    h('h3',{className:'pad'},'Subscription plans'),
    plans.map(p=>h('div',{className:'ep',key:p.id},
      h('span',null,p.name+' · ₹'+(p.amount_paise/100).toFixed(2)+' / '+p.duration_days+' days'),
      h('button',{className:'btn ghost',disabled:busy,onClick:()=>toggle(p)},p.is_active?'Disable':'Publish'))),
    h('form',{className:'pad',onSubmit:save},
      h('h3',null,'Create a plan'),
      h('label',{className:'field'},'Plan name',h('input',{required:true,maxLength:60,value:form.name,onChange:e=>setForm({...form,name:e.target.value})})),
      h('label',{className:'field'},'Description',h('input',{maxLength:180,value:form.description,onChange:e=>setForm({...form,description:e.target.value})})),
      h('label',{className:'field'},'Price (INR)',h('input',{required:true,type:'number',min:'0.01',max:'100000',step:'0.01',value:form.price,onChange:e=>setForm({...form,price:e.target.value})})),
      h('label',{className:'field'},'Duration in days',h('input',{required:true,type:'number',min:1,max:3660,step:1,value:form.days,onChange:e=>setForm({...form,days:e.target.value})})),
      h('label',{className:'ep'},'Publish immediately',h('input',{type:'checkbox',checked:form.active,onChange:e=>setForm({...form,active:e.target.checked})})),
      h('button',{className:'btn',type:'submit',disabled:busy},'Save plan')),
    h('h3',{className:'pad'},'Recent payments'),
    payments.length?payments.slice(0,20).map(p=>h('div',{className:'ep',key:p.id},
      h('span',null,'₹'+(p.amount_paise/100).toFixed(2)+' · '+p.status),
      h('span',{className:'dim'},new Date(p.created_at).toLocaleDateString()))):h('p',{className:'pad dim'},'No payment orders yet.'),
    msg?h('p',{className:'toast',role:'status'},msg):null);
}
