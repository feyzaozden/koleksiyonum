import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react'
import { DateText } from '../components/ui'
import { readDiscussion, writeDiscussion } from './discussionClient'
import { lang, t } from '../i18n/index.js'

// Yorumun bulunduğu içerik: kendi içeriğinse Koleksiyonum'da, arkadaşınınsa onun profilinde açılır; yorumlar da açılır.
const commentHref=entry=>entry.own?'#koleksiyonum/'+entry.item_id+'/yorumlar':entry.owner_id?'#kesfet/'+entry.owner_id+'/'+entry.item_id+'/yorumlar':null
export default function MyComments({disabled,onBusyChange}){
  const [open,setOpen]=useState(false),[entries,setEntries]=useState([]),[error,setError]=useState(''),[deleteError,setDeleteError]=useState(''),[busy,setBusy]=useState(false)
  const [more,setMore]=useState(false),[cursor,setCursor]=useState('0'),[deleting,setDeleting]=useState(null),[attempt,setAttempt]=useState(0)
  const locked=useRef(false),dialog=useRef(null),cancelButton=useRef(null)
  useEffect(()=>{
    if(!open)return
    const controller=new AbortController();setBusy(true);setError('')
    readDiscussion('mine',{},controller.signal).then(data=>{if(!controller.signal.aborted){setEntries(data.entries);setMore(data.entries.length===30);setCursor(data.entries.at(-1)?.id||'0')}})
      .catch(err=>{if(!controller.signal.aborted)setError(err.message)}).finally(()=>{if(!controller.signal.aborted)setBusy(false)})
    return()=>controller.abort()
  },[open,attempt])
  useEffect(()=>{
    if(!deleting)return
    const element=dialog.current,opener=document.activeElement
    element.showModal()
    cancelButton.current?.focus()
    return()=>{element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
  },[deleting])
  async function run(action,onFail=setError){if(disabled||busy||locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);onFail('');try{await action()}catch(err){onFail(err.message)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
  return <section className="profile-password" aria-label={t('Yorumlarım')}>
    <button type="button" className="password-toggle" aria-expanded={open} aria-controls="profile-my-comments" disabled={disabled||busy} onClick={()=>setOpen(value=>!value)}><span>{t('Yorumlarım')}</span><ChevronDown aria-hidden="true" className="password-toggle-icon"/></button>
    {open&&<div id="profile-my-comments" className="my-comments">
      {error&&<p role="alert" className="auth-error">{error} <button type="button" className="btn-cancel" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>{t('Yenile')}</button></p>}
      {entries.length>0&&<ul className="my-comments-list">{entries.map(entry=><li className={'my-comment-card'+(commentHref(entry)?' is-link':'')} key={entry.id}>
        <div className="my-comment-head">
          <div className="my-comment-meta">
            {commentHref(entry)?<a className="my-comment-link" href={commentHref(entry)}><strong>{entry.title}</strong><ChevronRight aria-hidden="true"/></a>:<strong>{entry.title}</strong>}
            {(entry.created_at||entry.anonymous)&&<small><DateText value={entry.created_at}/>{entry.created_at&&entry.anonymous&&' · '}{entry.anonymous&&t('Anonim')}</small>}
          </div>
          <button type="button" className="my-comment-delete" disabled={disabled||busy} onClick={()=>{setDeleteError('');setDeleting(entry)}}><Trash2 aria-hidden="true"/>{t('Sil')}</button>
        </div>
        <p className="discussion-body">{entry.body}</p>
      </li>)}</ul>}
      {!entries.length&&!busy&&!error&&<p className="my-comments-empty">{t('Henüz yorumun yok.')}</p>}
      {busy&&!deleting&&<p role="status">{t('Yükleniyor…')}</p>}
      {more&&<button type="button" className="btn-cancel my-comments-more" disabled={busy} onClick={()=>run(async()=>{const data=await readDiscussion('mine',{after_id:cursor});setEntries(previous=>[...previous,...data.entries]);setMore(data.entries.length===30);setCursor(data.entries.at(-1)?.id||cursor)})}>{t('Daha fazla göster')}</button>}
    </div>}
    {deleting&&<dialog ref={dialog} className="delete-dialog" aria-labelledby="my-comment-delete-title" aria-describedby="my-comment-delete-text" onCancel={event=>{event.preventDefault();if(!busy){setDeleting(null);setDeleteError('')}}}>
      <span className="delete-dialog-symbol" aria-hidden="true"><Trash2/></span>
      <h2 id="my-comment-delete-title">{t('Bu yorumu silmek istiyor musun?')}</h2>
      <p id="my-comment-delete-text">{lang === 'en' ? <>Your comment on <strong>{deleting.title}</strong> will be deleted permanently.</> : <><strong>{deleting.title}</strong> içeriğindeki yorumun kalıcı olarak silinecek.</>}</p>
      {deleteError&&<p role="alert" className="auth-error">{deleteError}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={()=>{setDeleting(null);setDeleteError('')}}>{t('Vazgeç')}</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={()=>run(async()=>{await writeDiscussion('delete',{comment_id:deleting.id});setEntries(previous=>previous.filter(c=>c.id!==deleting.id));setDeleting(null);setDeleteError('')},setDeleteError)}>{busy?t('Siliniyor…'):t('Yorumu sil')}</button>
      </div>
    </dialog>}
  </section>
}
