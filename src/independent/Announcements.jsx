import { useEffect,useRef,useState } from 'react'
import { Check, Megaphone } from 'lucide-react'
import { readContent,writeContent } from './contentClient'
import { DateText } from '../components/ui'
import { t } from '../i18n/index.js'

export default function Announcements({onRead,reload=0}){
 const [entries,setEntries]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[more,setMore]=useState(false),[attempt,setAttempt]=useState(0)
 const locked=useRef(false)
 useEffect(()=>{
  const controller=new AbortController();setBusy(true);setError('')
  readContent('list',{},controller.signal).then(data=>{if(!controller.signal.aborted){setEntries(data.entries);setMore(data.entries.length===30)}}).catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
  return()=>controller.abort()
 },[attempt,reload])
 // Poll only the first page; don't remove older loaded entries while someone is reading them.
 useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden&&!locked.current&&entries.length<=30)setAttempt(v=>v+1)},30000);return()=>clearInterval(timer)},[entries.length])
 useEffect(()=>{const refresh=()=>{if(!document.hidden&&!locked.current)setAttempt(v=>v+1)};window.addEventListener('focus',refresh);window.addEventListener('independent-content-changed',refresh);return()=>{window.removeEventListener('focus',refresh);window.removeEventListener('independent-content-changed',refresh)}},[])
 async function run(task){if(locked.current)return;locked.current=true;setBusy(true);setError('');try{await task()}catch(err){setError(err.message)}finally{locked.current=false;setBusy(false)}}
 return <section className="announcements-section" aria-label={t('Yenilikler')}>
  {error&&<p role="alert" className="auth-error">{error}</p>}
  {!busy&&!error&&!entries.length&&<p className="notifications-empty">{t('Henüz duyuru yok.')}</p>}
  {entries.map(entry=><article className={'announcement-card'+(entry.read_at?'':' is-unread')} key={entry.id}>
    <div className="announcement-head">
      <span className="notification-icon announcement-icon" aria-hidden="true"><Megaphone/></span>
      <div className="announcement-meta">
        <h3>{entry.title}</h3>
        <small><DateText value={entry.published_at}/></small>
      </div>
      {!entry.read_at&&<span className="unread-dot"><span className="sr-only">{t('Okunmadı')}</span></span>}
    </div>
    <p className="discussion-body">{entry.body}</p>
    {!entry.read_at&&<button type="button" className="btn-cancel announcement-read" disabled={busy} onClick={()=>run(async()=>{await writeContent('read',{id:entry.id});setEntries(previous=>previous.map(e=>e.id===entry.id?{...e,read_at:new Date().toISOString()}:e));onRead?.()})}><Check aria-hidden="true"/>{t('Okudum')}</button>}
  </article>)}
  {more&&<button type="button" className="btn-cancel notifications-more" disabled={busy} onClick={()=>run(async()=>{const data=await readContent('list',{before_id:entries.at(-1).id});setEntries(previous=>[...new Map([...previous,...data.entries].map(e=>[e.id,e])).values()]);setMore(data.entries.length===30)})}>{t('Daha fazla göster')}</button>}
  {busy&&<p role="status" className="notifications-status">{t('Yükleniyor…')}</p>}
 </section>
}
