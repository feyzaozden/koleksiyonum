import { useEffect,useRef,useState } from 'react'
import { request } from './client'
const labels={account_controls_changed:'Hesap ayarlar\u0131 de\u011fi\u015ftirildi',auth_login:'Giriş / yeni oturum',site_opened:'Site açıldı',page_reloaded:'Sayfa yenilendi',item_added:'İçerik eklendi',item_updated:'İçerik güncellendi',item_deleted:'İçerik silindi',comment_added:'Yorum yapıldı',reply_added:'Yanıt verildi',comment_deleted:'Yorum silindi',item_reaction:'İçerik tepkisi',comment_reaction:'Yorum tepkisi',friend_requested:'Arkadaşlık isteği gönderildi',friend_accepted:'Arkadaş olundu',friend_removed:'Arkadaşlık / istek kaldırıldı'}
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
 return <section aria-label="Aktivite kayıtları">
  <p>Son 90 gün · Saatler Türkiye saatidir. Tarayıcı bildirimleri kesin giriş kanıtı değildir; eksik olabilir. Sekmeyi kapatma veya açık sekmeye geri dönme bu listede yeni giriş sayılmaz.</p>
  <form className="independent-activity-filters" onSubmit={e=>{e.preventDefault();setFilters({username:username.trim(),action})}}>
   <label>Kullanıcı adı<input maxLength={30} value={username} disabled={busy} placeholder="Boş bırak: tüm kullanıcılar" onChange={e=>setUsername(e.target.value)}/></label>
   <label>Olay<select aria-label="Olay" value={action} disabled={busy} onChange={e=>setAction(e.target.value)}><option value="">Tümü</option>{Object.entries(labels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
   <button type="submit" disabled={busy}>Ara</button><button type="button" disabled={busy} onClick={()=>setAttempt(v=>v+1)}>Yenile</button>
  </form>
  {error&&<p role="alert">{error}</p>}{busy&&<p role="status">Yükleniyor…</p>}
  {!busy&&!error&&!found&&<p>Kullanıcı bulunamadı.</p>}
  {!busy&&!error&&found&&!entries.length&&<p>Bu filtrelere uygun kayıt yok. Geçmiş olaylar geriye dönük oluşturulmaz.</p>}
  <ul className="independent-access-history">{entries.map(entry=><li key={entry.id}><strong>@{entry.username}</strong><span>{labels[entry.action]}</span><small>{describe(entry.details)}</small><small>{entry.origin==='server'?'Sunucu doğrulaması':'Tarayıcı bildirimi'}</small><time dateTime={entry.occurred_at}>{new Date(entry.occurred_at).toLocaleString('tr-TR',{timeZone:'Europe/Istanbul'})}</time></li>)}</ul>
  {more&&<button type="button" disabled={busy} onClick={next}>Daha eski kayıtlar</button>}
 </section>
}
