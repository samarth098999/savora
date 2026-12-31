// SAVORA Interactive Stories — browser MVP. AI replies require the deployed story-chat Edge Function.
const {useState,useEffect}=React;
const h=React.createElement;
const KEY='savora-interactive-v1';
const starterStories=[
 {id:'midnight-library',title:'The Midnight Library',genre:'Mystery',tag:'A secret after closing time',cover:'linear-gradient(145deg,#17243b,#8b5c79)',intro:'Rain taps against the library windows. You are the new night assistant. At exactly midnight, a book slides from a locked shelf and opens to a page with your name on it.',cast:[{name:'Aarav',role:'The quiet archivist',voice:'observant and guarded'},{name:'Mira',role:'A curious journalist',voice:'bold and quick-witted'}]},
 {id:'crown-of-embers',title:'Crown of Embers',genre:'Fantasy',tag:'A kingdom waiting for its heir',cover:'linear-gradient(145deg,#341b30,#d0783f)',intro:'The palace bells ring as a letter sealed in gold arrives. The royal council says the old prophecy is real—and they need your decision before sunrise.',cast:[{name:'Prince Kael',role:'The reluctant heir',voice:'formal but thoughtful'},{name:'Ilyra',role:'The palace mage',voice:'mysterious and direct'}]},
 {id:'second-chance',title:'One More Tomorrow',genre:'Drama',tag:'A friendship tested by a secret',cover:'linear-gradient(145deg,#183d46,#b77c83)',intro:'On the first day of the school arts festival, your oldest friend returns after months away. They have a reason for leaving, but they are not ready to tell you.',cast:[{name:'Rhea',role:'Your childhood friend',voice:'warm, nervous and sincere'},{name:'Dev',role:'The student editor',voice:'curious and diplomatic'}]},
 {id:'star-crossed-campus',title:'The Campus Equation',genre:'Campus',tag:'A gentle slow-burn school story',cover:'linear-gradient(145deg,#283c65,#b77a9b)',intro:'You and your debate-club rival are assigned to organise the annual showcase together. A missing notebook and a rain-soaked afternoon make the partnership unexpectedly interesting.',cast:[{name:'Aanya',role:'Your debate-club rival',voice:'clever, competitive and kind beneath it'},{name:'Rehan',role:'The event coordinator',voice:'friendly and upbeat'}]}
];
const genres=['All','Drama','Fantasy','Mystery','Thriller','Horror','Mythology','Crime','Campus','Friendship'];
const initial=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{stories:starterStories,sessions:{},saved:[],custom:[]}}catch{return {stories:starterStories,sessions:{},saved:[],custom:[]}}};
function App(){
 const [db,setDb]=useState(initial),[page,setPage]=useState('discover'),[genre,setGenre]=useState('All'),[active,setActive]=useState(null),[character,setCharacter]=useState(''),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[creator,setCreator]=useState({title:'',genre:'Fantasy',intro:'',character:'',personality:''});
 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(db))},[db]);
 const story=db.stories.find(s=>s.id===active);
 const session=story?(db.sessions[story.id]||[]):[];
 const updateSession=items=>setDb(old=>({...old,sessions:{...old.sessions,[active]:items}}));
 const start=s=>{setActive(s.id);setCharacter(s.cast?.[0]?.name||'');setPage('story');setNotice('')};
 const send=async text=>{const line=text.trim();if(!line||busy||!story)return;const who=character||story.cast?.[0]?.name||'Guide';const next=[...session,{role:'user',text:line},{role:'assistant',text:'…',pending:true}];updateSession(next);setDraft('');setBusy(true);setNotice('');
   try{
    const {data,error}=await sb.functions.invoke('story-chat',{body:{story:{title:story.title,genre:story.genre,intro:story.intro},cast:story.cast||[],character:who,history:session.slice(-16).map(m=>({role:m.role,content:m.text})),message:line}});
    if(error)throw error;
    if(!data?.reply)throw new Error('The story service returned no reply.');
    updateSession([...next.slice(0,-1),{role:'assistant',text:data.reply}]);
   }catch(e){
    const msg=e?.message||'The AI story service is not connected yet.';
    updateSession([...next.slice(0,-1),{role:'assistant',text:'Your choice has been saved. AI replies are not connected yet—deploy the story-chat function and add the OPENAI_API_KEY secret to enable live conversations.'}]);
    setNotice(msg);
   }finally{setBusy(false)}
 };
 const save=()=>setDb(old=>({...old,saved:old.saved.includes(active)?old.saved.filter(x=>x!==active):[...old.saved,active]}));
 const create=()=>{if(!creator.title.trim()||!creator.intro.trim()||!creator.character.trim())return;const s={id:'custom-'+Date.now(),title:creator.title.trim(),genre:creator.genre,tag:'Created by you',cover:'linear-gradient(145deg,#30214a,#9a648e)',intro:creator.intro.trim(),cast:[{name:creator.character.trim(),role:'Your original character',voice:creator.personality.trim()||'thoughtful and expressive'}],createdByUser:true};setDb(old=>({...old,stories:[s,...old.stories],custom:[...old.custom,s.id]}));setCreator({title:'',genre:'Fantasy',intro:'',character:'',personality:''});start(s)};
 const field=(label,key,placeholder,type='text')=>h('label',{className:'s-field'},label,h('input',{type,placeholder,value:creator[key],onChange:e=>setCreator(v=>({...v,[key]:e.target.value}))}));
 const visible=db.stories.filter(s=>(genre==='All'||s.genre===genre));
 return h('div',{className:'savora'},
  h('header',{className:'s-top'},h('button',{className:'s-logo',onClick:()=>setPage('discover')},'SAVORA',h('span',null,'AI STORIES')),h('button',{className:'s-avatar',onClick:()=>setPage('library')},'✦')),
  page==='discover'?h('main',null,
   h('section',{className:'s-hero'},h('p',{className:'s-eyebrow'},'YOUR WORLD. YOUR CHOICES.'),h('h1',null,'Step inside.\nChange everything.'),h('p',null,'Choose a world, meet its characters, and shape the story with every message.'),h('button',{className:'s-primary',onClick:()=>document.getElementById('s-stories')?.scrollIntoView({behavior:'smooth'})},'Explore stories  →')),
   h('div',{className:'s-section-head'},h('div',null,h('p',{className:'s-eyebrow'},'FIND YOUR NEXT WORLD'),h('h2',null,'Explore stories')),h('span',{className:'s-count'},visible.length+' stories')),
   h('div',{className:'s-genres'},genres.map(g=>h('button',{key:g,className:genre===g?'selected':'',onClick:()=>setGenre(g)},g))),
   h('section',{id:'s-stories',className:'s-cards'},visible.map(s=>h('button',{key:s.id,className:'s-story-card',onClick:()=>start(s)},h('div',{className:'s-cover',style:{background:s.cover}},h('span',null,s.genre),h('b',null,s.title)),h('div',{className:'s-card-copy'},h('b',null,s.title),h('span',null,s.tag||s.genre))))),
   h('section',{className:'s-create-banner'},h('div',null,h('p',{className:'s-eyebrow'},'YOUR IMAGINATION, YOUR RULES'),h('h2',null,'Create a world of your own'),h('p',null,'Invent a character and set the opening scene.' )),h('button',{className:'s-primary',onClick:()=>setPage('create')},'Create a story'))
  ):null,
  page==='story'&&story?h('main',{className:'s-chat-page'},
   h('button',{className:'s-back',onClick:()=>setPage('discover')},'← All stories'),
   h('div',{className:'s-story-heading'},h('p',{className:'s-eyebrow'},story.genre+' · INTERACTIVE STORY'),h('h1',null,story.title),h('p',null,story.intro),h('button',{className:'s-save',onClick:save},db.saved.includes(active)?'★ Saved':'☆ Save story')),
   h('div',{className:'s-character-select'},h('span',null,'Talk to'),(story.cast||[]).map(c=>h('button',{key:c.name,className:character===c.name?'selected':'',onClick:()=>setCharacter(c.name)},c.name))),
   h('div',{className:'s-chat-log'},session.map((m,i)=>h('div',{key:i,className:'s-message '+(m.role==='user'?'mine':'theirs')},h('small',null,m.role==='user'?'YOU':character.toUpperCase()),h('p',null,m.text))),
    !session.length?h('div',{className:'s-opening'},h('span',null,'THE STORY BEGINS'),h('p',null,story.intro),h('p',null,'What do you do? You can write anything, or choose a suggestion below.')):null),
   h('div',{className:'s-suggestions'},['Ask what happens next','Look for a hidden clue','Talk to '+character].map(x=>h('button',{key:x,onClick:()=>send(x),disabled:busy},x))),
   h('form',{className:'s-composer',onSubmit:e=>{e.preventDefault();send(draft)}},h('textarea',{value:draft,onChange:e=>setDraft(e.target.value),placeholder:'Write what you say or do…',rows:2,maxLength:1200}),h('button',{className:'s-primary',disabled:busy||!draft.trim()},busy?'Thinking…':'Send  ↑')),
   notice?h('p',{className:'s-notice'},notice):null,
   h('p',{className:'s-disclaimer'},'Fictional AI storytelling. AI replies may be inaccurate; keep personal information private.')
  ):null,
  page==='create'?h('main',{className:'s-create-page'},h('button',{className:'s-back',onClick:()=>setPage('discover')},'← Back'),h('p',{className:'s-eyebrow'},'STORY STUDIO'),h('h1',null,'Build your world'),h('p',null,'Create an original setting and one character to begin.'),h('form',{className:'s-create-form',onSubmit:e=>{e.preventDefault();create()}},field('Story title','title','The name of your story'),h('label',{className:'s-field'},'Genre',h('select',{value:creator.genre,onChange:e=>setCreator(v=>({...v,genre:e.target.value}))},genres.filter(g=>g!=='All').map(g=>h('option',{key:g},g)))),h('label',{className:'s-field'},'Opening scene',h('textarea',{value:creator.intro,placeholder:'Set the scene…',rows:4,onChange:e=>setCreator(v=>({...v,intro:e.target.value}))})),field('Main character name','character','Character name'),field('Personality','personality','How do they speak and behave?'),h('button',{className:'s-primary'},'Create and enter story'))):null,
  page==='library'?h('main',{className:'s-library'},h('p',{className:'s-eyebrow'},'YOUR SAVORA'),h('h1',null,'Your library'),h('h2',null,'Account'),h(Account),h('h2',null,'Saved stories'),db.stories.filter(s=>db.saved.includes(s.id)).map(s=>h('button',{className:'s-library-row',key:s.id,onClick:()=>start(s)},s.title+'  →')),h('h2',null,'Continue your stories'),db.stories.filter(s=>db.sessions[s.id]?.length).map(s=>h('button',{className:'s-library-row',key:s.id,onClick:()=>start(s)},s.title+'  →')),!db.saved.length&&!Object.keys(db.sessions).length?h('p',null,'Your saved and active stories will appear here.'):null):null,
  h('nav',{className:'s-nav'},[['discover','Discover','⌂'],['library','My stories','▤'],['create','Create','＋']].map(([id,label,icon])=>h('button',{key:id,className:page===id?'active':'',onClick:()=>setPage(id)},h('b',null,icon),label)))
 );
}
ReactDOM.createRoot(document.getElementById('root')).render(h(App));
