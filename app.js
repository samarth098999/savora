// Public values, safe in frontend code. Never put a secret or service_role key here.
const {useState, useEffect} = React;

/* 1. DATA: edit titles here */
const DRAMAS = [
 ['The Borrowed Bride','Romance','#8e1230',24,'A florist agrees to a one-month marriage and finds the contract hides her own family name.'],
 ['Midnight Heir','Revenge','#3b1c6b',30,'A night-shift driver learns he owns the company that ruined his mother.'],
 ['Salt and Silk','Family','#0f5a57',18,'Two sisters fight to keep their late father’s tailoring shop.'],
 ['Last Train to Vizag','Thriller','#123a75',20,'A passenger vanishes, and only one woman remembers him.'],
 ['His Second Signature','Romance','#7a2e12',26,'Her ex returns as the only lawyer who can save her home.'],
 ['The Quiet Witness','Thriller','#2f3b45',22,'A sound engineer hears a secret hidden in an old recording.'],
 ['Crown of Ashes','Revenge','#6b0f0f',28,'A disgraced chef returns under a new name.'],
 ['Sunday at Amma’s','Family','#6a5208',16,'Every week, one more relative brings a confession to lunch.']
].map((d,id)=>({id,title:d[0],cat:d[1],color:d[2],eps:d[3],story:d[4]}));
const CATS = ['All','Romance','Revenge','Thriller','Family'];

const load=(k,f)=>{ try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };
const save=(k,v)=>{ try { localStorage.setItem(k,JSON.stringify(v)); } catch {} };
const art=d=>`linear-gradient(transparent 50%,#000e),url(${IMAGES[d.id]})`;
const open=d=>location.hash='drama-'+d.id;
function loadList(){ try { return JSON.parse(localStorage.getItem('savora-list')) || []; } catch { return []; } }

/* 2. REUSABLE PIECES */
function Poster({d, className=''}){
  return h('button',{className:'poster '+className, onClick:()=>location.hash='drama-'+d.id,
    style:{backgroundImage:art(d)}}, d.title);
}
const Row = ({title,items}) => h('section',null, h('h2',null,title),
  h('div',{className:'row'}, items.map(d=>h(Poster,{key:d.id,d}))));

/* 3. SCREENS */
function Home({history}){
  const [cat,setCat]=useState('All');
  const match=d=>cat==='All'||d.cat===cat;
  const liked=history.map(x=>DRAMAS[x.id].cat);
  const rows=[['Trending now',[1,3,6,0,5]],['Popular',[4,0,2,6,7]],['New releases',[7,6,5,4,3]],
    ['Recommended',[...DRAMAS].sort((a,b)=>liked.includes(b.cat)-liked.includes(a.cat)).map(d=>d.id).slice(0,5)]];
  return h('div',null, h('header',{className:'brand'},'SAVORA'),
    h('div',{className:'banners'}, [0,1,6].map(i=>h(Poster,{key:i,d:DRAMAS[i],className:'hero'}))),
    h('div',{className:'row',style:{marginTop:14}}, CATS.map(c=>h('button',{key:c,className:'chip '+(c===cat?'on':''),onClick:()=>setCat(c)},c))),
    rows.map(([t,ids])=>{const items=ids.map(i=>DRAMAS[i]).filter(match); return items.length?h(Row,{key:t,title:t,items}):null;}));
}
function Search(){
  const [q,setQ]=useState('');
  const t=q.trim().toLowerCase();
  const found=DRAMAS.filter(d=>(d.title+' '+d.cat).toLowerCase().includes(t));
  const tips=t?found.slice(0,3).map(d=>d.title):CATS.slice(1);
  return h('div',null, h('h2',null,'Search'),
    h('div',{className:'pad'},h('input',{type:'search',value:q,placeholder:'Title or genre','aria-label':'Search dramas',onChange:e=>setQ(e.target.value)})),
    h('div',{className:'row'},tips.map(x=>h('button',{key:x,className:'chip',onClick:()=>setQ(x)},x))),
    h('p',{className:'pad dim'}, found.length?found.length+' result(s)':'No match. Try a genre such as Romance.'),
    h('div',{className:'grid'},found.map(d=>h(Poster,{key:d.id,d}))));
}
function Player({d,ep,auto,watched}){
  const ref=React.useRef();
  const [playing,setPlaying]=useState(false);
  const [time,setTime]=useState(0);
  const [len,setLen]=useState(8);
  const go=n=>location.replace('#play-'+d.id+'-'+n);
  const flip=()=>{const v=ref.current; v.paused?v.play().catch(()=>{}):v.pause();};
  return h('div',{className:'player'},
    h('video',{ref,src:CLIPS[(d.id+ep)%CLIPS.length],playsInline:true,muted:true,autoPlay:true,onClick:flip,
      onPlay:()=>{setPlaying(true);watched(d.id,ep);},onPause:()=>setPlaying(false),
      onTimeUpdate:e=>setTime(e.target.currentTime),
      onLoadedMetadata:e=>{if(isFinite(e.target.duration))setLen(e.target.duration);},
      onEnded:()=>{if(auto&&ep<d.eps)go(ep+1);}}),
    h('div',{className:'top'},h('button',{className:'chip',onClick:()=>open(d)},'Back'),h('b',null,d.title)),
    h('div',{className:'controls'},
      h('p',null,`Episode ${ep} of ${d.eps} (test clip, no sound)`),
      h('input',{type:'range',min:0,max:len,step:.1,value:time,'aria-label':'Progress',onChange:e=>{ref.current.currentTime=+e.target.value;setTime(+e.target.value);}}),
      h('button',{className:'btn ghost',disabled:ep===1,onClick:()=>go(ep-1)},'Previous'),
      h('button',{className:'btn',onClick:flip},playing?'Pause':'Play'),
      h('button',{className:'btn ghost',disabled:ep===d.eps,onClick:()=>go(ep+1)},'Next episode')));
}
function Profile({history,auto,setAuto,clearHistory,list}){
  return h('div',null, h('h2',null,'Profile'),
    h(Account),
    h('p',{className:'pad dim'},`${list.length} saved in My List. My List and history are still stored on this device only.`),
    h('button',{className:'btn',onClick:()=>location.hash='subscribe'},'SAVORA Premium · Subscription'),
    h('h2',null,'Settings'),
    h('label',{className:'ep'},'Autoplay next episode',h('input',{type:'checkbox',checked:auto,onChange:e=>setAuto(e.target.checked)})),
    h('h2',null,'Viewing history'),
    history.length?history.map(x=>h('button',{key:x.id,className:'ep',onClick:()=>location.hash=`play-${x.id}-${x.ep}`},
      h('span',null,DRAMAS[x.id].title),h('span',{className:'dim'},'Episode '+x.ep)))
      :h('p',{className:'pad dim'},'Play an episode and it appears here.'),
    history.length?h('div',{className:'pad'},h('button',{className:'btn ghost',onClick:clearHistory},'Clear history')):null);
}
function Details({d, list, toggle}){
    const saved = list.includes(d.id);
  return h('div',null,
    h(Poster,{d,className:'hero'}),
    h('div',{className:'pad'},
      h('p',{className:'dim'},`${d.cat}, ${d.eps} episodes (sample)`),
      h('p',null,d.story),
      h('button',{className:'btn',onClick:()=>location.hash=`play-${d.id}-1`},'Play'),
      h('button',{className:'btn ghost',onClick:()=>toggle(d.id)}, saved?'Remove from My List':'Add to My List'),
      h('button',{className:'btn ghost',onClick:()=>history.back()},'Back')),
    h('h2',null,'Episodes'),
    Array.from({length:d.eps},(_,i)=>h('button',{key:i,className:'ep',
      onClick:()=>location.hash=`play-${d.id}-${i+1}`},
      h('span',null,'Episode '+(i+1)), h('span',{className:'dim'},'Play'))));
}
function MyList({list}){
  return h('div',null, h('h2',null,'My List'),
    list.length ? h('div',{className:'grid'}, DRAMAS.filter(d=>list.includes(d.id)).map(d=>h(Poster,{key:d.id,d})))
    : h('p',{className:'pad dim'},'Nothing saved yet. Open a drama and tap “Add to My List”.'));
}

/* 4. APP: splash, navigation, saved list */
function App(){
  const [page,setPage] = useState(location.hash.slice(1)||'home');
  const [splash,setSplash] = useState(true);
  const [list,setList] = useState(loadList);
  const [history,setHistory] = useState(()=>load('savora-history',[]));
  const [auto,setAutoState] = useState(()=>load('savora-auto',true));
  const setAuto=v=>{setAutoState(v);save('savora-auto',v);};
  const watched=(id,ep)=>setHistory(old=>{const n=[{id,ep},...old.filter(x=>x.id!==id)];save('savora-history',n);return n;});
  const clearHistory=()=>{setHistory([]);save('savora-history',[]);};
  useEffect(()=>{
    const go=()=>{setPage(location.hash.slice(1)||'home'); scrollTo(0,0);};
    addEventListener('hashchange',go);
    const t=setTimeout(()=>setSplash(false),1800);
    return ()=>{removeEventListener('hashchange',go); clearTimeout(t);};
  },[]);
  const toggle = id => {
    const next = list.includes(id) ? list.filter(x=>x!==id) : [...list,id];
    setList(next);
    try { localStorage.setItem('savora-list',JSON.stringify(next)); } catch {}
  };
  const drama = page.startsWith('drama-') && DRAMAS[page.slice(6)];
  const [,pid,pep]=page.match(/^play-(\d+)-(\d+)$/)||[];
  let screen = h(Home,{history});
  if (pid && DRAMAS[pid]) screen = h(Player,{d:DRAMAS[pid],ep:+pep,auto,watched});
  else if (drama) screen = h(Details,{d:drama,list,toggle});
  else if (page==='list') screen = h(MyList,{list});
  else if (page==='search') screen = h(Search);
  else if (page==='admin' || page==='admin-billing') screen = h(Admin);
  else if (page==='subscribe') screen = h(SubscriptionScreen);
  else if (page==='profile') screen = h(Profile,{history,auto,setAuto,clearHistory,list});
  return h('div',{className:'app'},
    splash && h('div',{className:'splash'}, h('div',{className:'brand'},'SAVORA'), h('p',null,'Every Second Tells a Story.')),
    h('main',{className:'screen',key:page},screen),
    !pid && h('nav',null, [['home','Home'],['search','Search'],['list','My List'],['profile','Profile']].map(([id,label])=>
      h('button',{key:id,className:page===id?'cur':'',onClick:()=>location.hash=id},label))));
}
ReactDOM.createRoot(document.getElementById('root')).render(h(App));
