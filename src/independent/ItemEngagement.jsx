import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { readDiscussion, writeDiscussion } from './discussionClient'
import CommentsPanel from './CommentsPanel'
import { MessageCircle, ThumbsDown, ThumbsUp } from 'lucide-react'

// panelSlot verilirse yorum paneli o alana çizilir (kartta kapağın altına kadar uzanan tam genişlik satır).
export default function ItemEngagement({itemId,summary,error,onRetry,focus=null,wordy=false,panelSlot=null}) {
  const [value,setValue]=useState(summary),[open,setOpen]=useState(Boolean(focus)),[busy,setBusy]=useState(false),[message,setMessage]=useState('')
  const locked=useRef(false),alive=useRef(true)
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
  return <div className="item-engagement">
    {error?<p role="alert" className="discussion-error">{error} <button type="button" className="btn-cancel engagement-retry" onClick={onRetry}>Tekrar dene</button></p>:!value?<small>İfadeler yükleniyor…</small>:<div className="discussion-actions">
      <button type="button" disabled={busy||!value.can_react} aria-label="İçeriği beğen" aria-pressed={value.my_reaction===1} onClick={()=>vote(1)}><ThumbsUp aria-hidden="true"/>{value.likes}</button>
      <button type="button" disabled={busy||!value.can_react} aria-label="İçeriği beğenme" aria-pressed={value.my_reaction===-1} onClick={()=>vote(-1)}><ThumbsDown aria-hidden="true"/>{value.dislikes}</button>
      {value.can_comment&&<button type="button" aria-expanded={open} aria-label={'Yorumlar ('+value.comments+')'} onClick={()=>setOpen(previous=>!previous)}><MessageCircle aria-hidden="true"/>{value.comments}{wordy&&' yorum'}</button>}
    </div>}
    {message&&<p role="alert" className="discussion-error">{message}</p>}
    {open&&value?.can_comment&&(panel=>panelSlot?createPortal(panel,panelSlot):panel)(<CommentsPanel itemId={itemId} focus={focus} onChanged={refresh} onClose={()=>setOpen(false)}/>)}
  </div>
}
