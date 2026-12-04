import { useEffect,useRef,useState } from 'react'
import { readContent,writeContent } from './contentClient'
import PrivacyContent from '../components/PrivacyContent'
import AccessHistory from './AccessHistory'
import AccountControls from './AccountControls'

const sections = [
 ['announcements', 'Duyurular'],
 ['privacy', 'Gizlilik politikasını düzenle'],
 ['activity', 'Aktivite kayıtları'],
 ['accounts', 'Hesap yönetimi'],
]

export default function AdminContent({disabled,onBusyChange}){
 const [allowed,setAllowed]=useState(false),[open,setOpen]=useState(false),[section,setSection]=useState(null)
 useEffect(()=>{const controller=new AbortController();readContent('permission',{},controller.signal).then(data=>{if(!controller.signal.aborted)setAllowed(data.admin)}).catch(()=>{});return()=>controller.abort()},[])
 if(!allowed)return null
 return <section className="profile-password" aria-label="Admin">
  <button type="button" className="password-toggle" disabled={disabled} aria-expanded={open} aria-controls="workspace-admin-sections" onClick={()=>setOpen(v=>!v)}><span>Admin</span><span aria-hidden="true">{open?'−':'+'}</span></button>
  <div id="workspace-admin-sections" className="workspace-admin-sections" hidden={!open}>
   {open && sections.map(([key, title]) => <div className="workspace-admin-section" key={key}>
    <button type="button" className="password-toggle" disabled={disabled} aria-expanded={section===key} aria-controls={`admin-${key}`} onClick={()=>setSection(value=>value===key?null:key)}>
     <span>{title}</span><span aria-hidden="true">{section===key?'−':'+'}</span>
    </button>
    <div id={`admin-${key}`} className="workspace-admin-content" hidden={section!==key}>
     {section===key && (key==='accounts' ? <AccountControls onBusyChange={onBusyChange}/> : key==='activity' ? <AccessHistory/> : <Manager privacy={key==='privacy'} onBusyChange={onBusyChange}/>)}
    </div>
   </div>)}
  </div>
 </section>
}
function Manager({privacy,onBusyChange}){
 const [entries,setEntries]=useState([]),[draft,setDraft]=useState(null),[preview,setPreview]=useState(false),[deleting,setDeleting]=useState(null)
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[more,setMore]=useState(false),[attempt,setAttempt]=useState(0)
 const locked=useRef(false)
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('')
  readContent(privacy?'privacy':'list',{},controller.signal).then(data=>{if(!controller.signal.aborted){if(privacy)setDraft(data.policy);else{setEntries(data.entries);setMore(data.entries.length===30)}}}).catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
  return()=>controller.abort()
 },[privacy,attempt])
 async function perform(task){if(locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);setError('');setNotice('');try{await task()}catch(err){setError(err.message)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
 function edit(entry){setDraft(entry||{title:'',body:'',icon:'🔔'});setPreview(false);setDeleting(null);setNotice('');setError('')}
 function change(key,value){setDraft(d=>({...d,[key]:value}));setPreview(false)}
 async function publish(){await perform(async()=>{
  const data=await writeContent(privacy?'privacy-save':draft.id?'edit':'create',{title:draft.title,body:draft.body,...(privacy?{revision:draft.revision}:{icon:draft.icon,...(draft.id?{id:draft.id,revision:draft.revision}:{})})})
  setPreview(false);setDraft(privacy?data.policy:null);setNotice(privacy?'Gizlilik politikası yayımlandı.':'Duyuru kaydedildi.');if(!privacy)setAttempt(v=>v+1)
 })}
 return <div className="admin-announcements">
  {loading&&<p role="status">Yükleniyor…</p>}{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  <button type="button" disabled={busy||loading} onClick={()=>{setPreview(false);setAttempt(v=>v+1)}}>{privacy?'Güncel metni yükle (taslak yerine)':'Listeyi yenile'}</button>
  {!privacy&&!draft&&<button type="button" disabled={busy||loading} onClick={()=>edit(null)}>+ Duyuru paylaş</button>}
  {draft&&<form className="auth-form" onSubmit={e=>{e.preventDefault();setPreview(true)}}>
   <label>Başlık<input required maxLength={200} disabled={busy} value={draft.title} onChange={e=>change('title',e.target.value)}/></label>
   <label>Metin<textarea required rows={privacy?12:5} maxLength={privacy?50000:10000} disabled={busy} value={draft.body} onChange={e=>change('body',e.target.value)}/></label>
   {!privacy&&<label>Simge<input maxLength={16} disabled={busy} value={draft.icon} onChange={e=>change('icon',e.target.value)}/></label>}
   {privacy&&<small>Paragrafları boş satırla ayır. Alt başlık için ## ve boşluk kullan. E-posta adresleri tıklanabilir gösterilir.</small>}
   <button type="submit" disabled={busy||!draft.title.trim()||!draft.body.trim()}>Önizle</button>{!privacy&&<button type="button" disabled={busy} onClick={()=>setDraft(null)}>Vazgeç</button>}
   {preview&&<article className="announcement-card"><small>Önizleme</small><h3>{draft.icon} {draft.title}</h3>{privacy?<PrivacyContent body={draft.body}/>:<p className="discussion-body">{draft.body}</p>}<button type="button" disabled={busy} onClick={publish}>{draft.id||privacy?'Değişiklikleri yayımla':'Yayımla'}</button></article>}
  </form>}
  {!privacy&&entries.map(entry=><article className="announcement-card" key={entry.id}><h4>{entry.icon} {entry.title}</h4><time>{new Date(entry.published_at).toLocaleDateString('tr-TR')}</time>{deleting?.id===entry.id?<div role="group" aria-label="Duyuru silme onayı"><p>Duyuru tüm kullanıcıların Yenilikler listesinden kaldırılacak. Silinsin mi?</p><button type="button" disabled={busy} onClick={()=>perform(async()=>{await writeContent('delete',{id:deleting.id,revision:deleting.revision});setDeleting(null);setAttempt(v=>v+1);setNotice('Duyuru silindi.')})}>Evet, sil</button><button type="button" disabled={busy} onClick={()=>setDeleting(null)}>Vazgeç</button></div>:<><button type="button" disabled={busy||!!draft} onClick={()=>edit(entry)}>Düzenle</button><button type="button" disabled={busy||!!draft} onClick={()=>setDeleting(entry)}>Sil</button></>}</article>)}
  {!privacy&&more&&<button type="button" disabled={busy} onClick={()=>perform(async()=>{const data=await readContent('list',{before_id:entries.at(-1).id});setEntries(v=>[...v,...data.entries]);setMore(data.entries.length===30)})}>Daha fazla</button>}
 </div>
}
