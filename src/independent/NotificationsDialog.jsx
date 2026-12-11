import { useEffect, useRef, useState } from 'react'
import { markNotificationRead, notificationText, readNotifications } from './notificationClient'
import ItemEngagement from './ItemEngagement'
import useEngagement from './useEngagement'
import Announcements from './Announcements'
import { ArrowLeft, MessageCircle, RefreshCw, ThumbsDown, ThumbsUp, UserPlus } from 'lucide-react'
import { Chip, DateText, ItemCover } from '../components/ui'

function kindIcon(entry){
 if(entry.kind==='comment'||entry.kind==='reply')return MessageCircle
 if(entry.kind==='friend'||entry.kind==='friend_request')return UserPlus
 return entry.reaction===1?ThumbsUp:ThumbsDown
}
// İçerik adı kalın: metindeki “…” kısmı <strong> olur.
function Message({entry}){
 return notificationText(entry).split(/“(.+?)”/).map((part,index)=>index%2?<strong key={index}>{part}</strong>:part)
}

export default function NotificationsDialog({onRead,onFriend,counts}){
 const [tab,setTab]=useState('personal'),[newsReload,setNewsReload]=useState(0)
 const locked=useRef(false)
 const [entries,setEntries]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState('')
 const [more,setMore]=useState(false),[attempt,setAttempt]=useState(0),[target,setTarget]=useState(null)
 const engagement=useEngagement(target?.item?[target.item]:[])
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
 return <section className="workspace-subpage notifications-dialog" aria-labelledby="notifications-title">
  <h2 id="notifications-title" className="sr-only">Bildirimlerim</h2>
  {error&&<p role="alert">{error}</p>}
  <div className="toolbar">
   <div className="chip-row" role="group" aria-label="Bildirim listeleri">
    <Chip disabled={busy} selected={tab==='personal'} count={counts?.personal||null} onClick={()=>setTab('personal')}>Bildirimler</Chip>
    <Chip disabled={busy} selected={tab==='news'} count={counts?.news||null} onClick={()=>setTab('news')}>Yenilikler</Chip>
   </div>
   {!target&&<button type="button" className="btn-cancel toolbar-end" disabled={busy} onClick={()=>{if(tab==='news')setNewsReload(value=>value+1);else setAttempt(value=>value+1);onRead()}}><RefreshCw aria-hidden="true"/>Yenile</button>}
  </div>
  {tab==='news'?<Announcements onRead={onRead} reload={newsReload}/>:<>
  {target?<><button type="button" className="btn-cancel back-button" disabled={busy} onClick={()=>setTarget(null)}><ArrowLeft aria-hidden="true"/>Bildirimlere dön</button>
    <article className="notification-target">
      <ItemCover item={target.item} className="notification-poster"/>
      <h3>{target.item.title}</h3><p>{[target.item.creator,target.item.year].filter(Boolean).join(' · ')}</p>{target.item.note&&<p className="discussion-body">{target.item.note}</p>}
      <ItemEngagement key={target.item.id+':'+(target.comment_id||'')} itemId={target.item.id} summary={engagement.values[target.item.id]} error={engagement.error} onRetry={engagement.reload} focus={target.comment_id?target:null}/>
    </article>
  </>:<>
    {!busy&&!entries.length&&!error&&<p>Henüz bildirimin yok.</p>}
    <ul className="independent-notifications">{entries.map(entry=>{const Icon=kindIcon(entry);return <li key={entry.id} className={entry.read_at?'':'unread'}>
      <span className="notification-icon" aria-hidden="true"><Icon/></span>
      <button type="button" className="notification-link" disabled={busy} onClick={()=>open(entry)}>
       <span className="notification-text"><Message entry={entry}/></span>
       <small><DateText value={entry.created_at}/></small>
      </button>
      {!entry.read_at&&<span className="unread-dot"><span className="sr-only">Okunmadı</span></span>}
    </li>})}</ul>
    {more&&<button type="button" className="btn-cancel" disabled={busy} onClick={()=>run(async()=>{const data=await readNotifications('list',{before_id:entries.at(-1).id});setEntries(previous=>[...new Map([...previous,...data.entries].map(n=>[n.id,n])).values()]);setMore(data.entries.length===30)})}>Daha fazla</button>}
  </>}
  </>}
  {busy&&<p role="status">Yükleniyor…</p>}
 </section>
}
