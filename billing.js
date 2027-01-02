// SAVORA coin wallet and administrator coin controls. Purchases are credited only by the signed Razorpay webhook.
const walletText=(en,hi,hinglish)=>activeLanguage==="Hindi"?hi:activeLanguage==="Hinglish"?hinglish:en;
function CoinWallet({onWallet}){
 const {useState,useEffect}=React;
 const [wallet,setWallet]=useState(null),[history,setHistory]=useState([]),[user,setUser]=useState(null),[busy,setBusy]=useState(false),[msg,setMsg]=useState("");
 const packs=[
  {base:800,bonus:1005,total:1805,price:29,offer:"126% BONUS · 7 DAYS AD-FREE",featured:false},
  {base:1452,bonus:2904,total:4356,price:79,offer:"200% BONUS · 14 DAYS AD-FREE",featured:true},
  {base:2192,bonus:4384,total:6576,price:119,offer:"200% BONUS · 14 DAYS AD-FREE"},
  {base:3630,bonus:7260,total:10890,price:199,offer:"200% BONUS · 30 DAYS AD-FREE"},
  {base:4750,bonus:9500,total:14250,price:249,offer:"200% BONUS · 30 DAYS AD-FREE"}
 ];
 const adRewards=[{coins:4,ads:2},{coins:18,ads:2},{coins:15,ads:6}];
 const load=async()=>{
  const {data:{user:u},error:ue}=await sb.auth.getUser();
  if(ue)throw ue;setUser(u||null);
  if(!u){setWallet(null);setHistory([]);onWallet?.(null);setMsg("Log in to view your SAVORA coin balance.");return;}
  const [{data:w,error:we},{data:h,error:he}]=await Promise.all([
   sb.rpc("savora_get_wallet"),sb.from("savora_coin_ledger").select("id,entry_type,amount,note,created_at").order("created_at",{ascending:false}).limit(15)
  ]);
  if(we)throw we;if(he)throw he;setWallet(w);onWallet?.(w);setHistory(h||[]);
 };
 useEffect(()=>{load().catch(e=>setMsg(e.message));const {data}=sb.auth.onAuthStateChange(()=>setTimeout(()=>load().catch(e=>setMsg(e.message)),0));return()=>data.subscription.unsubscribe();},[]);
 const card={background:"#1b1b1b",border:"1px solid #242424",borderRadius:22,padding:"18px 16px",margin:"14px 0"};
 const coin={width:58,height:58,borderRadius:18,background:"linear-gradient(145deg,#ffe34b,#ff9b00)",color:"#fff",display:"grid",placeItems:"center",fontSize:30,fontWeight:900,textShadow:"0 2px 2px #a54c00",boxShadow:"inset 0 0 0 3px #fff5"};
 const muted={color:"#a5a5a5",fontSize:14};
 const disabled={border:0,borderRadius:16,padding:"12px 18px",fontWeight:800,background:"#eee",color:"#111",opacity:.62,cursor:"not-allowed",minWidth:104};
 return h("section",{className:"s-wallet",style:{color:"#f6f6f6",maxWidth:680,margin:"0 auto",padding:"8px 16px 36px"}},
  h("div",{style:{...card,background:"linear-gradient(115deg,#171717,#2a2100)",display:"flex",alignItems:"center",gap:18,minHeight:150}},
   h("div",{style:coin},"S"),
   h("div",{style:{flex:1,minWidth:0}},h("div",{style:{fontSize:17,fontWeight:700,marginBottom:6}},"Total Coins Balance"),h("div",{style:{fontSize:38,fontWeight:850,lineHeight:1.1}},wallet?Number(wallet.total_coins).toLocaleString():"—"),h("div",{style:{...muted,marginTop:10}},"Ad-free days: available after ad setup"))),
  !user?h("div",{style:card},h("p",null,"Log in to view and save your SAVORA wallet."),h(Account)):null,
  wallet?h("div",{style:{display:"flex",gap:10,marginBottom:24}},h("div",{style:{...card,flex:1,margin:0}},h("b",null,Number(wallet.daily_coins).toLocaleString()),h("div",{style:muted},"Daily free coins")),h("div",{style:{...card,flex:1,margin:0}},h("b",null,Number(wallet.purchased_coins).toLocaleString()),h("div",{style:muted},"Purchased coins"))):null,
  h("h2",{style:{fontSize:23,margin:"30px 0 12px"}},"Limited time offer"),
  h("article",{style:{...card,padding:0,overflow:"hidden",border:0,background:"linear-gradient(120deg,#202020,#161616)"}},
   h("div",{style:{background:"#006b43",padding:"12px 14px",textAlign:"center",fontWeight:800}},"200% BONUS + 2 WEEKS AD-FREE"),
   h("div",{style:{display:"flex",alignItems:"center",gap:14,padding:18}},h("div",{style:coin},"S"),h("div",{style:{flex:1}},h("b",{style:{fontSize:27}}, "4,356 "),h("span",{style:muted},"Coins"),h("div",{style:muted},"1,452 coins + 2,904 bonus")),h("button",{style:disabled,disabled:true},"₹79"))),
  h("h2",{style:{fontSize:23,margin:"30px 0 12px"}},"Coin Packs"),
  ...packs.filter(p=>p.price!==79).map((p,i)=>h("article",{key:p.price,style:card},
   h("div",{style:{display:"inline-block",background:"#383313",color:"#f0cc00",padding:"7px 12px",borderRadius:10,fontSize:13,marginBottom:12}},p.offer),
   h("div",{style:{display:"flex",alignItems:"center",gap:13}},h("div",{style:coin},"S"),h("div",{style:{flex:1,minWidth:0}},h("b",{style:{fontSize:25}},p.total.toLocaleString()+" "),h("span",{style:muted},"Coins"),h("div",{style:muted}},p.base.toLocaleString()+" Coins + "+p.bonus.toLocaleString()+" bonus")),h("button",{style:disabled,disabled:true},"₹"+p.price)))),
  h("p",{style:{...muted,lineHeight:1.5}},"Coin packs are preview-only. Payments are not enabled, and no money will be charged."),
  h("h2",{style:{fontSize:23,margin:"30px 0 12px"}},"Watch ads and earn coins"),
  ...adRewards.map((r,i)=>h("article",{key:i,style:{...card,display:"flex",alignItems:"center",gap:14}},h("div",{style:coin},"S"),h("div",{style:{flex:1}},h("b",{style:{fontSize:27}},r.coins+" "),h("span",{style:muted},"Coins"),h("div",{style:{...muted,marginTop:8}},"0/"+r.ads+" ads completed")),h("button",{style:disabled,disabled:true},"▶ "+r.ads+" Ads"))),
  h("p",{style:{...muted,lineHeight:1.5}},"Rewarded ads are not connected yet. These buttons are disabled until an age-appropriate ad provider is configured by an authorised adult."),
  h("div",{style:{...card,marginTop:26}},h("h2",{style:{fontSize:20,marginTop:0}},"Recent coin activity"),history.length?history.map(item=>h("div",{key:item.id,style:{display:"flex",justifyContent:"space-between",gap:8,padding:"10px 0",borderBottom:"1px solid #303030"}},h("span",null,item.note||item.entry_type.replaceAll("_"," ")),h("b",{style:{color:item.amount<0?"#ff8a8a":"#82e6a6"}},(item.amount>0?"+":"")+item.amount),h("small",{style:muted},new Date(item.created_at).toLocaleDateString()))):h("p",{style:muted},"Your coin activity will appear here.")),
  msg?h("p",{className:"s-notice",role:"status"},msg):null,
  h("button",{className:"s-wallet-refresh",disabled:busy,onClick:()=>{setBusy(true);load().catch(e=>setMsg(e.message)).finally(()=>setBusy(false));}},"Refresh wallet")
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
