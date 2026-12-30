// SAVORA customer app: live catalogue, episode metadata and protected playback.
const {useState,useEffect} = React;
const ui = React.createElement;
const readLocal=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key)) ?? fallback;}catch{return fallback;}};
const writeLocal=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const localKey=(kind,userId)=>userId?`savora-${kind}-${userId}`:`savora-${kind}`;
const posterFor=path=>path?sb.storage.from('posters').getPublicUrl(path).data.publicUrl:'';
const msgError=e=>e?.message || 'Something went wrong. Please try again.';
const byId=(items,id)=>items.find(x=>String(x.id)===String(id));

function Poster({drama,className=''}) {
  const url=posterFor(drama.poster_path);
  return ui('button',{className:'poster '+className,onClick:()=>location.hash='drama-'+drama.id,
    style:url?{backgroundImage:'linear-gradient(transparent 48%,#000e),url("'+url+'")'}:{backgroundImage:'linear-gradient(135deg,#28131d,#080808)'}},
    drama.title);
}
function Row({title,items}) {
  if(!items.length)return null;
  return ui('section',null,ui('h2',null,title),ui('div',{className:'row'},items.map(d=>ui(Poster,{key:d.id,drama:d}))));
}
function Home({dramas,categories,history}) {
  const [cat,setCat]=useState('All');
  const match=dramas.filter(d=>cat==='All'||d.category_name===cat);
  const recently=history.map(x=>byId(dramas,x.dramaId)).filter(Boolean);
  const popular=dramas.slice(0,10);
  const fresh=[...dramas].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at)).slice(0,10);
  return ui('div',null,
    ui('header',{className:'brand'},'SAVORA'),
    ui('div',{className:'row',style:{marginTop:14}},['All',...categories.map(c=>c.name)].map(c=>
      ui('button',{key:c,className:'chip '+(c===cat?'on':''),onClick:()=>setCat(c)},c))),
    ui(Row,{title:'Continue watching',items:recently}),
    ui(Row,{title:'Explore dramas',items:match}),
    ui(Row,{title:'New releases',items:fresh}),
    !dramas.length?ui('div',{className:'pad'},ui('h2',null,'Your next favourite story is coming soon'),ui('p',{className:'dim'},'No dramas have been published yet. Check back soon.')):null
  );
}
function Search({dramas}) {
  const [q,setQ]=useState('');
  const query=q.trim().toLowerCase();
  const found=dramas.filter(d=>(d.title+' '+d.description+' '+(d.category_name||'')).toLowerCase().includes(query));
  return ui('div',null,ui('h2',null,'Search'),
    ui('div',{className:'pad'},ui('input',{type:'search',value:q,placeholder:'Title or genre','aria-label':'Search dramas',onChange:e=>setQ(e.target.value)})),
    ui('p',{className:'pad dim'},found.length+' result(s)'),
    ui('div',{className:'grid'},found.map(d=>ui(Poster,{key:d.id,drama:d})))
  );
}
function Details({drama,episodes,list,toggle,hasPremium}) {
  const eps=episodes.filter(e=>String(e.drama_id)===String(drama.id));
  return ui('div',null,
    ui(Poster,{drama,className:'hero'}),
    ui('div',{className:'pad'},
      ui('p',{className:'dim'},(drama.category_name||'Drama')+' · '+eps.length+' episodes'),
      ui('p',null,drama.description||''),
      ui('button',{className:'btn',disabled:!eps.length,onClick:()=>location.hash='play-'+drama.id+'-'+eps[0]?.id},'Play'),
      ui('button',{className:'btn ghost',onClick:()=>toggle(drama.id)},list.includes(String(drama.id))?'Remove from My List':'Add to My List'),
      ui('button',{className:'btn ghost',onClick:()=>location.hash='home'},'Back')
    ),
    ui('h2',null,'Episodes'),
    eps.map(ep=>ui('button',{key:ep.id,className:'ep',onClick:()=>location.hash='play-'+drama.id+'-'+ep.id},
      ui('span',null,'Episode '+ep.number+(ep.title?' · '+ep.title:'')),
      ui('span',{className:'dim'},ep.is_premium&&!hasPremium?'Premium 🔒':'Play')
    )),
    !eps.length?ui('p',{className:'pad dim'},'Episodes will appear here when published.'):null
  );
}
function Player({drama,episode,episodes,hasPremium,onWatched,auto}) {
  const [src,setSrc]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(true);
  const next=episodes.find(e=>e.number>episode.number);
  useEffect(()=>{
    let live=true;
    (async()=>{
      setBusy(true);setError('');setSrc('');
      if(episode.is_premium&&!hasPremium){setError('This episode is for active premium members. Open Profile to view membership.');setBusy(false);return;}
      try{
        const {data,error}=await sb.from('episode_videos').select('video_ref,provider').eq('episode_id',episode.id).maybeSingle();
        if(error)throw error;
        if(!data?.video_ref)throw new Error('The video has not been uploaded or is not available yet.');
        if(data.provider!=='supabase')throw new Error('This video provider is not supported by the current player.');
        const signed=await sb.storage.from('videos').createSignedUrl(data.video_ref,3600);
        if(signed.error)throw signed.error;
        if(live)setSrc(signed.data.signedUrl);
      }catch(e){if(live)setError(msgError(e));}
      finally{if(live)setBusy(false);}
    })();
    return ()=>{live=false;};
  },[episode.id,hasPremium]);
  return ui('div',{className:'player'},
    src?ui('video',{src,controls:true,playsInline:true,autoPlay:true,onPlay:()=>onWatched(drama.id,episode.id),onEnded:()=>{if(auto&&next)location.hash='play-'+drama.id+'-'+next.id;}}):null,
    ui('div',{className:'top'},ui('button',{className:'chip',onClick:()=>location.hash='drama-'+drama.id},'Back'),ui('b',null,drama.title)),
    ui('div',{className:'controls'},
      ui('p',null,'Episode '+episode.number+(episode.title?' · '+episode.title:'')),
      busy?ui('p',{className:'dim'},'Loading episode…'):null,
      error?ui('p',{className:'toast',role:'status'},error):null,
      episode.is_premium?ui('p',{className:'dim'},'Premium episode'):null,
      next?ui('button',{className:'btn ghost',onClick:()=>location.hash='play-'+drama.id+'-'+next.id},'Next episode'):null
    )
  );
}
function MyList({dramas,list}) {
  const saved=dramas.filter(d=>list.includes(String(d.id)));
  return ui('div',null,ui('h2',null,'My List'),
    saved.length?ui('div',{className:'grid'},saved.map(d=>ui(Poster,{key:d.id,drama:d}))):ui('p',{className:'pad dim'},'Nothing saved yet. Open a drama and tap “Add to My List”.'));
}
function Profile({history,dramas,episodes,auto,setAuto,clearHistory,list,syncError}) {
  return ui('div',null,ui('h2',null,'Profile'),ui(Account),ui(Membership),
    ui('p',{className:'pad dim'},list.length+' saved in My List.'),
    syncError?ui('p',{className:'toast',role:'status'},'Account sync issue: '+syncError):null,
    ui('h2',null,'Settings'),
    ui('label',{className:'ep'},'Autoplay next episode',ui('input',{type:'checkbox',checked:auto,onChange:e=>setAuto(e.target.checked)})),
    ui('h2',null,'Viewing history'),
    history.length?history.map(x=>{
      const d=byId(dramas,x.dramaId), ep=byId(episodes,x.episodeId);
      return d&&ep?ui('button',{key:x.episodeId,className:'ep',onClick:()=>location.hash='play-'+d.id+'-'+ep.id},ui('span',null,d.title),ui('span',{className:'dim'},'Episode '+ep.number)):null;
    }):ui('p',{className:'pad dim'},'Play an episode and it appears here.'),
    history.length?ui('div',{className:'pad'},ui('button',{className:'btn ghost',onClick:clearHistory},'Clear history')):null
  );
}
function App() {
  const [page,setPage]=useState(location.hash.slice(1)||'home');
  const [splash,setSplash]=useState(true);
  const [dramas,setDramas]=useState([]);
  const [episodes,setEpisodes]=useState([]);
  const [categories,setCategories]=useState([]);
  const [hasPremium,setHasPremium]=useState(false);
  const [loading,setLoading]=useState(true);
  const [loadError,setLoadError]=useState('');
  const [userId,setUserId]=useState(null);
  const [syncError,setSyncError]=useState('');
  const [list,setList]=useState(()=>readLocal('savora-list',[]).map(String));
  const [history,setHistory]=useState(()=>readLocal('savora-history',[]));
  const [auto,setAutoState]=useState(()=>readLocal('savora-auto',true));
  const setAuto=v=>{setAutoState(v);writeLocal('savora-auto',v);};
  const watched=(dramaId,episodeId)=>{
    setHistory(old=>{
      const next=[{dramaId,episodeId},...old.filter(x=>String(x.episodeId)!==String(episodeId))].slice(0,50);
      writeLocal(localKey('history',userId),next);return next;
    });
    if(userId) sb.from('watch_history').upsert({user_id:userId,episode_id:Number(episodeId),position_seconds:0,updated_at:new Date().toISOString()},{onConflict:'user_id,episode_id'})
      .then(({error})=>setSyncError(error?.message||''));
  };
  const clearHistory=()=>{
    setHistory([]);writeLocal(localKey('history',userId),[]);
    if(userId) sb.from('watch_history').delete().eq('user_id',userId).then(({error})=>setSyncError(error?.message||''));
  };
  const toggle=id=>{
    const key=String(id),removing=list.includes(key),next=removing?list.filter(x=>x!==key):[...list,key];
    setList(next);writeLocal(localKey('list',userId),next);
    if(userId){
      const request=removing
        ?sb.from('favourites').delete().eq('user_id',userId).eq('drama_id',Number(id))
        :sb.from('favourites').upsert({user_id:userId,drama_id:Number(id)},{onConflict:'user_id,drama_id'});
      request.then(({error})=>setSyncError(error?.message||''));
    }
  };
  const reload=async()=>{
    setLoading(true);setLoadError('');
    try{
      const [dr,ep,cat,userResult]=await Promise.all([
        sb.from('dramas').select('*').eq('is_published',true).order('created_at',{ascending:false}),
        sb.from('episodes').select('*').eq('is_published',true).order('number'),
        sb.from('categories').select('*').order('name'),
        sb.auth.getUser()
      ]);
      if(dr.error)throw dr.error;if(ep.error)throw ep.error;if(cat.error)throw cat.error;
      const cats=cat.data||[];
      const categoryMap=Object.fromEntries(cats.map(c=>[String(c.id),c.name]));
      const rows=(dr.data||[]).map(d=>({...d,category_name:categoryMap[String(d.category_id)]||'Drama'}));
      setDramas(rows);setEpisodes(ep.data||[]);setCategories(cats);
      const user=userResult.data?.user;
      if(user){
        setUserId(user.id);
        const [sub,fav,watch]=await Promise.all([
          sb.from('savora_subscriptions').select('id,status,current_period_end')
            .eq('user_id',user.id).eq('status','active').gt('current_period_end',new Date().toISOString()).limit(1),
          sb.from('favourites').select('drama_id').eq('user_id',user.id),
          sb.from('watch_history').select('episode_id,position_seconds,updated_at').eq('user_id',user.id).order('updated_at',{ascending:false}).limit(50)
        ]);
        if(sub.error)throw sub.error;
        setHasPremium(!!sub.data?.length);
        if(fav.error||watch.error){
          setSyncError((fav.error||watch.error).message);
          setList(readLocal(localKey('list',user.id),readLocal('savora-list',[])).map(String));
          setHistory(readLocal(localKey('history',user.id),readLocal('savora-history',[])));
        }else{
          setSyncError('');
          const cloudList=(fav.data||[]).map(x=>String(x.drama_id));
          const accountList=readLocal(localKey('list',user.id),[]).map(String);
          const guestList=readLocal('savora-list',[]).map(String);
          const mergedList=[...new Set([...cloudList,...accountList,...guestList])];
          const cloudListSet=new Set(cloudList);
          const missingFavourites=mergedList.filter(id=>!cloudListSet.has(id)).map(id=>({user_id:user.id,drama_id:Number(id)}));
          if(missingFavourites.length){
            const {error}=await sb.from('favourites').upsert(missingFavourites,{onConflict:'user_id,drama_id'});
            if(error)setSyncError(error.message);
          }
          setList(mergedList);writeLocal(localKey('list',user.id),mergedList);

          const remoteHistory=(watch.data||[]).map(item=>{
            const episode=byId(ep.data||[],item.episode_id);
            return episode?{dramaId:episode.drama_id,episodeId:episode.id}:null;
          }).filter(Boolean);
          const accountHistory=readLocal(localKey('history',user.id),[]);
          const guestHistory=readLocal('savora-history',[]);
          const historyMap=new Map();
          [...remoteHistory,...accountHistory,...guestHistory].forEach(item=>{
            if(item?.episodeId!=null&&!historyMap.has(String(item.episodeId)))historyMap.set(String(item.episodeId),item);
          });
          const mergedHistory=[...historyMap.values()].slice(0,50);
          const remoteIds=new Set(remoteHistory.map(item=>String(item.episodeId)));
          const pendingHistory=[...accountHistory,...guestHistory].filter((item,index,all)=>
            item?.episodeId!=null&&!remoteIds.has(String(item.episodeId))&&
            all.findIndex(other=>String(other?.episodeId)===String(item.episodeId))===index&&
            byId(ep.data||[],item.episodeId)
          );
          if(pendingHistory.length){
            const {error}=await sb.from('watch_history').upsert(pendingHistory.map(item=>({
              user_id:user.id,episode_id:Number(item.episodeId),position_seconds:0,updated_at:new Date().toISOString()
            })),{onConflict:'user_id,episode_id'});
            if(error)setSyncError(error.message);
          }
          setHistory(mergedHistory);writeLocal(localKey('history',user.id),mergedHistory);
        }
      }else{
        setUserId(null);setHasPremium(false);
        setList(readLocal('savora-list',[]).map(String));
        setHistory(readLocal('savora-history',[]));
        setSyncError('');
      }
    }catch(e){setLoadError(msgError(e));}
    finally{setLoading(false);}
  };
  useEffect(()=>{
    const go=()=>{setPage(location.hash.slice(1)||'home');window.scrollTo(0,0);};
    window.addEventListener('hashchange',go);
    const timer=setTimeout(()=>setSplash(false),1200);
    reload();
    const {data:authListener}=sb.auth.onAuthStateChange(()=>setTimeout(reload,0));
    return ()=>{window.removeEventListener('hashchange',go);clearTimeout(timer);authListener.subscription.unsubscribe();};
  },[]);
  const pageDrama=page.startsWith('drama-')?byId(dramas,page.slice(6)):null;
  const match=page.match(/^play-(\d+)-(\d+)$/);
  const playDrama=match?byId(dramas,match[1]):null;
  const playEpisode=match?byId(episodes,match[2]):null;
  let screen=ui(Home,{dramas,categories,history});
  if(pageDrama)screen=ui(Details,{drama:pageDrama,episodes,list,toggle,hasPremium});
  else if(playDrama&&playEpisode&&String(playEpisode.drama_id)===String(playDrama.id))screen=ui(Player,{drama:playDrama,episode:playEpisode,episodes:episodes.filter(e=>String(e.drama_id)===String(playDrama.id)),hasPremium,onWatched:watched,auto});
  else if(page==='search')screen=ui(Search,{dramas});
  else if(page==='list')screen=ui(MyList,{dramas,list});
  else if(page==='profile')screen=ui(Profile,{history,dramas,episodes,auto,setAuto,clearHistory,list,syncError});
  else if(page==='admin')screen=ui(Admin);
  return ui('div',{className:'app'},
    splash?ui('div',{className:'splash'},ui('div',{className:'brand'},'SAVORA'),ui('p',null,'Every Second Tells a Story.')):null,
    ui('main',{className:'screen',key:page},
      loading?ui('p',{className:'pad dim'},'Loading SAVORA…'):null,
      loadError?ui('div',{className:'pad'},ui('p',{className:'toast',role:'alert'},loadError),ui('button',{className:'btn ghost',onClick:reload},'Retry')):null,
      !loading&&!loadError?screen:null
    ),
    !match?ui('nav',null,[['home','Home'],['search','Search'],['list','My List'],['profile','Profile']].map(([id,label])=>
      ui('button',{key:id,className:page===id?'cur':'',onClick:()=>location.hash=id},label))):null
  );
}
ReactDOM.createRoot(document.getElementById('root')).render(ui(App));
