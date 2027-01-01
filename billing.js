// SAVORA coin wallet and administrator coin controls. Purchases are credited only by the signed Razorpay webhook.
const walletText=(en,hi,hinglish)=>activeLanguage==="Hindi"?hi:activeLanguage==="Hinglish"?hinglish:en;
function CoinWallet({onWallet}){
 const {useState,useEffect}=React;
 const [wallet,setWallet]=useState(null),[history,setHistory]=useState([]),[user,setUser]=useState(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 const packs=[{coins:100,label:"Starter"},{coins:300,label:"Mini"},{coins:700,label:"Value"},{coins:1500,label:"Premium"},{coins:3500,label:"Ultimate"}];
 const load=async()=>{
  const {data:{user:u},error:ue}=await sb.auth.getUser();
  if(ue)throw ue;
  setUser(u||null);
  if(!u){setWallet(null);setHistory([]);onWallet?.(null);setMsg("Log in to activate your wallet.");return;}
  const [{data:w,error:we},{data:h,error:he}]=await Promise.all([
   sb.rpc("savora_get_wallet"),sb.from("savora_coin_ledger").select("id,entry_type,amount,note,created_at").order("created_at",{ascending:false}).limit(15)
  ]);
  if(we)throw we;
  if(he)throw he;
  setWallet(w);onWallet?.(w);setHistory(h||[]);
 };
 useEffect(()=>{load().catch(e=>setMsg(e.message));const {data}=sb.auth.onAuthStateChange(()=>setTimeout(()=>load().catch(e=>setMsg(e.message)),0));return()=>data.subscription.unsubscribe();},[]);
 const buy=()=>setMsg("Coin purchases are disabled during testing. No payment will be taken.");

 return h("section",{className:"s-wallet"},
  h("div",{className:"s-wallet-hero"},h("span",{className:"s-eyebrow"},walletText("YOUR SAVORA WALLET","आपका SAVORA वॉलेट","Aapka SAVORA wallet")),h("strong",null,wallet?Number(wallet.total_coins).toLocaleString():"—"),h("span",null,walletText("TOTAL COINS","कुल कॉइन्स","Total coins"))),
  !user?h("div",null,h("p",{className:"s-wallet-note"},walletText("Log in or create an account to receive daily coins and save your balance.","रोज़ाना कॉइन्स पाने और बैलेंस सेव करने के लिए लॉग इन करें या अकाउंट बनाएँ।","Roz coins paane aur balance save karne ke liye login karein ya account banayein.")),h(Account)):null,
  wallet?h("div",{className:"s-wallet-balances"},
   h("div",null,h("b",null,Number(wallet.daily_coins).toLocaleString()),h("span",null,walletText("Daily free coins","रोज़ के मुफ़्त कॉइन्स","Daily free coins"))),
   h("div",null,h("b",null,Number(wallet.purchased_coins).toLocaleString()),h("span",null,walletText("Purchased coins","खरीदे गए कॉइन्स","Kharide gaye coins")))):null,
  h("div",{className:"s-wallet-info"},h("b",null,(wallet?.message_cost??10)+" "+walletText("coins per AI message","हर AI मैसेज पर कॉइन्स","coins har AI message par")),h("p",null,walletText("Your free coin allowance refreshes daily. Purchased coins will be added here once secure payments are enabled. During testing, coin purchases are disabled and no payment will be taken.","आपके मुफ़्त कॉइन्स रोज़ रिफ्रेश होंगे। सुरक्षित पेमेंट शुरू होने पर खरीदे गए कॉइन्स यहाँ जुड़ेंगे। टेस्टिंग के दौरान कॉइन खरीदना बंद है और कोई पेमेंट नहीं लिया जाएगा।","Aapke free coins roz refresh honge. Secure payment shuru hone par purchased coins yahan add honge. Testing ke dauran coin purchase band hai aur koi payment nahi liya jayega."))),
  h("h2",null,walletText("Coin packs","कॉइन पैक","Coin packs")),
  h("div",{className:"s-pack-grid"},packs.map(pack=>h("article",{key:pack.coins,className:"s-pack-card"},h("b",null,pack.label),h("span",null,pack.coins.toLocaleString()+" coins"),h("button",{className:"s-primary",disabled:true,onClick:buy},walletText("Coming soon","जल्द आ रहा है","Jald aa raha hai"))))),
  h("p",{className:"s-wallet-note"},walletText("Coin packs are visible for preview only. Purchases are disabled while SAVORA is in testing; no payment can be made from this screen.","कॉइन पैक अभी केवल देखने के लिए हैं। SAVORA की टेस्टिंग के दौरान खरीदारी बंद है; इस स्क्रीन से पेमेंट नहीं होगा।","Coin packs abhi sirf preview ke liye hain. SAVORA testing ke dauran purchase band hai; is screen se payment nahi hoga.")),
  h("div",{className:"s-wallet-history"},h("h2",null,walletText("Recent coin activity","हाल की कॉइन गतिविधि","Recent coin activity")),history.length?history.map(item=>h("div",{className:"s-wallet-history-row",key:item.id},h("span",null,item.note||item.entry_type.replaceAll("_"," ")),h("b",{className:item.amount<0?"negative":"positive"},(item.amount>0?"+":"")+item.amount),h("small",null,new Date(item.created_at).toLocaleDateString()))):h("p",{className:"s-wallet-note"},walletText("Your coin activity will appear here.","आपकी कॉइन गतिविधि यहाँ दिखाई देगी।","Aapki coin activity yahan dikhegi."))),
  msg?h("p",{className:"s-notice",role:"status"},msg):null,
  h("button",{className:"s-wallet-refresh",disabled:busy,onClick:()=>load().catch(e=>setMsg(e.message))},walletText("Refresh wallet","वॉलेट रिफ्रेश करें","Wallet refresh karein"))
 );
}

function AdminBilling(){
 const {useState,useEffect}=React;
 const [settings,setSettings]=useState({message_cost:5,daily_free_coins:50}),[payments,setPayments]=useState([]);
 const [userEmail,setUserEmail]=useState(""),[amount,setAmount]=useState(""),[note,setNote]=useState("Admin adjustment"),[target,setTarget]=useState(null);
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
 const lookup=async e=>{e.preventDefault();setBusy(true);setMsg("");try{const {data,error}=await sb.rpc("savora_admin_wallet_by_email",{p_email:userEmail.trim()});if(error)throw error;setTarget(data);}catch(e){setTarget(null);setMsg(e.message);}finally{setBusy(false);}};
 const adjust=async e=>{e.preventDefault();setBusy(true);setMsg("");try{
  const {data,error}=await sb.rpc("savora_admin_adjust_coins_by_email",{p_email:userEmail.trim(),p_amount:Number(amount),p_note:note});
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
  h("form",{className:"pad",onSubmit:lookup},h("h3",null,"Find a user by email"),h("label",{className:"field"},"Registered user email",h("input",{type:"email",required:true,value:userEmail,placeholder:"user@example.com",onChange:e=>setUserEmail(e.target.value)})),h("button",{className:"btn ghost",disabled:busy},"Find wallet")),
  target?h("form",{className:"pad",onSubmit:adjust},h("p",null,"Account: "+(target.email||userEmail)+" · Daily: "+target.daily_coins+" · Purchased/admin-granted: "+target.purchased_coins+" · Total: "+target.total_coins),h("label",{className:"field"},"Coins to grant (positive number)",h("input",{type:"number",min:1,max:1000000,required:true,value:amount,placeholder:"e.g. 500",onChange:e=>setAmount(e.target.value)})),h("label",{className:"field"},"Reason",h("input",{value:note,onChange:e=>setNote(e.target.value)})),h("button",{className:"btn",disabled:busy||!amount||Number(amount)<=0},"Grant coins")):null,
  h("h3",{className:"pad"},"Recent coin payments"),
  payments.slice(0,20).map(p=>h("div",{className:"ep",key:p.id},h("span",null,(p.coins||0).toLocaleString()+" coins · ₹"+(p.amount_paise/100).toFixed(2)),h("span",{className:"dim"},p.status+" · "+new Date(p.created_at).toLocaleDateString()))),
  msg?h("p",{className:"toast",role:"status"},msg):null);
}
