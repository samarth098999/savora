// Login, signup, password reset and profile. Admin rights are enforced by the database, not here.
const SITE = location.origin + location.pathname;
const linkError = new URLSearchParams(location.search).get('error_description');
const hadCode = new URLSearchParams(location.search).has('code');

function Account(){
  const {useState,useEffect} = React;
  const [user,setUser]=useState(null), [admin,setAdmin]=useState(false), [name,setName]=useState('');
  const [mode,setMode]=useState(authState.recovery?'reset':'in');
  const [email,setEmail]=useState(''), [password,setPassword]=useState('');
  const [msg,setMsg]=useState(linkError||''), [busy,setBusy]=useState(false);
  useEffect(()=>{
    sb.auth.getSession().then(({data})=>{ setUser(data.session?.user||null);
      if(hadCode&&!data.session) setMsg('That link could not sign you in here. If you were confirming your email, try logging in. For a password reset, request a new link and open it in this same browser.'); });
    const {data}=sb.auth.onAuthStateChange((e,s)=>setUser(s?.user||null));
    const rec=()=>setMode('reset'); addEventListener('recovery',rec);
    return ()=>{data.subscription.unsubscribe(); removeEventListener('recovery',rec);};
  },[]);
  useEffect(()=>{
    setAdmin(false); setName(''); if(!user) return;
    sb.from('profiles').select('display_name').eq('id',user.id).maybeSingle().then(({data})=>setName(data?.display_name||''));
    sb.from('admins').select('user_id').eq('user_id',user.id).maybeSingle().then(({data})=>setAdmin(!!data));
  },[user?.id]);
  const act=async(fn,ok)=>{ setBusy(true); setMsg('');
    try { const {error}=await fn(); setMsg(error?error.message:ok); return !error; }
    catch { setMsg('Network problem. Please try again.'); return false; }
    finally { setBusy(false); } };
  const short=()=>password.length<8 && (setMsg('Use a password of at least 8 characters.'),true);
  const submit=async e=>{ e.preventDefault();
    if(mode==='forgot') return act(()=>sb.auth.resetPasswordForEmail(email,{redirectTo:SITE}),'If that email has an account, a reset link is on its way.');
    if(short()) return;
    if(mode==='reset'){ if(await act(()=>sb.auth.updateUser({password}),'Password changed.')){authState.recovery=false;setMode('in');setPassword('');} return; }
    if(mode==='up') return act(()=>sb.auth.signUp({email,password,options:{emailRedirectTo:SITE}}),'Check your email for a verification link.');
    await act(()=>sb.auth.signInWithPassword({email,password}),''); setPassword('');
  };
  const field=(type,value,set,label,auto)=>h('input',{type,value,required:true,placeholder:label,'aria-label':label,autoComplete:auto,onChange:e=>set(e.target.value),style:{marginBottom:8}});
  const button=(label,onClick,cls='btn ghost')=>h('button',{type:onClick?'button':'submit',className:cls,disabled:busy,onClick},label);
  const note=h('p',{role:'status',style:{marginTop:10}},msg);
  if(user && mode!=='reset') return h('div',{className:'pad'},
    h('p',null,'Logged in as '+user.email, admin?h('span',{className:'chip on',style:{marginLeft:8}},'Admin'):null),
    h('p',{className:'dim'},user.email_confirmed_at?'Email verified':'Email not verified'),
    h('input',{type:'text',value:name,maxLength:40,placeholder:'Display name','aria-label':'Display name',onChange:e=>setName(e.target.value)}),
    admin && button('Admin dashboard',()=>{location.hash='admin';},'btn'),
    button('Save name',()=>act(()=>sb.from('profiles').update({display_name:name.trim()}).eq('id',user.id),'Name saved.')),
    button('Log out',()=>act(()=>sb.auth.signOut(),'Logged out.'),'btn'), note);
  return h('form',{className:'pad',onSubmit:submit},
    mode!=='reset' && field('email',email,setEmail,'Email','email'),
    mode!=='forgot' && field('password',password,setPassword,mode==='reset'?'New password':'Password',mode==='in'?'current-password':'new-password'),
    button({in:'Log in',up:'Create account',forgot:'Send reset link',reset:'Save new password'}[mode],null,'btn'),
    mode==='in' && button('Sign up',()=>{setMode('up');setMsg('');}),
    mode==='in' && button('Forgot password?',()=>{setMode('forgot');setMsg('');}),
    (mode==='up'||mode==='forgot') && button('Back to log in',()=>{setMode('in');setMsg('');}),
    mode==='up' && email && button('Resend verification',()=>act(()=>sb.auth.resend({type:'signup',email,options:{emailRedirectTo:SITE}}),'If needed, a new link has been sent.')),
    note);
}
