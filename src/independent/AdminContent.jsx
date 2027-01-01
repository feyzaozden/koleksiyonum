import { useEffect,useRef,useState } from 'react'
import { Check, ChevronDown, Eye, Megaphone, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import OverflowMenu from '../components/OverflowMenu'
import { readContent,writeContent } from './contentClient'
import PrivacyContent from '../components/PrivacyContent'
import { DateText } from '../components/ui'
import AccessHistory from './AccessHistory'
import AccountControls from './AccountControls'
import ServerErrors from './ServerErrors'
import SharedItems from './SharedItems'
import Moderation from './Moderation'
import ClaudeConnection from './ClaudeConnection'
import { LetterAdmin } from './LetterForm'
import { YearSummaryAdmin } from '../yearSummary/YearSummaryCard'

const sections = [
 ['announcements', 'Duyurular'],
 ['summaries', 'Özetler'],
 ['privacy', 'Gizlilik politikasını düzenle'],
 ['activity', 'Aktivite kayıtları'],
 ['accounts', 'Hesap yönetimi'],
 ['moderation', 'Yorum denetimi'],
 ['shared', 'Ortak içerikler'],
 ['claude', 'Claude bağlantısı'],
 ['errors', 'Hata kayıtları'],
]

export default function AdminContent({disabled,onBusyChange,name}){
 const [allowed,setAllowed]=useState(false),[open,setOpen]=useState(false),[section,setSection]=useState(null)
 useEffect(()=>{const controller=new AbortController();readContent('permission',{},controller.signal).then(data=>{if(!controller.signal.aborted)setAllowed(data.admin)}).catch(()=>{});return()=>controller.abort()},[])
 // Şikâyet bildirimine basınca bu bölüm açılır ve ekrana gelir.
 useEffect(()=>{
  if(!allowed)return
  const show=()=>{if(location.hash==='#profilim/yorum-denetimi'){setOpen(true);setSection('moderation');setTimeout(()=>document.getElementById('admin-moderation')?.parentElement.scrollIntoView({block:'start'}),0)}}
  show();window.addEventListener('hashchange',show)
  return()=>window.removeEventListener('hashchange',show)
 },[allowed])
 if(!allowed)return null
 return <section className="profile-password" aria-label="Admin">
  <button type="button" className="password-toggle" disabled={disabled} aria-expanded={open} aria-controls="workspace-admin-sections" onClick={()=>setOpen(v=>!v)}><span>Admin</span><ChevronDown aria-hidden="true" className="password-toggle-icon"/></button>
  <div id="workspace-admin-sections" className="workspace-admin-sections" hidden={!open}>
   {open && sections.map(([key, title]) => <div className="workspace-admin-section" key={key}>
    <button type="button" className="password-toggle admin-section-toggle" disabled={disabled} aria-expanded={section===key} aria-controls={`admin-${key}`} onClick={()=>setSection(value=>value===key?null:key)}>
     <span>{title}</span><ChevronDown aria-hidden="true" className="password-toggle-icon"/>
    </button>
    <div id={`admin-${key}`} className="workspace-admin-content" hidden={section!==key}>
     {section===key && (key==='summaries' ? <Summaries disabled={disabled} name={name} onBusyChange={onBusyChange}/> : key==='accounts' ? <AccountControls onBusyChange={onBusyChange}/> : key==='activity' ? <AccessHistory/> : key==='moderation' ? <Moderation/> : key==='shared' ? <SharedItems/> : key==='claude' ? <ClaudeConnection/> : key==='errors' ? <ServerErrors/> : <Manager privacy={key==='privacy'} onBusyChange={onBusyChange}/>)}
    </div>
   </div>)}
  </div>
 </section>
}
// Özetler: aylık mektup ve yılın özeti için yöneticinin önizleme araçları.
function Summaries({disabled,name,onBusyChange}){
 return <div className="admin-summaries">
  <section className="admin-summary-group" aria-labelledby="admin-summary-month"><h3 id="admin-summary-month">Aylık özet</h3><LetterAdmin disabled={disabled} name={name} onBusyChange={onBusyChange}/></section>
  <section className="admin-summary-group" aria-labelledby="admin-summary-year"><h3 id="admin-summary-year">Yıllık özet</h3><YearSummaryAdmin disabled={disabled}/></section>
 </div>
}

function Manager({privacy,onBusyChange}){
 const [entries,setEntries]=useState([]),[draft,setDraft]=useState(null),[preview,setPreview]=useState(false),[deleting,setDeleting]=useState(null),[deleteError,setDeleteError]=useState('')
 const [busy,setBusy]=useState(false),[loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[more,setMore]=useState(false),[attempt,setAttempt]=useState(0)
 const locked=useRef(false),dialog=useRef(null),cancelButton=useRef(null)
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('')
  readContent(privacy?'privacy':'list',{},controller.signal).then(data=>{if(!controller.signal.aborted){if(privacy)setDraft(data.policy);else{setEntries(data.entries);setMore(data.entries.length===30)}}}).catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
  return()=>controller.abort()
 },[privacy,attempt])
 useEffect(()=>{
  if(!deleting)return
  const element=dialog.current,opener=document.activeElement
  element.showModal();cancelButton.current?.focus()
  return()=>{element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
 },[deleting])
 async function perform(task,onFail=setError){if(locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);onFail('');setNotice('');try{await task()}catch(err){onFail(err.message)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
 // Duyurularda simge alanı arayüzde gösterilmez; yeni duyuruda gönderilmez, düzenlemede mevcut değer korunur.
 function edit(entry){setDraft(entry?{...entry}:{title:'',body:''});setPreview(false);setDeleting(null);setNotice('');setError('')}
 function change(key,value){setDraft(d=>({...d,[key]:value}));setPreview(false)}
 async function publish(){await perform(async()=>{
  const data=await writeContent(privacy?'privacy-save':draft.id?'edit':'create',{title:draft.title,body:draft.body,...(privacy?{revision:draft.revision,title_en:draft.title_en,body_en:draft.body_en}:{...(draft.icon!==undefined?{icon:draft.icon}:{}),...(draft.id?{id:draft.id,revision:draft.revision}:{})})})
  setPreview(false);setDraft(privacy?data.policy:null);setNotice(privacy?'Gizlilik politikası yayımlandı.':'Duyuru kaydedildi.');if(!privacy)setAttempt(v=>v+1)
 })}
 const closeDelete=()=>{if(!busy){setDeleting(null);setDeleteError('')}}
 return <div className="admin-manager">
  {error&&<p role="alert" className="auth-error">{error}</p>}{notice&&<p role="status" className="admin-notice">{notice}</p>}
  <div className="admin-toolbar">
   <button type="button" className="btn-cancel" disabled={busy||loading} onClick={()=>{setPreview(false);setAttempt(v=>v+1)}}><RefreshCw aria-hidden="true"/>{privacy?'Güncel metni yükle (taslak yerine)':'Listeyi yenile'}</button>
   {!privacy&&!draft&&<button type="button" className="btn-cancel" disabled={busy||loading} onClick={()=>edit(null)}><Plus aria-hidden="true"/>Duyuru paylaş</button>}
  </div>
  {loading&&<p role="status" className="admin-hint">Yükleniyor…</p>}
  {draft&&<form className="auth-form admin-form" onSubmit={e=>{e.preventDefault();setPreview(true)}}>
   <label>Başlık<input required maxLength={200} disabled={busy} value={draft.title} onChange={e=>change('title',e.target.value)}/></label>
   <label>Metin<textarea required rows={privacy?12:5} maxLength={privacy?50000:10000} disabled={busy} value={draft.body} onChange={e=>change('body',e.target.value)}/></label>
   {privacy&&<>
    <label>İngilizce başlık<input maxLength={200} disabled={busy} value={draft.title_en??''} onChange={e=>change('title_en',e.target.value)}/></label>
    <label>İngilizce metin<textarea rows={12} maxLength={50000} disabled={busy} value={draft.body_en??''} onChange={e=>change('body_en',e.target.value)}/></label>
    <small className="admin-hint">İngilizce metin boşsa siteyi İngilizce kullananlar da Türkçe metni görür. Türkçe metni değiştirince İngilizcesini de güncelle.</small>
   </>}
   {privacy&&<small className="admin-hint">Paragrafları boş satırla ayır. Alt başlık için ## ve boşluk kullan. E-posta adresleri tıklanabilir gösterilir.</small>}
   <div className="admin-form-actions">
    {!privacy&&<button type="button" className="btn-cancel" disabled={busy} onClick={()=>setDraft(null)}>Vazgeç</button>}
    <button type="submit" className="btn-cancel" disabled={busy||!draft.title.trim()||!draft.body.trim()}><Eye aria-hidden="true"/>Önizle</button>
   </div>
   {preview&&<article className="announcement-card admin-preview" aria-label="Önizleme">
    <span className="admin-preview-label">Önizleme</span>
    {privacy?<><h3>{draft.title}</h3><div className="privacy-content"><PrivacyContent body={draft.body}/></div>{draft.body_en?.trim()&&<><h3>{draft.title_en||'İngilizce metin'}</h3><div className="privacy-content" lang="en"><PrivacyContent body={draft.body_en}/></div></>}</>:<>
     <div className="announcement-head"><span className="notification-icon announcement-icon" aria-hidden="true"><Megaphone/></span><div className="announcement-meta"><h3>{draft.title}</h3></div></div>
     <p className="discussion-body">{draft.body}</p>
    </>}
    <button type="button" className="btn-cancel" disabled={busy} onClick={publish}><Check aria-hidden="true"/>{busy?'Yayımlanıyor…':draft.id||privacy?'Değişiklikleri yayımla':'Yayımla'}</button>
   </article>}
  </form>}
  {!privacy&&entries.length>0&&<ul className="admin-entry-list">{entries.map(entry=><li className="announcement-card" key={entry.id}>
   <div className="announcement-head">
    <span className="notification-icon announcement-icon" aria-hidden="true"><Megaphone/></span>
    <div className="announcement-meta"><h4>{entry.title}</h4><small><DateText value={entry.published_at}/></small></div>
    <OverflowMenu label={entry.title+' için seçenekler'} disabled={busy||!!draft}>{run=><>
     <button type="button" onClick={run(()=>edit(entry))}><Pencil aria-hidden="true"/>Düzenle</button>
     <button type="button" className="delete" onClick={run(()=>{setDeleteError('');setDeleting(entry)})}><Trash2 aria-hidden="true"/>Sil</button>
    </>}</OverflowMenu>
   </div>
   <p className="discussion-body">{entry.body}</p>
  </li>)}</ul>}
  {!privacy&&!loading&&!error&&!entries.length&&<p className="admin-hint">Henüz duyuru yok.</p>}
  {!privacy&&more&&<button type="button" className="btn-cancel admin-more" disabled={busy} onClick={()=>perform(async()=>{const data=await readContent('list',{before_id:entries.at(-1).id});setEntries(v=>[...v,...data.entries]);setMore(data.entries.length===30)})}>Daha fazla göster</button>}
  {deleting&&<dialog ref={dialog} className="delete-dialog" aria-labelledby="admin-delete-title" aria-describedby="admin-delete-text" onCancel={e=>{e.preventDefault();closeDelete()}}>
   <span className="delete-dialog-symbol" aria-hidden="true"><Trash2/></span>
   <h2 id="admin-delete-title">Bu duyuruyu silmek istiyor musun?</h2>
   <p id="admin-delete-text"><strong>{deleting.title}</strong> tüm kullanıcıların Yenilikler listesinden kaldırılacak.</p>
   {deleteError&&<p role="alert" className="auth-error">{deleteError}</p>}
   <div className="modal-actions">
    <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={closeDelete}>Vazgeç</button>
    <button type="button" className="btn-danger" disabled={busy} onClick={()=>perform(async()=>{await writeContent('delete',{id:deleting.id,revision:deleting.revision});setDeleting(null);setAttempt(v=>v+1);setNotice('Duyuru silindi.')},setDeleteError)}>{busy?'Siliniyor…':'Duyuruyu sil'}</button>
   </div>
  </dialog>}
 </div>
}
