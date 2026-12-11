import { useEffect, useRef, useState } from 'react'
import { mergeDiscussion, readDiscussion, writeDiscussion } from './discussionClient'
import { ThumbsDown, ThumbsUp, X } from 'lucide-react'

export default function CommentsPanel({itemId,onChanged,onClose,focus=null}) {
  const [entries,setEntries]=useState([]),[cursor,setCursor]=useState(null),[more,setMore]=useState(false)
  const [body,setBody]=useState(''),[anonymous,setAnonymous]=useState(false),[reply,setReply]=useState(null)
  const [error,setError]=useState(''),[busy,setBusy]=useState(true),[deleting,setDeleting]=useState(null),[attempt,setAttempt]=useState(0)
  const locked=useRef(false),alive=useRef(true),input=useRef(null)
  const [useFocus,setUseFocus]=useState(Boolean(focus))
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
  useEffect(()=>{
    const controller=new AbortController();setBusy(true);setError('');setEntries([]);setCursor(null)
    readDiscussion('list',{item_id:String(itemId),...(useFocus?focus?.cursor:{})},controller.signal).then(data=>{
      if(!controller.signal.aborted){setEntries(mergeDiscussion(useFocus&&focus?.root?[focus.root]:[],data.entries));setCursor({after_thread:data.after_thread,after_id:data.after_id});setMore(data.has_more)}
    }).catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
    return()=>controller.abort()
  },[itemId,attempt,focus,useFocus])
  async function run(action){
    if(busy||locked.current)return
    locked.current=true;setBusy(true);setError('')
    try{await action()}catch(err){if(alive.current){setError(err.message);if([401,403,404].includes(err.status))setEntries([])}}
    finally{locked.current=false;if(alive.current)setBusy(false)}
  }
  const submit=event=>{event.preventDefault();if(!body.trim())return;run(async()=>{
    const data=await writeDiscussion('add',{item_id:String(itemId),body,anonymous,parent_id:reply?.id||null})
    if(!alive.current)return
    setEntries(previous=>mergeDiscussion(previous,[data.entry]));setBody('');setReply(null);onChanged()
  })}
  const vote=(entry,value)=>run(async()=>{
    const data=await writeDiscussion('comment_vote',{comment_id:entry.id,reaction:entry.my_reaction===value?null:value})
    if(alive.current)setEntries(previous=>mergeDiscussion(previous,[data.entry]))
  })
  return <section className="independent-comments" aria-label="Yorumlar">
    <div className="discussion-heading"><h4>Yorumlar</h4><button type="button" disabled={busy} onClick={onClose} aria-label="Yorumları kapat"><X aria-hidden="true"/></button></div>
    {useFocus&&<button type="button" disabled={busy} onClick={()=>setUseFocus(false)}>Tüm yorumları göster</button>}
    {error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>Yenile</button></p>}
    {!entries.length&&!busy&&!error&&<p>İlk yorumu sen yaz.</p>}
    <div>{entries.map(entry=><div key={entry.id} className={'discussion-entry'+(entry.parent_id?' discussion-reply':'')+(entry.id===focus?.comment_id?' discussion-focused':'')}>
      <strong>{entry.anonymous?'Anonim':entry.display_name||entry.username||'Kullanıcı'}</strong>{!entry.anonymous&&entry.username&&<small> @{entry.username}</small>}
      <p className="discussion-body">{entry.body}</p>
      <div className="discussion-actions">
        <button type="button" disabled={busy||entry.own} aria-pressed={entry.my_reaction===1} aria-label="Yorumu beğen" onClick={()=>vote(entry,1)}><ThumbsUp aria-hidden="true"/>{entry.likes}</button>
        <button type="button" disabled={busy||entry.own} aria-pressed={entry.my_reaction===-1} aria-label="Yorumu beğenme" onClick={()=>vote(entry,-1)}><ThumbsDown aria-hidden="true"/>{entry.dislikes}</button>
        {!entry.parent_id&&<button type="button" disabled={busy} onClick={()=>{setReply(entry);input.current?.focus({preventScroll:true})}}>Yanıtla</button>}
        {entry.can_delete&&<button type="button" disabled={busy} onClick={()=>setDeleting(entry.id)}>Sil</button>}
      </div>
      {deleting===entry.id&&<div role="group" aria-label="Yorumu silme onayı"><p>Bu yorum silinsin mi?</p><button type="button" disabled={busy} onClick={()=>setDeleting(null)}>Vazgeç</button><button type="button" disabled={busy} onClick={()=>run(async()=>{
        await writeDiscussion('delete',{comment_id:entry.id});if(!alive.current)return
        setEntries(previous=>previous.filter(value=>value.id!==entry.id));setDeleting(null);if(reply?.id===entry.id)setReply(null);onChanged()
      })}>Sil</button></div>}
    </div>)}</div>
    {more&&<button type="button" disabled={busy} onClick={()=>run(async()=>{
      const data=await readDiscussion('list',{item_id:String(itemId),...cursor})
      if(!alive.current)return
      setEntries(previous=>mergeDiscussion(previous,data.entries));setCursor({after_thread:data.after_thread,after_id:data.after_id});setMore(data.has_more)
    })}>Daha fazla yorum</button>}
    {busy&&<p role="status">Yükleniyor…</p>}
    <form onSubmit={submit}>
      {reply&&<p>Yanıt: {reply.body.slice(0,80)} <button type="button" disabled={busy} onClick={()=>setReply(null)}>Vazgeç</button></p>}
      <label>Yorumun<textarea ref={input} required value={body} onChange={event=>setBody(event.target.value)} disabled={busy} rows={3}/></label>
      <label className="discussion-anonymous"><input type="checkbox" checked={anonymous} onChange={event=>setAnonymous(event.target.checked)} disabled={busy}/> Anonim paylaş</label>
      <button type="submit" disabled={busy||!body.trim()}>Gönder</button>
    </form>
  </section>
}
