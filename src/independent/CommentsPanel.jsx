import { useEffect, useRef, useState } from 'react'
import { Reply, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react'
import { Avatar, DateText } from '../components/ui'
import { mergeDiscussion, readDiscussion, writeDiscussion } from './discussionClient'

function authorLabel(entry) {
  return entry.anonymous ? 'Anonim' : (entry.display_name || entry.username || 'Kullanıcı')
}

export default function CommentsPanel({itemId,onChanged,onClose,focus=null}) {
  const [entries,setEntries]=useState([]),[cursor,setCursor]=useState(null),[more,setMore]=useState(false)
  const [body,setBody]=useState(''),[anonymous,setAnonymous]=useState(false),[reply,setReply]=useState(null)
  const [error,setError]=useState(''),[deleteError,setDeleteError]=useState(''),[busy,setBusy]=useState(true),[deleting,setDeleting]=useState(null),[attempt,setAttempt]=useState(0)
  const locked=useRef(false),alive=useRef(true),input=useRef(null),dialog=useRef(null),cancelButton=useRef(null)
  const [useFocus,setUseFocus]=useState(Boolean(focus))
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
  useEffect(()=>{
    const controller=new AbortController();setBusy(true);setError('');setEntries([]);setCursor(null)
    readDiscussion('list',{item_id:String(itemId),...(useFocus?focus?.cursor:{})},controller.signal).then(data=>{
      if(!controller.signal.aborted){setEntries(mergeDiscussion(useFocus&&focus?.root?[focus.root]:[],data.entries));setCursor({after_thread:data.after_thread,after_id:data.after_id});setMore(data.has_more)}
    }).catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
    return()=>controller.abort()
  },[itemId,attempt,focus,useFocus])
  useEffect(()=>{
    if(!deleting)return
    const element=dialog.current,opener=document.activeElement
    element.showModal()
    cancelButton.current?.focus()
    return()=>{element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
  },[deleting])
  async function run(action,onFail=setError){
    if(busy||locked.current)return
    locked.current=true;setBusy(true);onFail('')
    try{await action()}catch(err){if(alive.current){onFail(err.message);if(onFail===setError&&[401,403,404].includes(err.status))setEntries([])}}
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
  const titleId='comment-delete-title-'+itemId,textId='comment-delete-text-'+itemId
  return <section className="independent-comments" aria-label="Yorumlar">
    <div className="discussion-heading"><h4>Yorumlar</h4><button type="button" className="icon-button" disabled={busy} onClick={onClose} aria-label="Yorumları kapat"><X aria-hidden="true"/></button></div>
    {useFocus&&<button type="button" className="btn-cancel discussion-aux-btn" disabled={busy} onClick={()=>setUseFocus(false)}>Tüm yorumları göster</button>}
    {error&&<p role="alert" className="auth-error">{error} <button type="button" className="btn-cancel discussion-aux-btn" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>Yenile</button></p>}
    {!entries.length&&!busy&&!error&&<p className="discussion-empty">İlk yorumu sen yaz.</p>}
    {entries.length>0&&<div className="discussion-list">{entries.map(entry=>{
      const author=authorLabel(entry)
      return <div key={entry.id} className={'discussion-entry'+(entry.parent_id?' discussion-reply':'')+(entry.id===focus?.comment_id?' discussion-focused':'')}>
        <div className="discussion-author">
          <Avatar className={'discussion-avatar'+(entry.anonymous?' is-anonymous':'')} name={author} src={!entry.anonymous&&entry.profile_id?'/api/collection/social/photo?user_id='+encodeURIComponent(entry.profile_id):null}/>
          <div className="discussion-meta">
            <span className="discussion-name"><strong>{author}</strong>{!entry.anonymous&&entry.username&&<small>@{entry.username}</small>}</span>
            {entry.created_at&&<small className="discussion-date"><DateText value={entry.created_at}/></small>}
          </div>
        </div>
        <p className="discussion-body">{entry.body}</p>
        <div className="discussion-actions">
          <button type="button" disabled={busy||entry.own} aria-pressed={entry.my_reaction===1} aria-label="Yorumu beğen" onClick={()=>vote(entry,1)}><ThumbsUp aria-hidden="true"/>{entry.likes}</button>
          <button type="button" disabled={busy||entry.own} aria-pressed={entry.my_reaction===-1} aria-label="Yorumu beğenme" onClick={()=>vote(entry,-1)}><ThumbsDown aria-hidden="true"/>{entry.dislikes}</button>
          {!entry.parent_id&&<button type="button" disabled={busy} onClick={()=>{setReply(entry);input.current?.focus({preventScroll:true})}}><Reply aria-hidden="true"/>Yanıtla</button>}
          {entry.can_delete&&<button type="button" className="discussion-delete" disabled={busy} onClick={()=>{setDeleteError('');setDeleting(entry)}}><Trash2 aria-hidden="true"/>Sil</button>}
        </div>
      </div>
    })}</div>}
    {more&&<button type="button" className="btn-cancel discussion-more" disabled={busy} onClick={()=>run(async()=>{
      const data=await readDiscussion('list',{item_id:String(itemId),...cursor})
      if(!alive.current)return
      setEntries(previous=>mergeDiscussion(previous,data.entries));setCursor({after_thread:data.after_thread,after_id:data.after_id});setMore(data.has_more)
    })}>Daha fazla yorum</button>}
    {busy&&!deleting&&<p role="status">Yükleniyor…</p>}
    <form onSubmit={submit}>
      {reply&&<div className="discussion-reply-box">
        <Reply aria-hidden="true" className="discussion-reply-icon"/>
        <div className="discussion-reply-text">
          <strong>{authorLabel(reply)} yorumuna yanıt</strong>
          <span>{reply.body}</span>
        </div>
        <button type="button" className="icon-button discussion-reply-cancel" disabled={busy} aria-label="Yanıtlamaktan vazgeç" onClick={()=>setReply(null)}><X aria-hidden="true"/></button>
      </div>}
      <label>Yorumun<textarea ref={input} required value={body} onChange={event=>setBody(event.target.value)} placeholder="Düşünceni yaz…" disabled={busy} rows={3}/></label>
      <div className="discussion-form-foot">
        <label className="discussion-anonymous"><input type="checkbox" checked={anonymous} onChange={event=>setAnonymous(event.target.checked)} disabled={busy}/><span>Anonim paylaş</span></label>
        <button type="submit" className="btn-cancel discussion-submit" disabled={busy||!body.trim()}>{reply?'Yanıt gönder':'Gönder'}</button>
      </div>
    </form>
    {deleting&&<dialog ref={dialog} className="delete-dialog" aria-labelledby={titleId} aria-describedby={textId}
      onKeyDown={event=>{if(event.key==='Escape')event.stopPropagation()}}
      onClick={event=>{if(event.target===event.currentTarget&&!busy){setDeleting(null);setDeleteError('')}}}
      onCancel={event=>{event.preventDefault();if(!busy){setDeleting(null);setDeleteError('')}}}>
      <span className="delete-dialog-symbol" aria-hidden="true"><Trash2/></span>
      <h2 id={titleId}>Bu yorumu silmek istiyor musun?</h2>
      <p id={textId}>Yorum kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>
      {deleteError&&<p role="alert" className="auth-error">{deleteError}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={()=>{setDeleting(null);setDeleteError('')}}>Vazgeç</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={()=>run(async()=>{
          await writeDiscussion('delete',{comment_id:deleting.id});if(!alive.current)return
          setEntries(previous=>previous.filter(value=>value.id!==deleting.id));if(reply?.id===deleting.id)setReply(null);setDeleting(null);setDeleteError('');onChanged()
        },setDeleteError)}>{busy?'Siliniyor…':'Yorumu sil'}</button>
      </div>
    </dialog>}
  </section>
}
