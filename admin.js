// SAVORA AI Stories admin dashboard.
// This UI is only a convenience layer; Supabase RLS and admin RPCs enforce permissions.
function Admin(){
  const {useState,useEffect}=React;
  const [access,setAccess]=useState('checking');
  const [message,setMessage]=useState('');
  useEffect(()=>{
    let active=true;
    (async()=>{
      try{
        const {data:{user},error:userError}=await sb.auth.getUser();
        if(userError) throw userError;
        if(!user){if(active){setAccess('denied');setMessage('Please sign in with your SAVORA administrator account.');}return;}
        const {data:admin,error}=await sb.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();
        if(error) throw error;
        if(!active)return;
        if(!admin){setAccess('denied');setMessage('This account does not have administrator access.');return;}
        setAccess('allowed');
      }catch(error){
        if(active){setAccess('error');setMessage(error?.message||'Could not verify administrator access.');}
      }
    })();
    return ()=>{active=false;};
  },[]);
  if(access==='checking') return h('section',{className:'s-admin-page'},h('p',{className:'pad'},'Verifying administrator access…'));
  if(access!=='allowed') return h('section',{className:'s-admin-page'},h('h2',null,'SAVORA Admin'),h('p',{className:'pad',role:'status'},message));
  return h('section',{className:'s-admin-page'},
    h('div',{className:'s-admin-heading'},
      h('p',{className:'s-eyebrow'},'SAVORA CONTROL CENTRE'),
      h('h1',null,'AI Stories Admin'),
      h('p',{className:'s-admin-description'},'Manage the platform wallet, coin settings and payment activity.')
    ),
    h('div',{className:'s-admin-overview'},
      h('div',null,h('span',null,'PLATFORM'),h('b',null,'AI Stories')),
      h('div',null,h('span',null,'ACCESS'),h('b',null,'Administrator')),
      h('div',null,h('span',null,'CONTENT FORMAT'),h('b',null,'Interactive stories'))
    ),
    h(AdminBilling)
  );
}
