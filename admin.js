// SAVORA AI Stories administrator workspace.
// All privileged access is enforced by Supabase RLS and admin-only database functions.
function Admin(){
  const {useState,useEffect}=React;
  const [access,setAccess]=useState('checking');
  const [tab,setTab]=useState('overview');
  const [stats,setStats]=useState(null);
  const [stories,setStories]=useState([]);
  const [users,setUsers]=useState([]);
  const [reports,setReports]=useState([]);
  const [storyFilter,setStoryFilter]=useState('all');
  const [storySearch,setStorySearch]=useState('');
  const [userSearch,setUserSearch]=useState('');
  const [expanded,setExpanded]=useState('');
  const [busy,setBusy]=useState(false);
  const [msg,setMsg]=useState('');
  const [loading,setLoading]=useState(false);

  const loadStats=async()=>{
    const {data,error}=await sb.rpc('savora_admin_dashboard_stats');
    if(error)throw error;
    setStats(data);
  };
  const loadStories=async()=>{
    const {data,error}=await sb.from('story_worlds')
      .select('id,title,description,genre,opening_scene,status,content_rating,created_at,published_at,owner_id')
      .order('created_at',{ascending:false}).limit(100);
    if(error)throw error;
    setStories(data||[]);
  };
  const loadReports=async()=>{
    const {data,error}=await sb.from('content_reports')
      .select('id,report_type,story_id,story_title,language,reported_text,reason,status,created_at')
      .order('created_at',{ascending:false}).limit(100);
    if(error)throw error;
    setReports(data||[]);
  };
  const loadUsers=async()=>{
    const {data,error}=await sb.from('profiles')
      .select('id,display_name,created_at').order('created_at',{ascending:false}).limit(100);
    if(error)throw error;
    setUsers(data||[]);
  };
  const refresh=async()=>{
    setLoading(true);setMsg('');
    try{await Promise.all([loadStats(),loadStories(),loadUsers(),loadReports()]);}
    catch(e){setMsg(e.message||'Could not load SAVORA admin data.');}
    finally{setLoading(false);}
  };

  useEffect(()=>{
    let active=true;
    (async()=>{
      try{
        const {data:{user},error:userError}=await sb.auth.getUser();
        if(userError)throw userError;
        if(!user){if(active){setAccess('denied');setMsg('Please sign in with your SAVORA administrator account.');}return;}
        if(!user.email_confirmed_at){if(active){setAccess('denied');setMsg('Verify your SAVORA account email before requesting administrator access.');}return;}
        const {data:admin,error}=await sb.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();
        if(error)throw error;
        if(!admin){if(active){setAccess('denied');setMsg('This account does not have administrator access.');}return;}
        if(active)setAccess('allowed');
      }catch(e){if(active){setAccess('error');setMsg(e.message||'Could not verify administrator access.');}}
    })();
    return ()=>{active=false;};
  },[]);
  useEffect(()=>{if(access==='allowed')refresh();},[access]);

  const changeReportStatus=async(report,status)=>{
    setBusy(true);setMsg('');
    try{
      const {error}=await sb.from('content_reports').update({status}).eq('id',report.id);
      if(error)throw error;
      setMsg('Report status updated.');
      await loadReports();
    }catch(e){setMsg(e.message||'Could not update this report.');}
    finally{setBusy(false);}
  };

  const changeStatus=async(story,status)=>{
    setBusy(true);setMsg('');
    try{
      const update={status,published_at:status==='published'?(story.published_at||new Date().toISOString()):status==='draft'?null:story.published_at};
      const {error}=await sb.from('story_worlds').update(update).eq('id',story.id);
      if(error)throw error;
      setMsg('Story status updated.');
      await Promise.all([loadStories(),loadStats()]);
    }catch(e){setMsg(e.message||'Could not update this story.');}
    finally{setBusy(false);}
  };

  if(access==='checking')return h('section',{className:'s-admin-page'},h('p',{className:'pad'},'Verifying administrator access…'));
  if(access!=='allowed')return h('section',{className:'s-admin-page'},h('h2',null,'SAVORA Admin'),h('p',{className:'pad',role:'status'},msg||'Administrator access required.'));

  const nav=[['overview','Overview'],['stories','Story management'],['reports','Content reports'],['users','Users'],['wallet','Coins & payments']];
  const metric=(label,value,detail)=>h('article',{className:'sav-admin-metric'},h('span',null,label),h('b',null,value==null?'—':Number(value).toLocaleString()),h('small',null,detail));
  const filteredStories=stories.filter(s=>(storyFilter==='all'||s.status===storyFilter)&&(!storySearch||[s.title,s.genre,s.owner_id].join(' ').toLowerCase().includes(storySearch.toLowerCase())));
  const filteredUsers=users.filter(u=>!userSearch||[u.display_name||'',u.id].join(' ').toLowerCase().includes(userSearch.toLowerCase()));
  const reportCard=report=>h('article',{className:'sav-admin-story',key:report.id},
    h('div',{className:'sav-admin-story-head'},
      h('div',null,h('b',null,(report.report_type==='ai_reply'?'AI reply':'Community story')+' · '+report.story_title),h('span',null,report.language+' · '+new Date(report.created_at).toLocaleString())),
      h('span',{className:'sav-admin-status '+report.status},report.status)
    ),
    h('p',null,'Reason: '+report.reason),
    h('div',{className:'sav-admin-preview'},h('b',null,'Reported content'),h('p',null,report.reported_text)),
    h('div',{className:'sav-admin-actions'},
      report.status!=='reviewing'?h('button',{className:'btn ghost',disabled:busy,onClick:()=>changeReportStatus(report,'reviewing')},'Mark reviewing'):null,
      report.status!=='resolved'?h('button',{className:'btn',disabled:busy,onClick:()=>changeReportStatus(report,'resolved')},'Resolve'):null,
      report.status!=='dismissed'?h('button',{className:'btn ghost',disabled:busy,onClick:()=>changeReportStatus(report,'dismissed')},'Dismiss'):null
    )
  );
  const storyCard=story=>h('article',{className:'sav-admin-story',key:story.id},
    h('div',{className:'sav-admin-story-head'},
      h('div',null,h('b',null,story.title),h('span',null,(story.genre||'Story')+' · '+(story.content_rating||'teen'))),
      h('span',{className:'sav-admin-status '+story.status},story.status)
    ),
    h('p',null,story.description||'No description added yet.'),
    h('small',null,'Created '+new Date(story.created_at).toLocaleDateString()+' · Creator '+story.owner_id),
    h('button',{className:'btn ghost sav-admin-review',onClick:()=>setExpanded(expanded===story.id?'':story.id)},expanded===story.id?'Hide story preview':'Review story'),
    expanded===story.id?h('div',{className:'sav-admin-preview'},h('b',null,'Opening scene'),h('p',null,story.opening_scene),h('b',null,'Story ID'),h('small',null,story.id)):null,
    h('div',{className:'sav-admin-actions'},
      story.status!=='published'?h('button',{className:'btn',disabled:busy,onClick:()=>changeStatus(story,'published')},'Publish'):h('button',{className:'btn ghost',disabled:busy,onClick:()=>changeStatus(story,'draft')},'Unpublish'),
      story.status!=='archived'?h('button',{className:'btn ghost',disabled:busy,onClick:()=>changeStatus(story,'archived')},'Archive'):h('button',{className:'btn ghost',disabled:busy,onClick:()=>changeStatus(story,'draft')},'Restore to drafts')
    )
  );

  return h('section',{className:'s-admin-page sav-admin'},
    h('div',{className:'sav-admin-header'},
      h('div',null,h('p',{className:'s-eyebrow'},'SAVORA CONTROL CENTRE'),h('h1',null,'AI Stories Admin'),h('p',null,'Manage stories, creators, users and platform payments.')),
      h('button',{className:'btn ghost',disabled:loading,onClick:refresh},loading?'Refreshing…':'Refresh')
    ),
    h('nav',{className:'sav-admin-tabs','aria-label':'Admin sections'},nav.map(([id,label])=>h('button',{key:id,className:tab===id?'active':'',onClick:()=>{setTab(id);setMsg('');}},label))),
    msg?h('p',{className:'toast',role:'status'},msg):null,
    tab==='overview'?h('div',{className:'sav-admin-content'},
      h('div',{className:'sav-admin-metrics'},
        metric('Total users',stats?.users,'Registered profiles'),
        metric('Total stories',stats?.stories,'Creator and platform stories'),
        metric('Published',stats?.published_stories,'Visible in discovery'),
        metric('Draft review',stats?.draft_stories,'Awaiting publishing'),
        metric('Story sessions',stats?.sessions,'Interactive sessions'),
        metric('Story messages',stats?.messages,'User and character turns'),
        metric('Story choices',stats?.choices,'Choices recorded'),
        metric('Archived',stats?.archived_stories,'Not shown in discovery')
      ),
      h('div',{className:'sav-admin-panel'},h('h2',null,'Needs review'),h('p',null,'Draft stories are not visible in the public story catalogue. Review the opening scene and description before publishing.'),h('button',{className:'btn',onClick:()=>setTab('stories')},'Review stories'))
    ):null,
    tab==='reports'?h('div',{className:'sav-admin-content'},
      h('div',{className:'sav-admin-section-title'},h('div',null,h('h2',null,'Content reports'),h('p',null,'Review AI replies and community stories reported by users. Take action promptly and record the outcome.')),h('span',null,reports.length+' loaded')),
      reports.length?reports.map(reportCard):h('p',{className:'pad'},'No content reports have been submitted.')
    ):null,
    tab==='stories'?h('div',{className:'sav-admin-content'},
      h('div',{className:'sav-admin-section-title'},h('div',null,h('h2',null,'Story management'),h('p',null,'Review creator submissions and manage what appears in discovery.')),h('span',null,stories.length+' loaded')),
      h('input',{className:'sav-admin-search',value:storySearch,onChange:e=>setStorySearch(e.target.value),placeholder:'Search title, genre or creator ID…'}),
      h('div',{className:'sav-admin-filters'},[['all','All'],['draft','Drafts'],['published','Published'],['archived','Archived']].map(([v,label])=>h('button',{key:v,className:storyFilter===v?'active':'',onClick:()=>setStoryFilter(v)},label))),
      filteredStories.length?filteredStories.map(storyCard):h('p',{className:'pad'},'No stories match this filter.')
    ):null,
    tab==='users'?h('div',{className:'sav-admin-content'},
      h('div',{className:'sav-admin-section-title'},h('div',null,h('h2',null,'Users'),h('p',null,'Basic account directory. Private story conversations are not exposed here.')),h('span',null,users.length+' loaded')),
      h('input',{className:'sav-admin-search',value:userSearch,onChange:e=>setUserSearch(e.target.value),placeholder:'Search display name or account ID…'}),
      filteredUsers.length?h('div',{className:'sav-admin-user-list'},filteredUsers.map(u=>h('article',{className:'sav-admin-user',key:u.id},h('div',null,h('b',null,u.display_name||'SAVORA user'),h('small',null,u.id),h('small',null,'Joined '+new Date(u.created_at).toLocaleDateString())),h('button',{className:'btn ghost',onClick:()=>{GenUICopySafe(u.id);}},'Copy ID')))):h('p',{className:'pad'},'No users found.')
    ):null,
    tab==='wallet'?h('div',{className:'sav-admin-content'},h(AdminBilling)):null
  );
}
function GenUICopySafe(value){
  if(navigator.clipboard?.writeText)navigator.clipboard.writeText(value).catch(()=>{});
}
