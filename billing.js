// SAVORA coin wallet and administrator coin controls. Purchases are credited only by the signed Razorpay webhook.
const walletText=(en,hi,hinglish)=>activeLanguage==="Hindi"?hi:activeLanguage==="Hinglish"?hinglish:en;
function CoinWallet({onWallet}){
 const {useState,useEffect}=React;
 const [wallet,setWallet]=useState(null),[history,setHistory]=useState([]),[user,setUser]=useState(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 const packs=[1000,2000,3000,4000,5000,6000,7000,8000,9000,10000];
 const load=async()=>{
  const [{data:{user:u}},{data:w,error:we},{data:h,error:he}]=await Promise.all([
   sb.auth.getUser(),sb.rpc("savora_get_wallet"),sb.from("savora_coin_ledger").select("id,entry_type,amount,note,created_at").order("created_at",{ascending:false}).limit(15)
  ]);
  setUser(u||null);
  if(we){setMsg(u?we.message:"Log in to activate your wallet.");setWallet(null);return;}
  if(he)throw he;
  setWallet(w);onWallet?.(w);setHistory(h||[]);
 };
 useEffect(()=>{load().catch(e=>setMsg(e.message));const {data}=sb.auth.onAuthStateChange(()=>setTimeout(()=>load().catch(e=>setMsg(e.message)),0));return()=>data.subscription.unsubscribe();},[]);
 const buy=async coins=>{
  if(!user){setMsg("Create an account or log in to use a SAVORA wallet.");return;}
  if(!window.Razorpay){setMsg("Secure checkout did not load. Please retry.");return;}
  setBusy(true);setMsg("");
  try{
   const {data,error}=await sb.functions.invoke("create-razorpay-order",{body:{coins}});
   if(error||!data?.order_id)throw new Error(data?.error||error?.message||"Could not start checkout.");
   const checkout=new window.Razorpay({key:data.key_id,amount:data.amount,currency:data.currency,order_id:data.order_id,name:"SAVORA",description:coins.toLocaleString()+" SAVORA coins",theme:{color:"#c58da9"},handler:()=>{setMsg("Payment submitted. Coins will appear after Razorpay's secure confirmation.");setTimeout(()=>load().catch(()=>{}),4500);},modal:{ondismiss:()=>setMsg("Checkout closed. No coins were added.")}});
   checkout.on("payment.failed",r=>setMsg(r.error?.description||"Payment was not completed."));
   checkout.open();
  }catch(e){setMsg(e.message||"Checkout failed.");}finally{setBusy(false);}
 };
 return h("section",{className:"s-wallet"},
  h("div",{className:"s-wallet-hero"},h("span",{className:"s-eyebrow"},walletText("YOUR SAVORA WALLET","आपका SAVORA वॉलेट","Aapka SAVORA wallet")),h("strong",null,wallet?Number(wallet.total_coins).toLocaleString():"—"),h("span",null,walletText("TOTAL COINS","कुल कॉइन्स","Total coins"))),
  !user?h("div",null,h("p",{className:"s-wallet-note"},walletText("Log in or create an account to receive daily coins and save your balance.","रोज़ाना कॉइन्स पाने और बैलेंस सेव करने के लिए लॉग इन करें या अकाउंट बनाएँ।","Roz coins paane aur balance save karne ke liye login karein ya account banayein.")),h(Account)):null,
  wallet?h("div",{className:"s-wallet-balances"},
   h("div",null,h("b",null,Number(wallet.daily_coins).toLocaleString()),h("span",null,walletText("Daily free coins","रोज़ के मुफ़्त कॉइन्स","Daily free coins"))),
   h("div",null,h("b",null,Number(wallet.purchased_coins).toLocaleString()),h("span",null,walletText("Purchased coins","खरीदे गए कॉइन्स","Kharide gaye coins")))):null,
  h("div",{className:"s-wallet-info"},h("b",null,Math.floor((wallet?.daily_free_coins??50)/(wallet?.message_cost??5))+" "+walletText("free messages every day","मुफ़्त मैसेज हर दिन","free messages har din")),h("p",null,walletText("You receive ","आपको रोज़ ","Aapko roz ")+(wallet?.daily_free_coins??50)+walletText(" free coins daily. Each AI story message costs "," मुफ़्त कॉइन्स मिलते हैं। हर AI स्टोरी मैसेज की कीमत "," free coins milte hain. Har AI story message ki cost ")+(wallet?.message_cost??5)+walletText(" coins. Daily coins reset at midnight IST; purchased coins never expire."," कॉइन्स है। रोज़ के कॉइन्स IST के अनुसार आधी रात को रीसेट होंगे; खरीदे गए कॉइन्स की समय-सीमा नहीं है।"," coins hai. Daily coins midnight IST par reset honge; purchased coins expire nahi honge."))),
  h("h2",null,walletText("Coin packs","कॉइन पैक","Coin packs")),
  h("div",{className:"s-pack-grid"},packs.map(coins=>h("article",{key:coins,className:"s-pack-card"},h("b",null,coins.toLocaleString()+" coins"),h("span",null,"₹"+(coins/1000*30)),h("button",{className:"s-primary",disabled:busy||!user,onClick:()=>buy(coins)},busy?walletText("Please wait","कृपया प्रतीक्षा करें","Please wait"):walletText("Get coins","कॉइन्स पाएँ","Coins paayein"))))),
  h("p",{className:"s-wallet-note"},walletText("Before making a payment, make sure the account holder has approved it. Payments are verified securely before coins are credited.","पेमेंट करने से पहले अकाउंट होल्डर की अनुमति लें। कॉइन्स सुरक्षित पेमेंट पुष्टि के बाद ही जुड़ेंगे।","Payment se pehle account holder ki permission lein. Secure confirmation ke baad hi coins add honge.")),
  h("div",{className:"s-wallet-history"},h("h2",null,walletText("Recent coin activity","हाल की कॉइन गतिविधि","Recent coin activity")),history.length?history.map(item=>h("div",{className:"s-wallet-history-row",key:item.id},h("span",null,item.note||item.entry_type.replaceAll("_"," ")),h("b",{className:item.amount<0?"negative":"positive"},(item.amount>0?"+":"")+item.amount),h("small",null,new Date(item.created_at).toLocaleDateString()))):h("p",{className:"s-wallet-note"},walletText("Your coin activity will appear here.","आपकी कॉइन गतिविधि यहाँ दिखाई देगी।","Aapki coin activity yahan dikhegi."))),
  msg?h("p",{className:"s-notice",role:"status"},msg):null,
  h("button",{className:"s-wallet-refresh",disabled:busy,onClick:()=>load().catch(e=>setMsg(e.message))},walletText("Refresh wallet","वॉलेट रिफ्रेश करें","Wallet refresh karein"))
 );
}

function AdminBilling(){
 const {useState,useEffect}=React;
 const [settings,setSettings]=useState({message_cost:5,daily_free_coins:50}),[payments,setPayments]=useState([]);
 const [userId,setUserId]=useState(""),[amount,setAmount]=useState(""),[note,setNote]=useState("Admin adjustment"),[target,setTarget]=useState(null);
 const [busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 const load=async()=>{
  const [{data:s,error:se},{data:p,error:pe}]=await Promise.all([
   sb.from("savora_coin_settings").select("message_cost,daily_free_coins").eq("id",true).single(),
   sb.from("payments").select("id,coins,amount_paise,status,created_at,razorpay_order_id").order("created_at",{ascending:false}).limit(100)
  ]);
  if(se)throw se;if(pe)throw pe;setSettings(s);setPayments(p||[]);
 };
 useEffect(()=>{load().catch(e=>setMsg(e.message));},[]);
 const saveSettings=async e=>{e.preventDefault();setBusy(true);setMsg("");try{
  const {data,error}=await sb.rpc("savora_admin_update_coin_settings",{p_message_cost:Number(settings.message_cost),p_daily_free_coins:Number(settings.daily_free_coins)});
  if(error)throw error;setSettings(data);setMsg("Coin settings saved.");
 }catch(e){setMsg(e.message);}finally{setBusy(false);}};
 const lookup=async e=>{e.preventDefault();setBusy(true);setMsg("");try{const {data,error}=await sb.rpc("savora_admin_get_wallet",{p_user_id:userId.trim()});if(error)throw error;setTarget(data);}catch(e){setTarget(null);setMsg(e.message);}finally{setBusy(false);}};
 const adjust=async e=>{e.preventDefault();setBusy(true);setMsg("");try{
  const {data,error}=await sb.rpc("savora_admin_adjust_coins",{p_user_id:userId.trim(),p_amount:Number(amount),p_note:note});
  if(error)throw error;setTarget(data);setAmount("");setMsg("Wallet adjusted.");
 }catch(e){setMsg(e.message);}finally{setBusy(false);}};
 const captured=payments.filter(p=>p.status==="captured");
 const revenue=captured.reduce((n,p)=>n+p.amount_paise,0);
 return h("section",{className:"admin-billing"},
  h("h2",null,"Coins & Revenue"),
  h("div",{className:"stats pad"},h("div",null,h("b",null,"₹"+(revenue/100).toFixed(2)),h("span",{className:"dim"},"Captured revenue · latest 100 orders")),h("div",null,h("b",null,captured.length),h("span",{className:"dim"},"Coin purchases")),h("div",null,h("b",null,payments.length),h("span",{className:"dim"},"Recent orders"))),
  h("form",{className:"pad",onSubmit:saveSettings},h("h3",null,"Wallet settings"),
   h("label",{className:"field"},"Coins per AI message",h("input",{type:"number",min:1,max:1000,required:true,value:settings.message_cost,onChange:e=>setSettings({...settings,message_cost:e.target.value})})),
   h("label",{className:"field"},walletText("Daily free coins","रोज़ के मुफ़्त कॉइन्स","Daily free coins"),h("input",{type:"number",min:0,max:100000,required:true,value:settings.daily_free_coins,onChange:e=>setSettings({...settings,daily_free_coins:e.target.value})})),
   h("button",{className:"btn",disabled:busy},"Save coin settings")),
  h("form",{className:"pad",onSubmit:lookup},h("h3",null,"Find a user wallet"),h("label",{className:"field"},"User ID (UUID)",h("input",{required:true,value:userId,placeholder:"Paste the user's account ID",onChange:e=>setUserId(e.target.value)})),h("button",{className:"btn ghost",disabled:busy},"View wallet")),
  target?h("form",{className:"pad",onSubmit:adjust},h("p",null,"Daily: "+target.daily_coins+" · Purchased: "+target.purchased_coins+" · Total: "+target.total_coins),h("label",{className:"field"},"Add or deduct purchased coins (+/-)",h("input",{type:"number",required:true,value:amount,placeholder:"e.g. 500 or -100",onChange:e=>setAmount(e.target.value)})),h("label",{className:"field"},"Reason",h("input",{value:note,onChange:e=>setNote(e.target.value)})),h("button",{className:"btn",disabled:busy||!amount||Number(amount)===0},"Apply adjustment")):null,
  h("h3",{className:"pad"},"Recent coin payments"),
  payments.slice(0,20).map(p=>h("div",{className:"ep",key:p.id},h("span",null,(p.coins||0).toLocaleString()+" coins · ₹"+(p.amount_paise/100).toFixed(2)),h("span",{className:"dim"},p.status+" · "+new Date(p.created_at).toLocaleDateString()))),
  msg?h("p",{className:"toast",role:"status"},msg):null);
}
