import { useEffect, useRef, useState } from 'react'
import { markNotificationRead, notificationText, readNotifications } from './notificationClient'
import ItemEngagement from './ItemEngagement'
import useEngagement from './useEngagement'
import Announcements from './Announcements'

export default function NotificationsDialog({onClose,onRead,onFriend,counts}){
 const [tab,setTab]=useState('personal')
 const dialog=useRef(null),locked=useRef(false)
 const [entries,setEntries]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState('')
 const [more,setMore]=useState(false),[attempt,setAttempt]=useState(0),[target,setTarget]=useState(null)
 const engagement=useEngagement(target?.item?[target.item]:[])
 useEffect(()=>{
  const element=dialog.current,opener=document.activeElement,overflow=document.body.style.overflow
  element.showModal();document.body.style.overflow='hidden'
  return()=>{element.close();document.body.style.overflow=overflow;if(opener?.isConnected)opener.focus({preventScroll:true})}
 },[])
 useEffect(()=>{
  const controller=new AbortController();setBusy(true);setError('')
  readNotifications('list',{},controller.signal).then(data=>{if(!controller.signal.aborted){setEntries(data.entries);setMore(data.entries.length===30)}})
   .catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
  return()=>controller.abort()
 },[attempt])
 async function run(action){if(busy||locked.current)return;locked.current=true;setBusy(true);setError('');try{await action()}catch(err){setError(err.message)}finally{locked.current=false;setBusy(false)}}
 async function mark(entry){
  if(!entry.read_at){await markNotificationRead(entry.id);setEntries(previous=>previous.map(n=>n.id===entry.id?{...n,read_at:new Date().toISOString()}:n));onRead()}
 }
 const open=entry=>run(async()=>{
  const data=await readNotifications('target',{id:entry.id})
  await mark(entry)
  if(data.kind==='friend'||data.kind==='friend_request'){onFriend(data.kind==='friend'?{id:data.profile_id}:null);return}
  setTarget(data)
 })
 return <dialog ref={dialog} className="add-item-dialog notifications-dialog" aria-labelledby="notifications-title" onCancel={event=>{event.preventDefault();if(!busy&&!locked.current)onClose()}}>
  <div className="add-item-dialog-heading"><h2 id="notifications-title">Bildirimlerim</h2><button type="button" disabled={busy} aria-label="Kapat" onClick={onClose}>×</button></div>
  {error&&<p role="alert">{error}</p>}
  <div className="independent-notification-tabs"><button type="button" disabled={busy} aria-pressed={tab==='personal'} onClick={()=>setTab('personal')}>Bildirimler {counts?.personal||''}</button><button type="button" disabled={busy} aria-pressed={tab==='news'} onClick={()=>setTab('news')}>Yenilikler {counts?.news||''}</button></div>
  {tab==='news'?<Announcements onRead={onRead}/>:<>
  {target?<><button type="button" className="btn-cancel" disabled={busy} onClick={()=>setTarget(null)}>← Bildirimlere dön</button>
    <article className="notification-target">
      {/^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(target.item.poster_path||'')&&<img className="notification-poster" src={'https://image.tmdb.org/t/p/w185'+target.item.poster_path} alt=""/>}
      <h3>{target.item.title}</h3><p>{[target.item.creator,target.item.year].filter(Boolean).join(' · ')}</p>{target.item.note&&<p className="discussion-body">{target.item.note}</p>}
      <ItemEngagement key={target.item.id+':'+(target.comment_id||'')} itemId={target.item.id} summary={engagement.values[target.item.id]} error={engagement.error} onRetry={engagement.reload} focus={target.comment_id?target:null}/>
    </article>
  </>:<>
    <button type="button" className="btn-cancel" disabled={busy} onClick={()=>{setAttempt(value=>value+1);onRead()}}>Yenile</button>
    {!busy&&!entries.length&&!error&&<p>Henüz bildirimin yok.</p>}
    <ul className="independent-notifications">{entries.map(entry=><li key={entry.id} className={entry.read_at?'':'unread'}>
      <button type="button" className="notification-link" disabled={busy} onClick={()=>open(entry)}>{notificationText(entry)}<small>{new Date(entry.created_at).toLocaleString('tr-TR')}</small></button>
      {!entry.read_at?<button type="button" className="btn-cancel notification-read" disabled={busy} onClick={()=>run(()=>mark(entry))}>Okundu</button>:<small>Okundu</small>}
    </li>)}</ul>
    {more&&<button type="button" disabled={busy} onClick={()=>run(async()=>{const data=await readNotifications('list',{before_id:entries.at(-1).id});setEntries(previous=>[...new Map([...previous,...data.entries].map(n=>[n.id,n])).values()]);setMore(data.entries.length===30)})}>Daha fazla</button>}
  </>}
  </>}
  {busy&&<p role="status">Yükleniyor…</p>}
 </dialog>
}
