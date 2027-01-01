import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { EyeOff, Flag, Reply, ThumbsDown, ThumbsUp, Trash2, X } from 'lucide-react'
import { SendIcon } from '../components/AnimatedIcons'
import { Avatar, DateText } from '../components/ui'
import OverflowMenu from '../components/OverflowMenu'
import { mergeDiscussion, readDiscussion, writeDiscussion } from './discussionClient'
import ReportDialog from './ReportDialog'
import { lang, t } from '../i18n/index.js'

const MAX_COMMENT = 1000 // sunucudaki sınırla aynı
function authorLabel(entry) {
  if (entry.removed) return t('Silinmiş hesap')
  return entry.anonymous ? t('Anonim') : (entry.display_name || entry.username || t('Kullanıcı'))
}

// Uzun yorum 4 satırda kesilir; gerçekten taşıyorsa "Devamını göster" çıkar.
function CommentBody({text}){
  const ref=useRef(null),[long,setLong]=useState(false),[expanded,setExpanded]=useState(false)
  useLayoutEffect(()=>{const element=ref.current;if(element&&!expanded)setLong(element.scrollHeight>element.clientHeight+1)},[text,expanded])
  return <>
    <p ref={ref} className={'discussion-body'+(expanded?'':' is-clamped')}>{text}</p>
    {(long||expanded)&&<button type="button" className="discussion-more-text" aria-expanded={expanded} onClick={()=>setExpanded(value=>!value)}>{expanded?t('Daha az göster'):t('Devamını göster')}</button>}
  </>
}

// Spoiler işaretli yorum kapalı gelir; metin ancak "Göster" deyince sayfaya eklenir. Kişi kendi yorumunu açık görür.
function SpoilerBody({text,own}){
  const [shown,setShown]=useState(own)
  return <>
    <p className="discussion-spoiler"><EyeOff aria-hidden="true"/><span>{t('Spoiler içeren yorum')}</span>{!own&&<button type="button" className="discussion-more-text" aria-expanded={shown} onClick={()=>setShown(value=>!value)}>{shown?t('Gizle'):t('Göster')}</button>}</p>
    {shown&&<CommentBody text={text}/>}
  </>
}

export default function CommentsPanel({itemId,item=null,count=null,dialog:asDialog=false,onChanged,onClose,focus=null}) {
  const [entries,setEntries]=useState([]),[cursor,setCursor]=useState(null),[more,setMore]=useState(false)
  const [body,setBody]=useState(''),[anonymous,setAnonymous]=useState(false),[spoiler,setSpoiler]=useState(false),[reply,setReply]=useState(null)
  const [error,setError]=useState(''),[deleteError,setDeleteError]=useState(''),[busy,setBusy]=useState(true),[deleting,setDeleting]=useState(null),[reporting,setReporting]=useState(null),[attempt,setAttempt]=useState(0)
  const locked=useRef(false),alive=useRef(true),input=useRef(null),dialog=useRef(null),cancelButton=useRef(null),shell=useRef(null)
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
  const [sent,setSent]=useState(false)
  const submit=event=>{event.preventDefault();if(!body.trim())return;run(async()=>{
    const data=await writeDiscussion('add',{item_id:String(itemId),body,anonymous,spoiler,parent_id:reply?.id||null})
    if(!alive.current)return
    setEntries(previous=>mergeDiscussion(previous,[data.entry]));setBody('');setSpoiler(false);setReply(null);setSent(true);onChanged()
  })}
  // Gönderilince kâğıt uçak uçar, kısa süre sonra yerine döner.
  useEffect(()=>{if(!sent)return;const timer=setTimeout(()=>setSent(false),700);return()=>clearTimeout(timer)},[sent])
  const vote=(entry,value)=>run(async()=>{
    const data=await writeDiscussion('comment_vote',{comment_id:entry.id,reaction:entry.my_reaction===value?null:value})
    if(alive.current)setEntries(previous=>mergeDiscussion(previous,[data.entry]))
  })
  // Pencere: açılınca modal olur, Esc ya da dışına tıklama kapatır.
  useEffect(()=>{
    if(!asDialog)return
    const element=shell.current
    element.showModal();input.current?.focus({preventScroll:true})
    return()=>element.close()
  },[asDialog])
  // Geri tuşu önce pencereyi kapatır: pencere açılırken geçmişe aynı adresle bir adım eklenir, başka yolla kapanınca o adım geri alınır.
  const closer=useRef(onClose)
  useEffect(()=>{closer.current=onClose})
  useEffect(()=>{
    if(!asDialog)return
    let left=false
    const back=()=>{left=true;closer.current()}
    history.pushState({...history.state,overlay:'comments'},'')
    window.addEventListener('popstate',back)
    return()=>{window.removeEventListener('popstate',back);if(!left&&history.state?.overlay==='comments')history.back()}
  },[asDialog])
  // Yazma alanı tek satır başlar, yazdıkça büyür.
  useLayoutEffect(()=>{const element=input.current;if(!element)return;element.style.height='auto';element.style.height=element.scrollHeight+'px'},[body])
  const titleId='comment-delete-title-'+itemId,textId='comment-delete-text-'+itemId,headingId='comments-title-'+itemId,inputId='comment-input-'+itemId
  const list=<>
    {useFocus&&<button type="button" className="btn-cancel discussion-aux-btn" disabled={busy} onClick={()=>setUseFocus(false)}>{t('Tüm yorumları göster')}</button>}
    {error&&<p role="alert" className="auth-error">{error} <button type="button" className="btn-cancel discussion-aux-btn" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>{t('Yenile')}</button></p>}
    {!entries.length&&!busy&&!error&&<p className="discussion-empty">{t('Henüz yorum yok. İlk yorumu sen yaz.')}</p>}
    {entries.length>0&&<div className="discussion-list">{entries.map(entry=>{
      const author=authorLabel(entry)
      return <div key={entry.id} className={'discussion-entry'+(entry.parent_id?' discussion-reply':'')+(entry.id===focus?.comment_id?' discussion-focused':'')}>
        <Avatar className={'discussion-avatar'+(entry.anonymous||entry.removed?' is-anonymous':'')} name={author} src={!entry.anonymous&&entry.profile_id?'/api/collection/social/photo?user_id='+encodeURIComponent(entry.profile_id):null}/>
        <div className="discussion-main">
          <div className="discussion-meta">
            <strong>{author}</strong>{!entry.anonymous&&entry.username&&<small>@{entry.username}</small>}
            {entry.created_at&&<small className="discussion-date"><DateText value={entry.created_at}/></small>}
          </div>
          {entry.spoiler?<SpoilerBody text={entry.body} own={entry.own}/>:<CommentBody text={entry.body}/>}
          <div className="discussion-actions">
            <button type="button" disabled={busy||entry.own} aria-pressed={entry.my_reaction===1} aria-label={t('Yorumu beğen, ')+entry.likes} onClick={()=>vote(entry,1)}><ThumbsUp aria-hidden="true"/>{entry.likes}</button>
            <button type="button" disabled={busy||entry.own} aria-pressed={entry.my_reaction===-1} aria-label={t('Yorumu beğenme, ')+entry.dislikes} onClick={()=>vote(entry,-1)}><ThumbsDown aria-hidden="true"/>{entry.dislikes}</button>
            {!entry.parent_id&&<button type="button" disabled={busy} onClick={()=>{setReply(entry);input.current?.focus({preventScroll:true})}}><Reply aria-hidden="true"/>{t('Yanıtla')}</button>}
          </div>
        </div>
        {(!entry.own||entry.can_delete)&&<OverflowMenu label={t('{name} yorumu için seçenekler',{name:author})} disabled={busy}>{run=><>
          {!entry.own&&<button type="button" onClick={run(()=>setReporting(entry))}><Flag aria-hidden="true"/>{t('Şikâyet et')}</button>}
          {entry.can_delete&&<button type="button" className="delete" onClick={run(()=>{setDeleteError('');setDeleting(entry)})}><Trash2 aria-hidden="true"/>{t('Sil')}</button>}
        </>}</OverflowMenu>}
      </div>
    })}</div>}
    {more&&<button type="button" className="btn-cancel discussion-more" disabled={busy} onClick={()=>run(async()=>{
      const data=await readDiscussion('list',{item_id:String(itemId),...cursor})
      if(!alive.current)return
      setEntries(previous=>mergeDiscussion(previous,data.entries));setCursor({after_thread:data.after_thread,after_id:data.after_id});setMore(data.has_more)
    })}>{t('Daha fazla yorum')}</button>}
    {busy&&!deleting&&<p role="status" className="discussion-status">{t('Yükleniyor…')}</p>}
  </>
  const form=<form className="discussion-form" onSubmit={submit}>
    {reply&&<div className="discussion-reply-box">
      <Reply aria-hidden="true" className="discussion-reply-icon"/>
      <div className="discussion-reply-text">
        <strong>{lang === 'en' ? <>Replying to {authorLabel(reply)}</> : <>{authorLabel(reply)} yorumuna yanıt</>}</strong>
        <span>{reply.spoiler&&!reply.own?t('Spoiler içeren yorum'):reply.body}</span>
      </div>
      <button type="button" className="icon-button discussion-reply-cancel" disabled={busy} aria-label={t('Yanıtlamaktan vazgeç')} onClick={()=>setReply(null)}><X aria-hidden="true"/></button>
    </div>}
    <label htmlFor={inputId} className="sr-only">{reply?t('Yanıtın'):t('Yorumun')}</label>
    <div className="discussion-compose">
      <textarea id={inputId} ref={input} rows={1} required maxLength={MAX_COMMENT} value={body} onChange={event=>setBody(event.target.value)} placeholder={reply?t('Yanıtını yaz…'):t('Yorum yaz…')} disabled={busy}/>
      <button type="submit" className="discussion-send" disabled={busy||!body.trim()} aria-label={reply?t('Yanıt gönder'):t('Gönder')}><SendIcon sent={sent}/></button>
    </div>
    {body.length>=MAX_COMMENT*0.8&&<small className="discussion-count">{body.length}/{MAX_COMMENT}</small>}
    <div className="discussion-options">
      <label className="discussion-anonymous"><input type="checkbox" checked={spoiler} onChange={event=>setSpoiler(event.target.checked)} disabled={busy}/><span>{t('Spoiler içeriyor')}</span></label>
      <label className="discussion-anonymous"><input type="checkbox" checked={anonymous} onChange={event=>setAnonymous(event.target.checked)} disabled={busy}/><span>{t('Anonim paylaş')}</span></label>
    </div>
  </form>
  const confirm=<>
    {reporting&&<ReportDialog comment={reporting} onClose={()=>setReporting(null)}/>}
    {deleting&&<dialog ref={dialog} className="delete-dialog" aria-labelledby={titleId} aria-describedby={textId}
      onKeyDown={event=>{if(event.key==='Escape')event.stopPropagation()}}
      onClick={event=>{if(event.target===event.currentTarget&&!busy){setDeleting(null);setDeleteError('')}}}
      onCancel={event=>{event.preventDefault();if(!busy){setDeleting(null);setDeleteError('')}}}>
      <span className="delete-dialog-symbol" aria-hidden="true"><Trash2/></span>
      <h2 id={titleId}>{t('Bu yorumu silmek istiyor musun?')}</h2>
      <p id={textId}>{t('Yorum kalıcı olarak silinecek. Bu işlem geri alınamaz.')}</p>
      {deleteError&&<p role="alert" className="auth-error">{deleteError}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={()=>{setDeleting(null);setDeleteError('')}}>{t('Vazgeç')}</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={()=>run(async()=>{
          await writeDiscussion('delete',{comment_id:deleting.id});if(!alive.current)return
          setEntries(previous=>previous.filter(value=>value.id!==deleting.id));if(reply?.id===deleting.id)setReply(null);setDeleting(null);setDeleteError('');onChanged()
        },setDeleteError)}>{busy?t('Siliniyor…'):t('Yorumu sil')}</button>
      </div>
    </dialog>}
  </>
  const meta=item?[item.title,item.creator].filter(Boolean).join(' · '):''
  if(asDialog)return <dialog ref={shell} className="comments-dialog" aria-labelledby={headingId}
    onCancel={event=>{event.preventDefault();if(!deleting&&!reporting)onClose()}}
    onClick={event=>{if(event.target===event.currentTarget&&!deleting&&!reporting)onClose()}}>
    <section className="independent-comments is-dialog">
      <div className="discussion-heading">
        <div className="discussion-heading-text"><h2 id={headingId}>{t('Yorumlar')}{count!=null&&<span> {count}</span>}</h2>{meta&&<p title={meta}>{meta}</p>}</div>
        <button type="button" className="icon-button" onClick={onClose} aria-label={t('Yorumlar penceresini kapat')}><X aria-hidden="true"/></button>
      </div>
      <div className="discussion-scroll">{list}</div>
      {form}
    </section>
    {confirm}
  </dialog>
  return <section className="independent-comments" aria-label={t('Yorumlar')}>
    <div className="discussion-heading"><h4>{t('Yorumlar')}</h4><button type="button" className="icon-button" disabled={busy} onClick={onClose} aria-label={t('Yorumları kapat')}><X aria-hidden="true"/></button></div>
    {list}
    {form}
    {confirm}
  </section>
}
