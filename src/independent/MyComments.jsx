import { useEffect, useRef, useState } from 'react'
import { readDiscussion, writeDiscussion } from './discussionClient'

export default function MyComments({disabled,onBusyChange}){
  const [open,setOpen]=useState(false),[entries,setEntries]=useState([]),[error,setError]=useState(''),[busy,setBusy]=useState(false)
  const [more,setMore]=useState(false),[cursor,setCursor]=useState('0'),[deleting,setDeleting]=useState(null),[attempt,setAttempt]=useState(0)
  const locked=useRef(false)
  useEffect(()=>{
    if(!open)return
    const controller=new AbortController();setBusy(true);setError('')
    readDiscussion('mine',{},controller.signal).then(data=>{if(!controller.signal.aborted){setEntries(data.entries);setMore(data.entries.length===30);setCursor(data.entries.at(-1)?.id||'0')}})
      .catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
    return()=>controller.abort()
  },[open,attempt])
  async function run(action){if(disabled||busy||locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);setError('');try{await action()}catch(err){setError(err.message)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
  return <section className="profile-password"><button type="button" className="password-toggle" aria-expanded={open} disabled={disabled||busy} onClick={()=>setOpen(value=>!value)}><span>Yorumlarım</span><span aria-hidden="true">{open?'−':'+'}</span></button>
    {open&&<div className="independent-comments">{error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>Yenile</button></p>}
      {entries.map(entry=><div className="discussion-entry" key={entry.id}><strong>{entry.title}</strong>{entry.anonymous&&<small> · Anonim</small>}<p className="discussion-body">{entry.body}</p>
        {deleting===entry.id?<><span>Yorum silinsin mi? </span><button type="button" disabled={busy} onClick={()=>setDeleting(null)}>Vazgeç</button><button type="button" disabled={busy} onClick={()=>run(async()=>{await writeDiscussion('delete',{comment_id:entry.id});setEntries(previous=>previous.filter(c=>c.id!==entry.id));setDeleting(null)})}>Sil</button></>:<button type="button" disabled={busy} onClick={()=>setDeleting(entry.id)}>Sil</button>}
      </div>)}
      {!entries.length&&!busy&&!error&&<p>Henüz yorumun yok.</p>}{busy&&<p role="status">Yükleniyor…</p>}
      {more&&<button type="button" disabled={busy} onClick={()=>run(async()=>{const data=await readDiscussion('mine',{after_id:cursor});setEntries(previous=>[...previous,...data.entries]);setMore(data.entries.length===30);setCursor(data.entries.at(-1)?.id||cursor)})}>Daha fazla</button>}
    </div>}
  </section>
}
