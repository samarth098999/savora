// Admin dashboard. This screen is only a convenience: database and storage policies enforce admin rights.
const must = async q => { const {data,error} = await q; if(error) throw error; return data; };
const changed = async q => { const d = await must(q.select()); if(!d.length) throw new Error('Nothing changed. Are you still logged in as admin?'); return d[0]; };
const posterUrl = path => sb.storage.from('posters').getPublicUrl(path).data.publicUrl;
async function upload(bucket, folder, file, maxMB, types){
  const mime = file.type || '';
  const ext = (file.name || '').split('.').pop().toLowerCase();
  const videoExts = ['mp4','webm','mov','m4v'];
  const valid = types.includes(mime) || (types.includes('video/*') && (mime.startsWith('video/') || videoExts.includes(ext)));
  if(!valid) throw new Error('Unsupported file type. Please choose an MP4, WebM or MOV video.');
  if(file.size > maxMB*1048576) throw new Error(`File is over ${maxMB} MB.`);
  const safeExt = ext || (mime.split('/')[1] || 'mp4');
  const inferredMime = ({mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',m4v:'video/x-m4v'})[safeExt] || mime || 'video/mp4';
  const path = `${folder}/${Date.now()}.${safeExt}`;
  await must(sb.storage.from(bucket).upload(path,file,{contentType:mime || inferredMime}));
  return path;
}
const removeFiles = async (bucket,paths) => { if(paths.length) await must(sb.storage.from(bucket).remove(paths)); };
const videoRows = e => [].concat(e.episode_videos||[]);

function Admin(){
  const {useState,useEffect} = React;
  const [ok,setOk]=useState(null), [data,setData]=useState({dramas:[],cats:[],eps:[]});
  const [drama,setDrama]=useState(null), [ep,setEp]=useState(null), [cat,setCat]=useState('');
  const [msg,setMsg]=useState(''), [busy,setBusy]=useState(false);
  const load=async()=>{
    const [dramas,cats,eps]=await Promise.all([
      must(sb.from('dramas').select('*').order('created_at',{ascending:false})),
      must(sb.from('categories').select('*').order('name')),
      must(sb.from('episodes').select('*, episode_videos(video_ref)').order('number'))]);
    setData({dramas,cats,eps});
  };
  useEffect(()=>{(async()=>{
    const {data:{user},error:userError}=await sb.auth.getUser();
    if(userError) throw userError;
    if(!user){setOk(false);setMsg('Please log in with your SAVORA admin account.');return;}
    const {data:row,error:adminError}=await sb.from('admins').select('user_id').eq('user_id',user.id).maybeSingle();
    if(adminError) throw adminError;
    setOk(!!row);
    if(!row){setMsg('This account does not have admin access.');return;}
    try{await load();}
    catch(e){setMsg('Admin access verified, but dashboard data could not load: '+(e.message||'Please retry.'));}
  })().catch(e=>{setOk(false);setMsg(e.message||'Could not verify admin access.');});},[]);
  const run=async(fn,done='Saved.')=>{ setBusy(true); setMsg('Working…');
    try { await fn(); await load(); setMsg(done); } catch(e){ setMsg(e.message); await load().catch(()=>{}); } setBusy(false); };
  if(ok===null) return h('p',{className:'pad'},'Checking access…');
  if(!ok) return h('div',{className:'pad'},h('p',null,'Admins only. Log in with an admin account.'),h('p',null,msg));

  const field=(obj,set,key,label,type='text')=>h('label',{className:'field'},label,
    h(type==='area'?'textarea':'input',{type:type==='area'?undefined:type,value:obj[key]??'',onChange:e=>set({...obj,[key]:e.target.value})}));
  const check=(obj,set,key,label)=>h('label',{className:'ep'},label,h('input',{type:'checkbox',checked:!!obj[key],onChange:e=>set({...obj,[key]:e.target.checked})}));
  const picker=(obj,set,label,accept)=>h('div',{className:'field file-picker'},h('span',null,label),
    h('label',{className:'file-pick-area'},
      h('span',{className:'file-pick-button'},'Choose file'),
      h('span',{className:'file-pick-name'},obj.file?.name || 'No file selected'),
      h('input',{type:'file',accept, 'aria-label':label,onChange:e=>{const file=e.target.files?.[0];if(file)set({...obj,file});}})));
  const btn=(label,onClick,cls='btn ghost')=>h('button',{type:onClick?'button':'submit',className:cls,disabled:busy,onClick},label);
  const status=h('p',{className:'toast',role:'status'},msg);

  const saveDrama=e=>{e.preventDefault(); run(async()=>{
    const row={title:drama.title.trim(),description:drama.description||'',category_id:drama.category_id?+drama.category_id:null,is_published:!!drama.is_published};
    if(!row.title) throw new Error('Enter a title.');
    let saved=await changed(drama.id?sb.from('dramas').update(row).eq('id',drama.id):sb.from('dramas').insert(row));
    setDrama({...saved,file:drama.file});
    if(drama.file){
      const path=await upload('posters',saved.id,drama.file,5,['image/jpeg','image/png','image/webp']);
      const old=saved.poster_path;
      saved=await changed(sb.from('dramas').update({poster_path:path}).eq('id',saved.id));
      if(old) await removeFiles('posters',[old]);
    }
    setDrama(saved);
  });};
  const deleteDrama=()=>{ if(!confirm(`Delete "${drama.title}" with all its episodes, videos, and viewers' saved entries for it? This cannot be undone.`)) return;
    run(async()=>{
      const videos=data.eps.filter(x=>x.drama_id===drama.id).flatMap(videoRows).map(v=>v.video_ref);
      await changed(sb.from('dramas').delete().eq('id',drama.id));
      setDrama(null); setEp(null);
      await removeFiles('videos',videos); if(drama.poster_path) await removeFiles('posters',[drama.poster_path]);
    },'Deleted.'); };
  const saveEp=e=>{e.preventDefault(); run(async()=>{
    const row={drama_id:drama.id,number:+ep.number,title:ep.title||'',description:ep.description||'',is_premium:!!ep.is_premium,is_published:!!ep.is_published};
    const old=videoRows(ep)[0]?.video_ref;
    if(row.is_published && !ep.file && !old) throw new Error('Add a video before publishing this episode.');
    // Save hidden first, so a failed upload never leaves a published episode without a video
    const saved=await changed(ep.id?sb.from('episodes').update({...row,is_published:row.is_published&&!!old}).eq('id',ep.id):sb.from('episodes').insert({...row,is_published:false}));
    setEp({...ep,id:saved.id});
    if(ep.file){
      const path=await upload('videos',`${drama.id}/${saved.id}`,ep.file,50,['video/*']);
      await changed(sb.from('episode_videos').upsert({episode_id:saved.id,provider:'supabase',video_ref:path}));
      if(old) await removeFiles('videos',[old]);
    }
    if(row.is_published) await changed(sb.from('episodes').update({is_published:true}).eq('id',saved.id));
    setEp(null);
  });};
  const deleteEp=x=>{ if(!confirm(`Delete episode ${x.number} and its video?`)) return;
    run(async()=>{ await changed(sb.from('episodes').delete().eq('id',x.id)); setEp(null); await removeFiles('videos',videoRows(x).map(v=>v.video_ref)); },'Deleted.'); };

  if(drama){
    const eps=data.eps.filter(x=>x.drama_id===drama.id);
    return h('div',{className:'admin'},
      h('div',{className:'pad'},btn('Back to dashboard',()=>{setDrama(null);setEp(null);setMsg('');})),
      h('h2',null,drama.id?'Edit drama':'New drama'),
      h('form',{className:'pad',onSubmit:saveDrama},
        drama.poster_path && h('img',{src:posterUrl(drama.poster_path),alt:'Current poster',width:120}),
        field(drama,setDrama,'title','Title'), field(drama,setDrama,'description','Description','area'),
        h('label',{className:'field'},'Category',h('select',{value:drama.category_id??'',onChange:e=>setDrama({...drama,category_id:e.target.value})},
          h('option',{value:''},'None'),data.cats.map(c=>h('option',{key:c.id,value:c.id},c.name)))),
        picker(drama,setDrama,'Poster (JPG, PNG or WebP, up to 5 MB)','image/jpeg,image/png,image/webp'),
        check(drama,setDrama,'is_published','Published'),
        btn('Save drama',null,'btn'), drama.id && btn('Delete drama',deleteDrama)),
      drama.id && h('div',null, h('h2',null,'Episodes'),
        eps.map(x=>h('div',{key:x.id,className:'ep'},h('span',null,`${x.number}. ${x.title||'Untitled'}`,
          h('small',{className:'dim'},` ${x.is_published?'Published':'Draft'}, ${x.is_premium?'Premium':'Free'}${videoRows(x).length?'':', no video'}`)),
          h('span',null,btn('Edit',()=>setEp(x)),btn('Delete',()=>deleteEp(x))))),
        ep ? h('form',{className:'pad',key:ep.id||'new',onSubmit:saveEp},
          field(ep,setEp,'number','Episode number','number'), field(ep,setEp,'title','Episode title'), field(ep,setEp,'description','Description','area'),
          picker(ep,setEp,'Video (MP4, WebM or MOV, up to 50 MB)','video/*,.mp4,.webm,.mov,.m4v'),
          check(ep,setEp,'is_premium','Premium'), check(ep,setEp,'is_published','Published'),
          btn('Save episode',null,'btn'), btn('Cancel',()=>setEp(null)))
        : h('div',{className:'pad'},btn('Add episode',()=>setEp({number:Math.max(0,...eps.map(x=>x.number))+1}),'btn'))),
      status);
  }
  const stats=[['Dramas',data.dramas.length],['Published',data.dramas.filter(d=>d.is_published).length],['Episodes',data.eps.length],['Premium',data.eps.filter(e=>e.is_premium).length],['Categories',data.cats.length]];
  return h('div',{className:'admin'}, h('h2',null,'Admin Dashboard'),
    h('div',{className:'stats pad'},stats.map(([l,n])=>h('div',{key:l},h('b',null,n),h('span',{className:'dim'},l)))),
    h('div',{className:'pad'},btn('Add new drama',()=>{setDrama({});setMsg('');},'btn')),
    h(AdminBilling),
    h('h2',null,'Dramas'),
    data.dramas.length?data.dramas.map(d=>h('button',{key:d.id,className:'ep',onClick:()=>{setDrama(d);setMsg('');}},h('span',null,d.title),h('span',{className:'dim'},d.is_published?'Published':'Draft')))
      :h('p',{className:'pad dim'},'No dramas yet.'),
    h('h2',null,'Categories'),
    data.cats.map(c=>h('div',{key:c.id,className:'ep'},h('span',null,c.name),h('span',null,
      btn('Rename',()=>{const n=prompt('New name',c.name)?.trim(); if(n) run(()=>changed(sb.from('categories').update({name:n}).eq('id',c.id)));}),
      btn('Delete',()=>{ if(data.dramas.some(d=>d.category_id===c.id)) return setMsg('Move its dramas to another category first.');
        if(confirm(`Delete category ${c.name}?`)) run(()=>changed(sb.from('categories').delete().eq('id',c.id)),'Deleted.'); })))),
    h('form',{className:'pad',onSubmit:e=>{e.preventDefault(); const name=cat.trim(); if(name) run(async()=>{await changed(sb.from('categories').insert({name}));setCat('');});}},
      h('input',{type:'text',value:cat,placeholder:'New category','aria-label':'New category',onChange:e=>setCat(e.target.value)}),btn('Add category',null,'btn')),
    status);
}
