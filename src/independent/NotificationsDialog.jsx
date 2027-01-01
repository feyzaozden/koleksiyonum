import { useEffect, useRef, useState } from 'react'
import { markAllNotificationsRead, markNotificationRead, notificationText, readNotifications } from './notificationClient'
import { SpoilerGate } from '../components/ItemNote'
import ItemEngagement from './ItemEngagement'
import useEngagement from './useEngagement'
import Announcements from './Announcements'
import { ArrowLeft, BookOpen, Check, CheckCheck, Flag, Mail, MessageCircle, RefreshCw, ThumbsDown, ThumbsUp, UserPlus, X } from 'lucide-react'
import { openYearSummary } from '../yearSummary/yearSummaryClient.js'
import { TABS } from '../constants/tabs'
import { Chip, DateText, ItemCover, Rating } from '../components/ui'
import { t } from '../i18n/index.js'

function kindIcon(entry){
 if(entry.kind==='letter')return Mail
 if(entry.kind==='year_summary')return BookOpen
 if(entry.kind==='report')return Flag
 if(entry.kind==='comment'||entry.kind==='reply')return MessageCircle
 if(entry.kind==='friend'||entry.kind==='friend_request')return UserPlus
 return entry.reaction===1?ThumbsUp:ThumbsDown
}
// İçerik adı kalın: metindeki “…” kısmı <strong> olur.
function Message({entry}){
 return notificationText(entry).split(/“(.+?)”/).map((part,index)=>index%2?<strong key={index}>{part}</strong>:part)
}

export default function NotificationsDialog({onRead,onFriend,onLetter,counts,onClose}){
 const panel=useRef(null),closeRef=useRef(onClose)
 closeRef.current=onClose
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
 // Panel dışına tıklanınca ya da Esc'e basılınca kapanır.
 useEffect(()=>{
  const element=panel.current
  const onKey=event=>{if(event.key==='Escape'){closeRef.current();element.closest('.notifications-anchor')?.querySelector('button')?.focus()}}
  const onPointer=event=>{if(!element.closest('.notifications-anchor').contains(event.target))closeRef.current()}
  document.addEventListener('keydown',onKey);document.addEventListener('pointerdown',onPointer)
  element.focus({preventScroll:true})
  return()=>{document.removeEventListener('keydown',onKey);document.removeEventListener('pointerdown',onPointer)}
 },[])
 async function run(action){if(busy||locked.current)return;locked.current=true;setBusy(true);setError('');try{await action()}catch(err){setError(err.message)}finally{locked.current=false;setBusy(false)}}
 async function mark(entry){
  if(!entry.read_at){await markNotificationRead(entry.id);setEntries(previous=>previous.map(n=>n.id===entry.id?{...n,read_at:new Date().toISOString()}:n));onRead()}
 }
 // Okudum: bildirimi açmadan okundu yapar. Hepsini gördüm: bütün bildirimleri tek seferde okundu yapar.
 const markOne=entry=>run(()=>mark(entry))
 const markAll=()=>run(async()=>{await markAllNotificationsRead();const now=new Date().toISOString();setEntries(previous=>previous.map(n=>n.read_at?n:{...n,read_at:now}));onRead()})
 const unread=Math.max(counts?.personal||0,entries.filter(entry=>!entry.read_at).length)
 const open=entry=>run(async()=>{
  const data=await readNotifications('target',{id:entry.id})
  await mark(entry)
  if(data.kind==='letter'){onLetter(data.letter_id);return}
  if(data.kind==='report'){closeRef.current();location.hash='profilim/yorum-denetimi';return}
  if(data.kind==='year_summary'){closeRef.current();openYearSummary();return}
  if(data.kind==='friend'||data.kind==='friend_request'){onFriend(data.kind==='friend'?{id:data.profile_id}:null);return}
  setTarget(data)
 })
 const loadMore=()=>run(async()=>{const data=await readNotifications('list',{before_id:entries.at(-1).id});setEntries(previous=>[...new Map([...previous,...data.entries].map(n=>[n.id,n])).values()]);setMore(data.entries.length===30)})
 // Aşağı kaydırınca eskiler kendiliğinden yüklenir.
 const onScroll=event=>{const box=event.currentTarget;if(more&&!busy&&!target&&tab==='personal'&&box.scrollTop+box.clientHeight>=box.scrollHeight-80)loadMore()}
 const targetMeta=target?.item?[TABS[target.item.category]?.label,target.item.creator,target.item.year].filter(Boolean).join(' · '):''
 return <>
  <div className="drawer-backdrop" aria-hidden="true" onClick={onClose}/>
  <section ref={panel} id="notifications-panel" className="notifications-panel" aria-labelledby="notifications-title" tabIndex={-1} onScroll={onScroll}>
  <div className="notifications-head"><h2 id="notifications-title">{t('Bildirimler')}</h2><button type="button" className="icon-button" aria-label={t('Bildirimler panelini kapat')} onClick={onClose}><X aria-hidden="true"/></button></div>
  {error&&<p role="alert" className="auth-error">{error}</p>}
  <div className="toolbar">
   <div className="chip-row" role="group" aria-label={t('Bildirim listeleri')}>
    <Chip disabled={busy} selected={tab==='personal'} count={counts?.personal||null} onClick={()=>setTab('personal')}>{t('Bildirimler')}</Chip>
    <Chip disabled={busy} selected={tab==='news'} count={counts?.news||null} onClick={()=>setTab('news')}>{t('Yenilikler')}</Chip>
   </div>
   {!target&&<button type="button" className="btn-cancel toolbar-end notifications-refresh" disabled={busy} onClick={()=>{if(tab==='news')setNewsReload(value=>value+1);else setAttempt(value=>value+1);onRead()}}><RefreshCw aria-hidden="true"/>{t('Yenile')}</button>}
  </div>
  {tab==='news'?<Announcements onRead={onRead} reload={newsReload}/>:<>
  {target?<><button type="button" className="btn-cancel back-button" disabled={busy} onClick={()=>setTarget(null)}><ArrowLeft aria-hidden="true"/>{t('Bildirimlere dön')}</button>
    <article className="notification-target">
      <div className="notification-target-head">
        <ItemCover item={target.item} className={target.item.category==='muzik'?'notification-poster is-square':'notification-poster'}/>
        <div className="notification-target-info">
          <h3>{target.item.title}</h3>
          {targetMeta&&<p className="notification-target-meta">{targetMeta}</p>}
          <Rating value={target.item.rating}/>
        </div>
      </div>
      {target.item.note&&<SpoilerGate spoiler={target.item.note_spoiler}><p className="notification-target-note">{target.item.note}</p></SpoilerGate>}
      <ItemEngagement key={target.item.id+':'+(target.comment_id||'')} itemId={target.item.id} summary={engagement.values[target.item.id]} error={engagement.error} onRetry={engagement.reload} focus={target.comment_id?target:null} inline/>
    </article>
  </>:<>
    {!busy&&!entries.length&&!error&&<p className="notifications-empty">{t('Henüz bildirimin yok.')}</p>}
    {unread>0&&<div className="notifications-unread-bar"><span>{t('{n} okunmamış bildirim',{n:unread})}</span><button type="button" className="btn-cancel notification-read" disabled={busy} onClick={markAll}><CheckCheck aria-hidden="true"/>{t('Hepsini gördüm')}</button></div>}
    {entries.length>0&&<ul className="independent-notifications">{entries.map(entry=>{const Icon=kindIcon(entry);return <li key={entry.id} className={'notification-item'+(entry.read_at?'':' is-unread')}>
      <button type="button" className={'notification-row'+(entry.read_at?'':' is-unread')} disabled={busy} onClick={()=>open(entry)}>
        <span className="notification-icon" aria-hidden="true"><Icon/></span>
        <span className="notification-body">
          <span className="notification-text"><Message entry={entry}/></span>
          <small><DateText value={entry.created_at}/></small>
        </span>
        {!entry.read_at&&<span className="unread-dot"><span className="sr-only">{t('Okunmadı')}</span></span>}
      </button>
      {!entry.read_at&&<button type="button" className="btn-cancel notification-read notification-read-one" disabled={busy} onClick={()=>markOne(entry)}><Check aria-hidden="true"/>{t('Okudum')}</button>}
    </li>})}</ul>}
    {more&&<button type="button" className="btn-cancel notifications-more" disabled={busy} onClick={loadMore}>{t('Eskileri yükle')}</button>}
  </>}
  </>}
  {busy&&tab==='personal'&&<p role="status" className="notifications-status">{t('Yükleniyor…')}</p>}
 </section>
 </>
}
