import { useEffect,useRef,useState } from 'react'
import { readContent,writeContent } from './contentClient'

export default function Announcements({onRead}){
 const [entries,setEntries]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[more,setMore]=useState(false),[attempt,setAttempt]=useState(0)
 const locked=useRef(false)
 useEffect(()=>{
  const controller=new AbortController();setBusy(true);setError('')
  readContent('list',{},controller.signal).then(data=>{if(!controller.signal.aborted){setEntries(data.entries);setMore(data.entries.length===30)}}).catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
  return()=>controller.abort()
 },[attempt])
 // Poll only the first page; don't remove older loaded entries while someone is reading them.
 useEffect(()=>{const timer=setInterval(()=>{if(!document.hidden&&!locked.current&&entries.length<=30)setAttempt(v=>v+1)},30000);return()=>clearInterval(timer)},[entries.length])
 useEffect(()=>{const refresh=()=>{if(!document.hidden&&!locked.current)setAttempt(v=>v+1)};window.addEventListener('focus',refresh);window.addEventListener('independent-content-changed',refresh);return()=>{window.removeEventListener('focus',refresh);window.removeEventListener('independent-content-changed',refresh)}},[])
 async function run(task){if(locked.current)return;locked.current=true;setBusy(true);setError('');try{await task()}catch(err){setError(err.message)}finally{locked.current=false;setBusy(false)}}
 return <section aria-label="Yenilikler">
  <button type="button" disabled={busy} onClick={()=>setAttempt(v=>v+1)}>Yenile</button>{error&&<p role="alert">{error}</p>}{busy&&<p role="status">Yükleniyor…</p>}
  {!busy&&!error&&!entries.length&&<p>Henüz duyuru yok.</p>}
  {entries.map(entry=><article className="announcement-card" key={entry.id}><h3>{entry.icon} {entry.title}</h3><time dateTime={entry.published_at}>{new Date(entry.published_at).toLocaleDateString('tr-TR')}</time><p className="discussion-body">{entry.body}</p>{entry.read_at?<small>Okundu</small>:<button type="button" disabled={busy} onClick={()=>run(async()=>{await writeContent('read',{id:entry.id});setEntries(previous=>previous.map(e=>e.id===entry.id?{...e,read_at:new Date().toISOString()}:e));onRead?.()})}>Okudum</button>}</article>)}
  {more&&<button type="button" disabled={busy} onClick={()=>run(async()=>{const data=await readContent('list',{before_id:entries.at(-1).id});setEntries(previous=>[...new Map([...previous,...data.entries].map(e=>[e.id,e])).values()]);setMore(data.entries.length===30)})}>Daha fazla</button>}
 </section>
}
