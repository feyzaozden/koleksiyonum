import { useEffect,useRef,useState } from 'react'
import { Globe, RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { request } from './client'
import { DateText, Select } from '../components/ui'
const labels={account_created:'Yeni hesap',account_controls_changed:'Hesap ayarlar\u0131 de\u011fi\u015ftirildi',account_deleted:'Hesap silindi',auth_login:'Giriş / yeni oturum',site_opened:'Site açıldı',page_reloaded:'Sayfa yenilendi',item_added:'İçerik eklendi',item_updated:'İçerik güncellendi',item_deleted:'İçerik silindi',comment_added:'Yorum yapıldı',reply_added:'Yanıt verildi',comment_deleted:'Yorum silindi',item_reaction:'İçerik tepkisi',comment_reaction:'Yorum tepkisi',friend_requested:'Arkadaşlık isteği gönderildi',friend_accepted:'Arkadaş olundu',friend_removed:'Arkadaşlık / istek kaldırıldı'}
function describe(d={}){
 const parts=[]
 if(d.current){
  const names={block_items:'İçerik kısıtı',block_comments:'Yorum kısıtı',block_reactions:'Tepki kısıtı',disabled:'Hesap durdurma'}
  for(const [key,label] of Object.entries(names))if(d.previous?.[key]!==d.current[key])parts.push(`${label}: ${d.current[key]?'etkin':'kaldırıldı'}`)
 }
 if(d.title)parts.push(d.title)
 if(d.item_id)parts.push(`İçerik #${d.item_id}`)
 if(d.comment_id)parts.push(`Yorum #${d.comment_id}`)
 if(d.related_username)parts.push(`@${d.related_username}`)
 if(Object.hasOwn(d,'reaction'))parts.push(d.reaction===1?'Beğendi':d.reaction===-1?'Beğenmedi':'Tepkisini kaldırdı')
 return parts.join(' · ')
}
const read=(filters,signal)=>request('/api/collection/activity/list?'+new URLSearchParams(filters),signal)
export default function AccessHistory(){
 const [username,setUsername]=useState(''),[action,setAction]=useState(''),[filters,setFilters]=useState({username:'',action:''}),[attempt,setAttempt]=useState(0)
 const [entries,setEntries]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState(''),[found,setFound]=useState(true),[more,setMore]=useState(false)
 const locked=useRef(false)
 useEffect(()=>{
  const controller=new AbortController();setBusy(true);setEntries([]);setError('');setFound(true)
  read(filters,controller.signal).then(data=>{if(!controller.signal.aborted){setEntries(data.entries);setFound(data.user_found);setMore(data.entries.length===50)}}).catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
  return()=>controller.abort()
 },[filters,attempt])
 async function next(){
  if(locked.current||busy)return
  locked.current=true;setBusy(true);setError('')
  try{const data=await read({...filters,before_id:entries.at(-1).id});setEntries(previous=>[...new Map([...previous,...data.entries].map(e=>[e.id,e])).values()]);setMore(data.entries.length===50)}catch(err){setError(err.message)}finally{locked.current=false;setBusy(false)}
 }
 return <section className="admin-activity" aria-label="Aktivite kayıtları">
  <p className="admin-hint">Son 90 gün · Tam tarih ve saat, tarihin üzerine gelince görünür. Tarayıcı bildirimleri kesin giriş kanıtı değildir; eksik olabilir. Sekmeyi kapatma veya açık sekmeye geri dönme bu listede yeni giriş sayılmaz.</p>
  <form className="independent-activity-filters" onSubmit={e=>{e.preventDefault();setFilters({username:username.trim(),action})}}>
   <label>Kullanıcı adı<input maxLength={30} value={username} disabled={busy} placeholder="Boş bırak: tüm kullanıcılar" onChange={e=>setUsername(e.target.value)}/></label>
   <label>Olay<Select aria-label="Olay" value={action} disabled={busy} onChange={e=>setAction(e.target.value)}><option value="">Tümü</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</Select></label>
   <div className="admin-filter-actions">
    <button type="submit" className="btn-cancel" disabled={busy}><Search aria-hidden="true"/>Ara</button>
    <button type="button" className="btn-cancel admin-icon-btn" disabled={busy} aria-label="Kayıtları yenile" title="Kayıtları yenile" onClick={()=>setAttempt(v=>v+1)}><RefreshCw aria-hidden="true"/></button>
   </div>
  </form>
  {error&&<p role="alert" className="auth-error">{error}</p>}{busy&&<p role="status" className="admin-hint">Yükleniyor…</p>}
  {!busy&&!error&&!found&&<p className="admin-hint">Kullanıcı bulunamadı.</p>}
  {!busy&&!error&&found&&!entries.length&&<p className="admin-hint">Bu filtrelere uygun kayıt yok. Geçmiş olaylar geriye dönük oluşturulmaz.</p>}
  {entries.length>0&&<ul className="independent-access-history">{entries.map(entry=>{
   const detail=describe(entry.details),server=entry.origin==='server'
   return <li key={entry.id}>
    <div className="access-entry-head"><strong>@{entry.username}</strong><DateText value={entry.occurred_at}/></div>
    <span className="access-entry-action">{labels[entry.action]||entry.action}</span>
    {detail&&<small>{detail}</small>}
    <span className={'access-entry-origin'+(server?' is-server':'')}>{server?<ShieldCheck aria-hidden="true"/>:<Globe aria-hidden="true"/>}{server?'Sunucu doğrulaması':'Tarayıcı bildirimi'}</span>
   </li>
  })}</ul>}
  {more&&<button type="button" className="btn-cancel admin-more" disabled={busy} onClick={next}>Daha eski kayıtlar</button>}
 </section>
}
