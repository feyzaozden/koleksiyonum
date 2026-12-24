import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { readDiscussion, writeDiscussion } from './discussionClient'
import CommentsPanel from './CommentsPanel'
import { MessageCircle, ThumbsDown, ThumbsUp } from 'lucide-react'
import { t, tn } from '../i18n/index.js'

// Yorumlar ortada açılan pencerede gösterilir; kart uzamaz. inline verilirse (zaten bir panel ya da pencere içindeyken) yerinde açılır.
export default function ItemEngagement({itemId,item=null,summary,error,onRetry,focus=null,wordy=false,inline=false}) {
  const [value,setValue]=useState(summary),[open,setOpen]=useState(Boolean(focus)),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
  const locked=useRef(false),alive=useRef(true),toggle=useRef(null)
  useEffect(()=>{alive.current=true;return()=>{alive.current=false}},[])
  useEffect(()=>{setValue(summary)},[summary])
  async function refresh(){
    try{const data=await readDiscussion('summary',{item_ids:String(itemId)});if(alive.current)setValue(data.entries[0])}
    catch(err){if(alive.current)setMessage(err.message)}
  }
  async function vote(reaction){
    if(locked.current)return
    locked.current=true;setBusy(true);setMessage('')
    try{const data=await writeDiscussion('item_vote',{item_id:String(itemId),reaction:value.my_reaction===reaction?null:reaction});if(alive.current)setValue(data.entries[0])}
    catch(err){if(alive.current)setMessage(err.message)}
    finally{locked.current=false;if(alive.current)setBusy(false)}
  }
  const close=()=>{setOpen(false);if(!inline)requestAnimationFrame(()=>toggle.current?.focus({preventScroll:true}))}
  const panel=open&&value?.can_comment?<CommentsPanel itemId={itemId} item={item} count={value.comments} dialog={!inline} focus={focus} onChanged={refresh} onClose={close}/>:null
  return <div className="item-engagement">
    {error?<p role="alert" className="discussion-error">{error} <button type="button" className="btn-cancel engagement-retry" onClick={onRetry}>{t('Tekrar dene')}</button></p>:!value?<small>{t('İfadeler yükleniyor…')}</small>:<div className="discussion-actions">
      <button type="button" disabled={busy||!value.can_react} aria-label={t('İçeriği beğen')} aria-pressed={value.my_reaction===1} onClick={()=>vote(1)}><ThumbsUp aria-hidden="true"/>{value.likes}</button>
      <button type="button" disabled={busy||!value.can_react} aria-label={t('İçeriği beğenme')} aria-pressed={value.my_reaction===-1} onClick={()=>vote(-1)}><ThumbsDown aria-hidden="true"/>{value.dislikes}</button>
      {value.can_comment&&<button ref={toggle} type="button" aria-expanded={open} aria-haspopup={inline?undefined:'dialog'} data-comments-toggle="" aria-label={t('Yorumlar ({n})', { n: value.comments })} onClick={()=>open?close():setOpen(true)}><MessageCircle aria-hidden="true"/>{value.comments}{wordy&&tn(value.comments,' yorum')}</button>}
    </div>}
    {message&&<p role="alert" className="discussion-error">{message}</p>}
    {panel&&(inline?panel:createPortal(panel,document.body))}
  </div>
}
