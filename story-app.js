// SAVORA Interactive Stories — browser MVP. AI replies require the deployed story-chat Edge Function.
const {useState,useEffect}=React;
const sh=React.createElement;
const KEY='savora-interactive-v1';
const LANG_KEY='savora-language-v1';
const UI_TEXT={
  "Language": { Hindi: "भाषा", Hinglish: "Bhasha" },
  "AI STORIES": { Hindi: "AI कहानियाँ", Hinglish: "AI Kahaniyan" },
  "YOUR WORLD. YOUR CHOICES.": { Hindi: "आपकी दुनिया। आपके फैसले।", Hinglish: "Aapki duniya. Aapke faisle." },
  "Step inside.\\nChange everything.": { Hindi: "कहानी में कदम रखें।\\nसब कुछ बदलें।", Hinglish: "Kahani mein kadam rakhein.\\nSab kuch badlein." },
  "Choose a world, meet its characters, and shape the story with every message.": { Hindi: "अपनी दुनिया चुनें, किरदारों से मिलें और हर संदेश से कहानी बदलें।", Hinglish: "Apni duniya chunein, characters se milein aur har message se kahani badlein." },
  "Explore stories": { Hindi: "कहानियाँ देखें", Hinglish: "Kahaniyan dekhein" },
  "FIND YOUR NEXT WORLD": { Hindi: "अपनी अगली दुनिया खोजें", Hinglish: "Apni agli duniya khojein" },
  "Create a world of your own": { Hindi: "अपनी कहानी की दुनिया बनाएँ", Hinglish: "Apni kahani ki duniya banayein" },
  "Invent a character and set the opening scene.": { Hindi: "एक किरदार बनाएँ और कहानी की शुरुआत तय करें।", Hinglish: "Ek character banayein aur kahani ki shuruaat tay karein." },
  "Create a story": { Hindi: "कहानी बनाएँ", Hinglish: "Kahani banayein" },
  "All stories": { Hindi: "सभी कहानियाँ", Hinglish: "Saari kahaniyan" },
  "INTERACTIVE STORY": { Hindi: "इंटरैक्टिव कहानी", Hinglish: "Interactive kahani" },
  "Talk to": { Hindi: "बात करें", Hinglish: "Baat karein" },
  "Saved": { Hindi: "सहेजी गई", Hinglish: "Save ki gayi" },
  "Save story": { Hindi: "कहानी सेव करें", Hinglish: "Kahani save karein" },
  "THE STORY BEGINS": { Hindi: "कहानी शुरू होती है", Hinglish: "Kahani shuru hoti hai" },
  "What do you do? You can write anything, or choose a suggestion below.": { Hindi: "अब आप क्या करेंगे? कुछ भी लिखें या नीचे दिया सुझाव चुनें।", Hinglish: "Ab aap kya karenge? Kuch bhi likhein ya neeche diya suggestion chunein." },
  "Ask what happens next": { Hindi: "आगे क्या होगा पूछें", Hinglish: "Aage kya hoga poochhein" },
  "Look for a hidden clue": { Hindi: "छिपे हुए सुराग की तलाश करें", Hinglish: "Chhupe hue clue ki talaash karein" },
  "Write what you say or do…": { Hindi: "लिखें कि आप क्या कहते या करते हैं…", Hinglish: "Likhein ki aap kya kehte ya karte hain…" },
  "Thinking…": { Hindi: "सोच रहा है…", Hinglish: "Soch raha hai…" },
  "Send  ↑": { Hindi: "भेजें  ↑", Hinglish: "Bhejein  ↑" },
  "Fictional AI storytelling. AI replies may be inaccurate; keep personal information private.": { Hindi: "यह AI से बनी काल्पनिक कहानी है। जवाब गलत हो सकते हैं; निजी जानकारी साझा न करें।", Hinglish: "Yeh AI se bani fictional kahani hai. Jawab galat ho sakte hain; personal jaankari share na karein." },
  "Back": { Hindi: "वापस", Hinglish: "Wapas" },
  "STORY STUDIO": { Hindi: "कहानी स्टूडियो", Hinglish: "Kahani Studio" },
  "Build your world": { Hindi: "अपनी दुनिया बनाएँ", Hinglish: "Apni duniya banayein" },
  "Create an original setting and one character to begin.": { Hindi: "शुरू करने के लिए अपनी कहानी की दुनिया और एक किरदार बनाएँ।", Hinglish: "Shuru karne ke liye apni kahani ki duniya aur ek character banayein." },
  "Story title": { Hindi: "कहानी का नाम", Hinglish: "Kahani ka naam" },
  "The name of your story": { Hindi: "अपनी कहानी का नाम लिखें", Hinglish: "Apni kahani ka naam likhein" },
  "Genre": { Hindi: "शैली", Hinglish: "Genre" },
  "Opening scene": { Hindi: "शुरुआती दृश्य", Hinglish: "Shuruaati scene" },
  "Set the scene…": { Hindi: "कहानी का शुरुआती दृश्य लिखें…", Hinglish: "Kahani ka opening scene likhein…" },
  "Main character name": { Hindi: "मुख्य किरदार का नाम", Hinglish: "Main character ka naam" },
  "Character name": { Hindi: "किरदार का नाम", Hinglish: "Character ka naam" },
  "Personality": { Hindi: "व्यक्तित्व", Hinglish: "Personality" },
  "How do they speak and behave?": { Hindi: "वे कैसे बात करते और व्यवहार करते हैं?", Hinglish: "Woh kaise baat karte aur behave karte hain?" },
  "Create and enter story": { Hindi: "बनाएँ और कहानी शुरू करें", Hinglish: "Banayein aur kahani shuru karein" },
  "YOUR SAVORA": { Hindi: "आपका SAVORA", Hinglish: "Aapka SAVORA" },
  "Your library": { Hindi: "आपकी लाइब्रेरी", Hinglish: "Aapki library" },
  "Account": { Hindi: "खाता", Hinglish: "Account" },
  "Saved stories": { Hindi: "सेव की गई कहानियाँ", Hinglish: "Save ki gayi kahaniyan" },
  "Continue your stories": { Hindi: "अपनी कहानियाँ जारी रखें", Hinglish: "Apni kahaniyan jaari rakhein" },
  "Your saved and active stories will appear here.": { Hindi: "आपकी सेव की गई और जारी कहानियाँ यहाँ दिखेंगी।", Hinglish: "Aapki saved aur chal rahi kahaniyan yahan dikheingi." },
  "Discover": { Hindi: "खोजें", Hinglish: "Khojein" },
  "My stories": { Hindi: "मेरी कहानियाँ", Hinglish: "Meri kahaniyan" },
  "Create": { Hindi: "बनाएँ", Hinglish: "Banayein" }
};
let activeLanguage='English';
const t=(key)=>UI_TEXT[key]?.[activeLanguage]||key;
Object.assign(UI_TEXT,{
  "← All stories": { Hindi: "← सभी कहानियाँ", Hinglish: "← Saari kahaniyan" },
  "← Back": { Hindi: "← वापस", Hinglish: "← Wapas" },
  "YOU": { Hindi: "आप", Hinglish: "AAP" },
    "Fantasy": { Hindi: "फैंटेसी", Hinglish: "Fantasy" },
  "Mystery": { Hindi: "रहस्य", Hinglish: "Rahasya" },
  "Thriller": { Hindi: "थ्रिलर", Hinglish: "Thriller" },
  "Horror": { Hindi: "हॉरर", Hinglish: "Horror" },
  "Mythology": { Hindi: "पौराणिक", Hinglish: "Pauranik" },
  "Crime": { Hindi: "क्राइम", Hinglish: "Crime" },
  "Campus": { Hindi: "कैंपस", Hinglish: "Campus" },
  "Friendship": { Hindi: "दोस्ती", Hinglish: "Dosti" },
  "All": { Hindi: "सभी", Hinglish: "Sabhi" },
  "Coins": { Hindi: "कॉइन्स", Hinglish: "Coins" },
  "Your wallet": { Hindi: "आपका वॉलेट", Hinglish: "Aapka wallet" },
  "SAVORA COINS": { Hindi: "SAVORA कॉइन्स", Hinglish: "SAVORA Coins" },
  "SAVORA ORIGINALS": { Hindi: "SAVORA ओरिजिनल्स", Hinglish: "SAVORA Originals" },
  "AI stories.\\nYour choices.": { Hindi: "छोटी कहानियाँ।\\nआपके फैसले।", Hinglish: "AI stories.\\nAapke faisle." },
  "Enter a story, meet its characters and decide what happens next.": { Hindi: "कहानी में जाएँ, किरदारों से मिलें और तय करें कि आगे क्या होगा।", Hinglish: "Story mein jaayein, characters se milein aur decide karein aage kya hoga." }
});
const LANGUAGES=[{id:'English',label:'English'},{id:'Hindi',label:'हिन्दी'},{id:'Hinglish',label:'Hinglish'}];
const starterStories=[
 {id:'midnight-library',title:'The Midnight Library',genre:'Mystery',tag:'A secret after closing time',cover:'linear-gradient(145deg,#17243b,#8b5c79)',intro:'Rain taps against the library windows. You are the new night assistant. At exactly midnight, a book slides from a locked shelf and opens to a page with your name on it.',cast:[{name:'Aarav',role:'The quiet archivist',voice:'observant and guarded'},{name:'Mira',role:'A curious journalist',voice:'bold and quick-witted'}]},
 {id:'crown-of-embers',title:'Crown of Embers',genre:'Fantasy',tag:'A kingdom waiting for its heir',cover:'linear-gradient(145deg,#341b30,#d0783f)',intro:'The palace bells ring as a letter sealed in gold arrives. The royal council says the old prophecy is real—and they need your decision before sunrise.',cast:[{name:'Prince Kael',role:'The reluctant heir',voice:'formal but thoughtful'},{name:'Ilyra',role:'The palace mage',voice:'mysterious and direct'}]},
 {id:'second-chance',title:'One More Tomorrow',genre:'Friendship',tag:'A friendship tested by a secret',cover:'linear-gradient(145deg,#183d46,#b77c83)',intro:'On the first day of the school arts festival, your oldest friend returns after months away. They have a reason for leaving, but they are not ready to tell you.',cast:[{name:'Rhea',role:'Your childhood friend',voice:'warm, nervous and sincere'},{name:'Dev',role:'The student editor',voice:'curious and diplomatic'}]},
 {id:'star-crossed-campus',title:'The Campus Equation',genre:'Campus',tag:'A gentle school story',cover:'linear-gradient(145deg,#283c65,#b77a9b)',coverImage:'https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=900&q=85',intro:'You and your debate-club rival are assigned to organise the annual showcase together. A missing notebook and a rain-soaked afternoon make the partnership unexpectedly interesting.',cast:[{name:'Aanya',role:'Your debate-club rival',voice:'clever, competitive and kind beneath it'},{name:'Rehan',role:'The event coordinator',voice:'friendly and upbeat'}]},
 {id:'last-signal',title:'The Last Signal',genre:'Mystery',tag:'A strange message from the stars',cover:'linear-gradient(145deg,#101c39,#5d6ea4)',coverImage:'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=900&q=85',intro:'At a remote mountain observatory, a signal arrives from a satellite that stopped transmitting twenty years ago. The message contains three words—and your name. Work with the research team to uncover its origin.',cast:[{name:'Dr. Ira Sen',role:'The observatory director',voice:'calm, analytical and determined'},{name:'Nico',role:'The young radio engineer',voice:'curious, energetic and inventive'}]},
 {id:'clockmakers-map',title:'The Clockmaker’s Map',genre:'Fantasy',tag:'A hidden city beyond time',cover:'linear-gradient(145deg,#3b2634,#c28b57)',coverImage:'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=900&q=85',intro:'An old brass compass arrives at your door with a map that changes whenever a clock strikes. Its markings lead to a forgotten city where every street remembers a different moment in history.',cast:[{name:'Tavi',role:'An apprentice clockmaker',voice:'clever, practical and adventurous'},{name:'Mirael',role:'The keeper of the map',voice:'patient, mysterious and kind'}]},
 {id:'monsoon-letters',title:'Monsoon Letters',genre:'Friendship',tag:'A summer of memories and new beginnings',cover:'linear-gradient(145deg,#24434a,#7da5a1)',coverImage:'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=900&q=85',intro:'A box of undelivered letters is discovered in the school library just before the monsoon break. With your friends, you set out to return them to their owners—and discover how one small act can reconnect an entire neighbourhood.',cast:[{name:'Kabir',role:'Your childhood friend',voice:'funny, loyal and thoughtful'},{name:'Zoya',role:'The new library volunteer',voice:'observant, warm and quietly brave'}]},
 {id:'hidden-gallery',title:'The Hidden Gallery',genre:'Thriller',tag:'Every painting holds a clue',cover:'linear-gradient(145deg,#29213c,#9a6b82)',coverImage:'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=900&q=85',intro:'While helping prepare an old mansion for an art exhibition, you notice one portrait that does not appear in the family records. Each evening, a new detail appears in the painting. The curator asks you to help solve the mystery before opening night.',cast:[{name:'Elena',role:'The young curator',voice:'focused, thoughtful and resourceful'},{name:'Arin',role:'The mansion caretaker’s grandson',voice:'witty, observant and dependable'}]}
];
const SAVORA_ART={
 'midnight-library':'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1200&q=88',
 'crown-of-embers':'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=88',
 'second-chance':'https://images.unsplash.com/photo-1511988617509-a57c8a288659?auto=format&fit=crop&w=1200&q=88',
 'star-crossed-campus':'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1200&q=88',
 'last-signal':'https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=1200&q=88',
 'clockmakers-map':'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=88',
 'monsoon-letters':'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1200&q=88',
 'hidden-gallery':'https://images.unsplash.com/photo-1579783902614-a3fb3927b6a5?auto=format&fit=crop&w=1200&q=88'
};
starterStories.forEach(s=>{if(SAVORA_ART[s.id])s.coverImage=SAVORA_ART[s.id]});
const genres=['All','Fantasy','Mystery','Thriller','Horror','Mythology','Crime','Campus','Friendship'];
const initial=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{stories:starterStories,sessions:{},saved:[],custom:[]}}catch{return {stories:starterStories,sessions:{},saved:[],custom:[]}}};
function App(){
 const [language,setLanguage]=useState(()=>localStorage.getItem(LANG_KEY)||'English');
 activeLanguage=language;
 const [db,setDb]=useState(initial),[page,setPage]=useState('discover'),[discoveryTab,setDiscoveryTab]=useState('For You'),[genre,setGenre]=useState('All'),[active,setActive]=useState(null),[character,setCharacter]=useState(''),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[creator,setCreator]=useState({title:'',genre:'Fantasy',intro:'',character:'',personality:'',additionalCharacters:''}),[wallet,setWallet]=useState(null),[splash,setSplash]=useState(true),[cloudUser,setCloudUser]=useState(null);
 useEffect(()=>{localStorage.setItem(KEY,JSON.stringify(db))},[db]);
 useEffect(()=>{setDb(old=>({...old,stories:[...old.stories,...starterStories.filter(s=>!old.stories.some(x=>x.id===s.id))]}))},[]);
 useEffect(()=>{let live=true;const loadCloud=async()=>{const [{data:{user}},{data:worlds,error}]=await Promise.all([sb.auth.getUser(),sb.from('story_worlds').select('*,story_characters(*)').eq('status','published').order('published_at',{ascending:false})]);if(!live)return;setCloudUser(user||null);if(error)return;const cloud=(worlds||[]).map(w=>({id:w.id,title:w.title,genre:w.genre,tag:'SAVORA community story',cover:'linear-gradient(145deg,#30214a,#9a648e)',coverImage:w.cover_url||'',intro:w.opening_scene,description:w.description,createdAt:w.published_at||w.created_at,cast:(w.story_characters||[]).sort((a,b)=>a.sort_order-b.sort_order).map(x=>({name:x.name,role:x.role,voice:x.personality+(x.speech_style?' · '+x.speech_style:'')})),cloud:true}));setDb(old=>({...old,stories:[...cloud,...old.stories.filter(s=>!(/^[0-9a-f]{8}-[0-9a-f-]{27}$/i).test(String(s.id)))]}));};loadCloud().catch(()=>{});const {data}=sb.auth.onAuthStateChange(()=>{loadCloud().catch(()=>{});});return()=>{live=false;data.subscription.unsubscribe();};},[]);
 useEffect(()=>{localStorage.setItem(LANG_KEY,language)},[language]);
 useEffect(()=>{const timer=setTimeout(()=>setSplash(false),1900);return()=>clearTimeout(timer)},[]);
 useEffect(()=>{const load=async()=>{const {data:{user}}=await sb.auth.getUser();if(!user){setWallet(null);return}const {data,error}=await sb.rpc('savora_get_wallet');if(!error)setWallet(data)};load().catch(()=>{});const {data}=sb.auth.onAuthStateChange(()=>setTimeout(()=>load().catch(()=>{}),0));return()=>data.subscription.unsubscribe()},[]);
 useEffect(()=>{const route=()=>{const hash=location.hash.slice(1);if(hash==='admin')setPage('admin');else if(page==='admin')setPage('library')};window.addEventListener('hashchange',route);return()=>window.removeEventListener('hashchange',route)},[page]);
 const story=db.stories.find(s=>s.id===active);
 const session=story?(db.sessions[story.id]||[]):[];
 const updateSession=items=>setDb(old=>({...old,sessions:{...old.sessions,[active]:items}}));
 const start=s=>{setActive(s.id);setCharacter(s.cast?.[0]?.name||'');setPage('story');setNotice('')};
 const send=async text=>{const line=text.trim();if(!line||busy||!story)return;const who=character||story.cast?.[0]?.name||'Guide';const sentAt=Date.now();const next=[...session,{role:'user',text:line,character:who,at:sentAt},{role:'assistant',text:'…',character:who,pending:true,at:sentAt}];updateSession(next);setDraft('');setBusy(true);setNotice('');
   try{
    const {data,error}=await sb.functions.invoke('story-chat',{body:{language,story:{title:story.title,genre:story.genre,intro:story.intro},cast:story.cast||[],character:who,history:session.slice(-30).map(m=>({role:m.role,content:m.text})),message:line}});
    if(error)throw error;
    if(!data?.reply)throw new Error('The story service returned no reply.');
    updateSession([...next.slice(0,-1),{role:'assistant',text:data.reply,character:who,at:Date.now()}]);
    if(data.wallet)setWallet(data.wallet);
    if(data.mode==='preview')setNotice(data.notice||'Free preview mode: the live AI provider is not connected yet.');
   }catch(e){
    let msg=e?.message||'The AI story service is temporarily unavailable.';
    try{const detail=await e.context.json();msg=detail.error||msg}catch{}
    updateSession([...next.slice(0,-1),{role:'assistant',text:msg,character:who,at:Date.now()}]);
    setNotice(msg);
   }finally{setBusy(false)}
 };
 const save=()=>setDb(old=>({...old,saved:old.saved.includes(active)?old.saved.filter(x=>x!==active):[...old.saved,active]}));
 const create=async()=>{if(!creator.title.trim()||!creator.intro.trim()||!creator.character.trim())return;const cast=[{name:creator.character.trim(),role:'Main character',personality:creator.personality.trim()||'thoughtful and expressive',speech_style:'Natural and clear'}];for(const line of creator.additionalCharacters.split('\n').map(x=>x.trim()).filter(Boolean)){const p=line.split('|').map(x=>x.trim());if(p[0])cast.push({name:p[0],role:p[1]||'Supporting character',personality:p[2]||'Helpful and thoughtful',speech_style:p[3]||'Natural and clear'});}if(cast.length>6){setNotice('A story can have up to 6 characters for now.');return;}let s={id:'custom-'+Date.now(),title:creator.title.trim(),genre:creator.genre,tag:'Created by you',cover:'linear-gradient(145deg,#30214a,#9a648e)',intro:creator.intro.trim(),cast:cast.map(x=>({name:x.name,role:x.role,voice:x.personality+' · '+x.speech_style})),createdByUser:true};if(cloudUser){try{const {data:world,error}=await sb.from('story_worlds').insert({owner_id:cloudUser.id,title:s.title,description:'',genre:s.genre,opening_scene:s.intro,status:'published',content_rating:'teen',published_at:new Date().toISOString()}).select().single();if(error)throw error;const {error:castError}=await sb.from('story_characters').insert(cast.map((x,i)=>({story_id:world.id,name:x.name,role:x.role,personality:x.personality,speech_style:x.speech_style,sort_order:i})));if(castError)throw castError;s={...s,id:world.id,cloud:true};}catch(e){setNotice('Could not publish to SAVORA cloud: '+(e.message||'Please try again.'));return;}}else{setNotice('This story is saved on this device. Log in to publish it to SAVORA and sync it across devices.');}setDb(old=>({...old,stories:[s,...old.stories.filter(x=>x.id!==s.id)],custom:[...old.custom,s.id]}));setCreator({title:'',genre:'Fantasy',intro:'',character:'',personality:'',additionalCharacters:''});start(s)};
 const field=(label,key,placeholder,type='text')=>sh('label',{className:'s-field'},label,sh('input',{type,placeholder,value:creator[key],onChange:e=>setCreator(v=>({...v,[key]:e.target.value}))}));
 const tabStories=discoveryTab==='By Fans'?db.stories.filter(s=>s.cloud):discoveryTab==='New'?[...db.stories].sort((a,b)=>new Date(b.createdAt||0)-new Date(a.createdAt||0)):discoveryTab==='Popular'?[...db.stories].sort((a,b)=>(db.sessions[b.id]?.length||0)-(db.sessions[a.id]?.length||0)):db.stories;
 const visible=tabStories.filter(s=>(genre==='All'||s.genre===genre));
 return sh('div',{className:'savora'},
  splash?sh('div',{className:'s-splash'},sh('div',{className:'s-splash-mark'},'SAVORA'),sh('p',null,'AI STORIES · BIG WORLDS'),sh('span',null,'YOUR WORLD. YOUR CHOICES.')):null,
  sh('header',{className:'s-top'},sh('button',{className:'s-logo',onClick:()=>setPage('discover')},'SAVORA',sh('span',null,'AI STORIES')),sh('label',{className:'s-language-picker'},sh('span',null,t('Language')),sh('select',{value:language,onChange:e=>setLanguage(e.target.value),'aria-label':'Choose story language'},LANGUAGES.map(l=>sh('option',{key:l.id,value:l.id},l.label)))),sh('button',{className:'s-global-wallet',onClick:()=>setPage('wallet')},'✦ '+(wallet?Number(wallet.total_coins).toLocaleString():'Coins')),sh('button',{className:'s-avatar',onClick:()=>setPage('library')},'☻')),
  page==='discover'?sh('main',null,
   sh('section',{className:'s-hero s-home-hero'},sh('div',{className:'s-hero-art',style:{backgroundImage:"linear-gradient(90deg,#100d19 0%,#100d19dd 43%,#100d1922 100%),url('https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1400&q=90')"}}),sh('div',{className:'s-hero-content'},sh('p',{className:'s-eyebrow'},'SAVORA ORIGINAL STORIES'),sh('h1',null,'Step into a\nstory of your own.'),sh('p',null,'Meet unforgettable characters. Make choices. Let every conversation change what happens next.'),sh('button',{className:'s-primary',onClick:()=>document.getElementById('s-stories')?.scrollIntoView({behavior:'smooth'})},'Discover stories  →'))),
   Object.keys(db.sessions).some(id=>db.sessions[id]?.length)&&discoveryTab==='For You'?sh('section',{className:'s-continue'},sh('div',{className:'s-section-head'},sh('h2',null,'Continue your stories'),sh('span',{className:'s-count'},'Pick up where you left off')),sh('div',{className:'s-continue-row'},db.stories.filter(s=>db.sessions[s.id]?.length).map(s=>sh('button',{key:s.id,className:'s-continue-card',onClick:()=>start(s)},sh('span',{className:'s-continue-art',style:{background:s.cover,backgroundImage:s.coverImage?'linear-gradient(0deg,#08070a88,#08070a22),url('+s.coverImage+')':undefined,backgroundSize:'cover',backgroundPosition:'center'}},'▶'),sh('span',{className:'s-continue-copy'},sh('b',null,s.title),sh('small',null,s.genre+' · '+db.sessions[s.id].length+' messages')))))):null,
   sh('div',{className:'s-discovery-tabs','aria-label':'Story discovery'},['For You','New','Popular','By Fans','More'].map(tab=>sh('button',{key:tab,className:discoveryTab===tab?'selected':'',onClick:()=>{setDiscoveryTab(tab);if(tab==='More')setGenre('All');}},tab))),
   sh('div',{className:'s-section-head'},sh('div',null,sh('p',{className:'s-eyebrow'},t('FIND YOUR NEXT WORLD')),sh('h2',null,discoveryTab==='For You'?'Explore stories':discoveryTab==='New'?'New stories':discoveryTab==='By Fans'?'Community stories':discoveryTab==='Popular'?'Popular stories':'Explore all genres')),sh('span',{className:'s-count'},visible.length+' stories')),
   sh('div',{className:'s-genres'},genres.map(g=>sh('button',{key:g,className:genre===g?'selected':'',onClick:()=>setGenre(g)},g==='All'?t('All'):t(g)))),
   sh('section',{id:'s-stories',className:'s-cards'},visible.map(s=>sh('button',{key:s.id,className:'s-story-card s-art-card',onClick:()=>start(s)},sh('div',{className:'s-cover',style:{background:s.cover,backgroundImage:s.coverImage?'linear-gradient(0deg,rgba(8,6,13,.92) 0%,rgba(8,6,13,.05) 70%),url('+s.coverImage+')':undefined,backgroundSize:'cover',backgroundPosition:'center'}},sh('span',null,s.genre),sh('div',{className:'s-art-title'},sh('b',null,s.title),sh('small',null,s.tag||s.genre))),sh('div',{className:'s-card-copy'},sh('span',null,(s.cast||[]).length+' characters · Interactive story'))))),
   sh('section',{className:'s-create-banner'},sh('div',null,sh('p',{className:'s-eyebrow'},'YOUR IMAGINATION, YOUR RULES'),sh('h2',null,t('Create a world of your own')),sh('p',null,t('Invent a character and set the opening scene.') )),sh('button',{className:'s-primary',onClick:()=>setPage('create')},t('Create a story')))
  ):null,
  page==='chats'?sh('main',{className:'s-chats-page'},
   sh('div',{className:'s-chats-heading'},sh('p',{className:'s-eyebrow'},'YOUR CONVERSATIONS'),sh('h1',null,'Chats'),sh('p',null,'Pick up where your story left off.')),
   db.stories.filter(s=>db.sessions[s.id]?.length).length?sh('div',{className:'s-chat-inbox'},db.stories.filter(s=>db.sessions[s.id]?.length).sort((a,b)=>{const aa=db.sessions[a.id]||[],bb=db.sessions[b.id]||[];return (bb[bb.length-1]?.at||0)-(aa[aa.length-1]?.at||0)}).map(s=>{const items=db.sessions[s.id]||[],last=items[items.length-1];return sh('button',{key:s.id,className:'s-inbox-row',onClick:()=>start(s)},sh('span',{className:'s-inbox-art',style:{background:s.cover,backgroundImage:s.coverImage?'url('+s.coverImage+')':undefined,backgroundSize:'cover',backgroundPosition:'center'}},(s.title||'S').slice(0,1)),sh('span',{className:'s-inbox-copy'},sh('b',null,s.title),sh('small',null,(last?.role==='user'?'You: ':'')+(last?.text||'').slice(0,78)),sh('em',null,items.length+' messages')))})):sh('div',{className:'s-chats-empty'},sh('div',{className:'s-empty-icon'},'✦'),sh('h2',null,'Your conversations start here'),sh('p',null,'Open a story, meet a character and send your first message. Your active chats will appear here.'),sh('button',{className:'s-primary',onClick:()=>setPage('discover')},'Explore stories'))):null,
  page==='wallet'?sh('main',{className:'s-library'},sh('button',{className:'s-back',onClick:()=>setPage('discover')},t('← Back')),sh('p',{className:'s-eyebrow'},t('SAVORA COINS')),sh('h1',null,t('Your wallet')),sh(CoinWallet,{onWallet:setWallet})):null,
  page==='story'&&story?sh('main',{className:'s-chat-page'},
   sh('button',{className:'s-back',onClick:()=>setPage('discover')},t('← All stories')),
   sh('div',{className:'s-story-heading'},sh('p',{className:'s-eyebrow'},story.genre+' · INTERACTIVE STORY'),sh('h1',null,story.title),sh('p',null,story.intro),sh('button',{className:'s-save',onClick:save},db.saved.includes(active)?'★ Saved':'☆ Save story'),sh('button',{className:'s-chat-wallet',onClick:()=>setPage('wallet')},'✦ '+(wallet?Number(wallet.total_coins).toLocaleString():'Wallet')+' coins')),
   sh('div',{className:'s-character-select'},sh('span',null,'CHOOSE WHO YOU’RE TALKING TO'),(story.cast||[]).map(c=>sh('button',{key:c.name,className:character===c.name?'selected':'',onClick:()=>setCharacter(c.name)},sh('i',{className:'s-character-dot'},c.name.trim().slice(0,1).toUpperCase()),c.name)),story.cast?.length?sh('p',{className:'s-character-bio'},(story.cast.find(c=>c.name===character)?.role||'Story character')+' · '+(story.cast.find(c=>c.name===character)?.voice||'A character in this story')):null),
   sh('div',{className:'s-chat-log'},session.map((m,i)=>sh('div',{key:i,className:'s-chat-row '+(m.role==='user'?'user-row':'character-row')},m.role==='assistant'?sh('div',{className:'s-chat-avatar','aria-hidden':'true'},(m.character||character||'S').trim().slice(0,1).toUpperCase()):null,sh('div',{className:'s-message '+(m.role==='user'?'mine':'theirs')},sh('small',null,m.role==='user'?'YOU':(m.character||character).toUpperCase()),sh('p',null,m.text)),m.role==='user'?sh('div',{className:'s-chat-avatar user-avatar','aria-hidden':'true'},'YOU'):null)),
    !session.length?sh('div',{className:'s-opening'},sh('span',null,t('THE STORY BEGINS')),sh('p',null,story.intro),sh('p',null,t('What do you do? You can write anything, or choose a suggestion below.'))):null),
   sh('div',{className:'s-suggestions'},[t('Ask what happens next'),t('Look for a hidden clue'),'Talk to '+character].map(x=>sh('button',{key:x,onClick:()=>send(x),disabled:busy},x))),
   sh('form',{className:'s-composer',onSubmit:e=>{e.preventDefault();send(draft)}},sh('textarea',{value:draft,onChange:e=>setDraft(e.target.value),placeholder:activeLanguage==='Hindi'?'कुछ भी लिखें — सवाल पूछें, बात करें या अपना अगला कदम बताएँ…':activeLanguage==='Hinglish'?'Kuch bhi likhein — sawaal poochhein, baat karein ya apna next step batayein…':'Type anything… talk to the character, ask a question, or decide what happens next.',rows:2,maxLength:1200}),sh('button',{className:'s-primary',disabled:busy||!draft.trim()},busy?t('Thinking…'):t('Send  ↑'))),
   notice?sh('p',{className:'s-notice'},notice):null,
   sh('p',{className:'s-disclaimer'},t('Fictional AI storytelling. AI replies may be inaccurate; keep personal information private.'))
  ):null,
  page==='create'?sh('main',{className:'s-create-page'},sh('button',{className:'s-back',onClick:()=>setPage('discover')},t('← Back')),sh('p',{className:'s-eyebrow'},t('STORY STUDIO')),sh('h1',null,t('Build your world')),sh('p',null,t('Create an original setting and one character to begin.')),sh('form',{className:'s-create-form',onSubmit:e=>{e.preventDefault();create()}},field(t('Story title'),'title',t('The name of your story')),sh('label',{className:'s-field'},t('Genre'),sh('select',{value:creator.genre,onChange:e=>setCreator(v=>({...v,genre:e.target.value}))},genres.filter(g=>g!=='All').map(g=>sh('option',{key:g,value:g},t(g))))),sh('label',{className:'s-field'},t('Opening scene'),sh('textarea',{value:creator.intro,placeholder:t('Set the scene…'),rows:4,onChange:e=>setCreator(v=>({...v,intro:e.target.value}))})),field(t('Main character name'),'character',t('Character name')),field(t('Personality'),'personality',t('How do they speak and behave?')),sh('label',{className:'s-field'},'Additional characters (one per line: Name | Role | Personality | Speaking style)',sh('textarea',{value:creator.additionalCharacters,placeholder:'Mira | Journalist | Curious and brave | Quick-witted\nAarav | Archivist | Quiet and observant | Thoughtful',rows:4,onChange:e=>setCreator(v=>({...v,additionalCharacters:e.target.value}))})),sh('button',{className:'s-primary'},cloudUser?'Publish story and enter':'Create story on this device'))):null,
  page==='admin'?sh('main',{className:'s-admin-page'},sh('button',{className:'s-back',onClick:()=>{location.hash='library'}},t('← Back')),sh(Admin)):null,
  page==='library'?sh('main',{className:'s-library'},sh('p',{className:'s-eyebrow'},t('YOUR SAVORA')),sh('h1',null,t('Your library')),sh('h2',null,t('Account')),sh(Account),sh('h2',null,t('Saved stories')),db.stories.filter(s=>db.saved.includes(s.id)).map(s=>sh('button',{className:'s-library-row',key:s.id,onClick:()=>start(s)},s.title+'  →')),sh('h2',null,t('Continue your stories')),db.stories.filter(s=>db.sessions[s.id]?.length).map(s=>sh('button',{className:'s-library-row',key:s.id,onClick:()=>start(s)},s.title+'  →')),!db.saved.length&&!Object.keys(db.sessions).length?sh('p',null,t('Your saved and active stories will appear here.')):null):null,
  sh('nav',{className:'s-nav'},[['discover',t('Discover'),'⌂'],['chats','Chats','◈'],['wallet','Coins','✦'],['library','Profile','☻']].map(([id,label,icon])=>sh('button',{key:id,className:page===id?'active':'',onClick:()=>setPage(id)},sh('b',null,icon),t(label))))
 );
}
ReactDOM.createRoot(document.getElementById('root')).render(sh(App));
