import { useEffect, useRef, useState } from 'react'
import { TABS } from '../constants/tabs'
import { ChevronDown, ChevronRight, Trash2 } from 'lucide-react'
import { DateText } from '../components/ui'
import OverflowMenu from '../components/OverflowMenu'
import { writeDiscussion } from './discussionClient'
import EngagementBrowser from './EngagementBrowser'
import useEngagementList from './useEngagementList'
import { lang, t } from '../i18n/index.js'

// Yorumun bulunduğu içerik: kendi içeriğinse Koleksiyonum'da, arkadaşınınsa onun profilinde açılır; yorumlar da açılır.
const commentHref=entry=>entry.own?'#koleksiyonum/'+entry.item_id+'/yorumlar':entry.owner_id?'#kesfet/'+entry.owner_id+'/'+entry.item_id+'/yorumlar':null
export default function MyComments({open,onToggle,disabled,onBusyChange}){
  const list=useEngagementList('mine',open)
  const [deleteError,setDeleteError]=useState(''),[busy,setBusy]=useState(false),[deleting,setDeleting]=useState(null)
  const locked=useRef(false),dialog=useRef(null),cancelButton=useRef(null)
  useEffect(()=>{
    if(!deleting)return
    const element=dialog.current,opener=document.activeElement
    element.showModal()
    cancelButton.current?.focus()
    return()=>{element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
  },[deleting])
  async function run(action,onFail){if(disabled||busy||locked.current)return;locked.current=true;setBusy(true);onBusyChange(true);onFail('');try{await action()}catch(err){onFail(err.message)}finally{locked.current=false;setBusy(false);onBusyChange(false)}}
  return <section className="profile-password" aria-label={t('Yorumlarım')}>
    <button type="button" className="password-toggle" aria-expanded={open} aria-controls="profile-my-comments" disabled={disabled||busy} onClick={onToggle}><span>{t('Yorumlarım')}</span><ChevronDown aria-hidden="true" className="password-toggle-icon"/></button>
    {open&&<div id="profile-my-comments" className="my-comments">
      <EngagementBrowser list={list} places searchLabel={t('Yorumlarında ara')} empty={t('Henüz yorumun yok.')} noMatch={t('Aramana uyan yorum yok.')}>
        <ul className="my-comments-list">{list.entries.map(entry=><li className={'my-comment-card'+(commentHref(entry)?' is-link':'')} key={entry.id}>
          <div className="my-comment-head">
            <div className="my-comment-meta">
              {commentHref(entry)?<a className="my-comment-link" href={commentHref(entry)}><strong>{entry.title}</strong><ChevronRight aria-hidden="true"/></a>:<strong>{entry.title}</strong>}
              <small>{[TABS[entry.category]?.label,entry.owner_name].filter(Boolean).join(' · ')}{' · '}<DateText value={entry.created_at}/>{entry.anonymous&&' · '+t('Anonim')}{entry.spoiler&&' · '+t('Spoiler')}</small>
            </div>
            <OverflowMenu label={t('{title} yorumun için seçenekler',{title:entry.title})} disabled={disabled||busy}>{run=><button type="button" className="delete" onClick={run(()=>{setDeleteError('');setDeleting(entry)})}><Trash2 aria-hidden="true"/>{t('Sil')}</button>}</OverflowMenu>
          </div>
          <p className="discussion-body">{entry.body}</p>
        </li>)}</ul>
      </EngagementBrowser>
    </div>}
    {deleting&&<dialog ref={dialog} className="delete-dialog" aria-labelledby="my-comment-delete-title" aria-describedby="my-comment-delete-text" onCancel={event=>{event.preventDefault();if(!busy){setDeleting(null);setDeleteError('')}}}>
      <span className="delete-dialog-symbol" aria-hidden="true"><Trash2/></span>
      <h2 id="my-comment-delete-title">{t('Bu yorumu silmek istiyor musun?')}</h2>
      <p id="my-comment-delete-text">{lang === 'en' ? <>Your comment on <strong>{deleting.title}</strong> will be deleted permanently.</> : <><strong>{deleting.title}</strong> içeriğindeki yorumun kalıcı olarak silinecek.</>}</p>
      {deleteError&&<p role="alert" className="auth-error">{deleteError}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={()=>{setDeleting(null);setDeleteError('')}}>{t('Vazgeç')}</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={()=>run(async()=>{await writeDiscussion('delete',{comment_id:deleting.id});list.remove(deleting.id);setDeleting(null);setDeleteError('')},setDeleteError)}>{busy?t('Siliniyor…'):t('Yorumu sil')}</button>
      </div>
    </dialog>}
  </section>
}
