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
  const [showPassword,setShowPassword]=useState(false);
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
  const deleteAccount=async()=>{
    const confirmed=window.confirm('Permanently delete your SAVORA account and linked account data? This cannot be undone.');
    if(!confirmed) return;
    setBusy(true); setMsg('Deleting your account…');
    try {
      const {data,error}=await sb.functions.invoke('delete-account',{body:{confirm:'DELETE_MY_ACCOUNT'}});
      if(error) throw error;
      if(!data?.success) throw new Error(data?.error||'Account deletion could not be confirmed.');
      await sb.auth.signOut({scope:'local'});
      localStorage.removeItem('savora-interactive-v1');
      localStorage.removeItem('savora-language-v1');
      location.href='/delete-account.html?status=deleted';
    } catch(e) {
      setMsg(e?.message||'Could not delete your account. Please try again.');
    } finally { setBusy(false); }
  };
  const submit=async e=>{ e.preventDefault();
    if(mode==='forgot') return act(()=>sb.auth.resetPasswordForEmail(email,{redirectTo:SITE}),'If that email has an account, a reset link is on its way.');
    if(short()) return;
    if(mode==='reset'){ if(await act(()=>sb.auth.updateUser({password}),'Password changed.')){authState.recovery=false;setMode('in');setPassword('');} return; }
    if(mode==='up') return act(()=>sb.auth.signUp({email,password,options:{emailRedirectTo:SITE}}),'Check your email for a verification link.');
    await act(()=>sb.auth.signInWithPassword({email,password}),''); setPassword('');
  };
  const field=(type,value,set,label,auto)=>h('input',{type:type==='password'&&showPassword?'text':type,value,required:true,placeholder:label,'aria-label':label,autoComplete:auto,onChange:e=>set(e.target.value)});
  const button=(label,onClick,cls='btn ghost')=>h('button',{type:onClick?'button':'submit',className:cls,disabled:busy,onClick},label);
  const note=msg?h('p',{role:'status'},msg):null;
  const brand=h('div',{className:'auth-brand'},h('span',{className:'auth-mark'},'S'),h('div',null,h('b',null,'SAVORA'),h('small',null,'AI STORIES')));
  if(user && mode!=='reset') return h('main',{className:'auth-shell'},h('section',{className:'auth-card auth-account'},brand,
    h('div',{className:'auth-heading'},h('p',{className:'auth-kicker'},'YOUR ACCOUNT'),h('h1',null,'Welcome back'),h('p',null,'Your stories are waiting for you.')),
    h('p',null,'Logged in as '+user.email, admin?h('span',{className:'chip on',style:{marginLeft:8}},'Admin'):null),
    h('p',{className:'dim'},user.email_confirmed_at?'Email verified':'Email not verified'),
    h('input',{type:'text',value:name,maxLength:40,placeholder:'Display name','aria-label':'Display name',onChange:e=>setName(e.target.value)}),
    admin && button('Admin dashboard',()=>{location.hash='admin';},'btn'),
    button('Save name',()=>{const displayName=name.trim();if(!displayName){setMsg('Please enter a display name.');return;}return act(()=>sb.from('profiles').upsert({id:user.id,display_name:displayName},{onConflict:'id'}).select('id').single(),'Name saved.');}),
    button('Delete account',deleteAccount,'btn ghost'),
    h('div',{className:'auth-legal-links',style:{marginTop:18,paddingTop:16,borderTop:'1px solid rgba(255,255,255,.12)',display:'flex',gap:12,flexWrap:'wrap',justifyContent:'center',fontSize:13}},
      h('a',{href:'/privacy.html'},'Privacy Policy'),
      h('a',{href:'/terms.html'},'Terms & Conditions'),
      h('a',{href:'/delete-account.html'},'Account Deletion'),
      h('a',{href:'/contact.html'},'Contact & Support')),
    button('Log out',()=>act(()=>sb.auth.signOut(),'Logged out.'),'btn ghost'), note));
  const heading=mode==='up'?['CREATE YOUR ACCOUNT','Join the story.','Create your account and discover worlds made for you.']:mode==='forgot'?['ACCOUNT RECOVERY','Reset password','We’ll send you a secure link to reset your password.']:mode==='reset'?['NEW PASSWORD','A fresh start.','Choose a new password for your SAVORA account.']:['WELCOME BACK','Stories that feel yours.','Sign in to continue your next chapter.'];
  return h('main',{className:'auth-shell'},h('section',{className:'auth-card'},brand,
    h('div',{className:'auth-heading'},h('p',{className:'auth-kicker'},heading[0]),h('h1',null,heading[1]),h('p',null,heading[2])),
    h('form',{className:'auth-form',onSubmit:submit},
      mode!=='reset' && field('email',email,setEmail,'Email address','email'),
      mode!=='forgot' && h('div',{className:'auth-password-wrap'},field('password',password,setPassword,mode==='reset'?'New password':'Password',mode==='in'?'current-password':'new-password'),
        h('button',{type:'button',className:'auth-show-password',onClick:()=>setShowPassword(v=>!v),'aria-label':showPassword?'Hide password':'Show password'},showPassword?'Hide':'Show')),
      button({in:'Log in',up:'Create account',forgot:'Send reset link',reset:'Save new password'}[mode],null,'btn'),
      mode==='in' && button('Create an account',()=>{setMode('up');setMsg('');},'btn ghost'),
      mode==='in' && button('Forgot password?',()=>{setMode('forgot');setMsg('');},'btn text-btn'),
      (mode==='up'||mode==='forgot') && button('Back to log in',()=>{setMode('in');setMsg('');},'btn ghost'),
      mode==='up' && email && button('Resend verification email',()=>act(()=>sb.auth.resend({type:'signup',email,options:{emailRedirectTo:SITE}}),'If needed, a new link has been sent.'),'btn text-btn'),
      note)));
}
