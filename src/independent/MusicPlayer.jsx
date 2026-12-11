import { useEffect,useRef,useState } from 'react'
import { X } from 'lucide-react'
import { request } from './client'
import MusicSearch from './MusicSearch'
import YouTubeFrame from './YouTubeFrame'
export default function MusicPlayer({item:initialItem,onClose,onSaved,queue=[]}){
 const [index,setIndex]=useState(0)
 const item=queue.length?queue[Math.min(index,queue.length-1)]:initialItem
 const dialog=useRef(null),locked=useRef(false)
 const [song,setSong]=useState(null),[choosing,setChoosing]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{const element=dialog.current,opener=document.activeElement,overflow=document.body.style.overflow;element.showModal();document.body.style.overflow='hidden';return()=>{element.close();document.body.style.overflow=overflow;if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 useEffect(()=>{const controller=new AbortController();setSong(null);setError('');request('/api/collection/music/play?item_id='+item.id,controller.signal).then(data=>{if(!controller.signal.aborted){setSong(data.item);setChoosing(!data.item.youtube_id)}}).catch(err=>{if(!controller.signal.aborted)setError(err.message)});return()=>controller.abort()},[item.id,attempt])
 async function choose(video){
  if(locked.current)return
  locked.current=true;setBusy(true);setError('')
  try{if(song.own){const data=await request('/api/collection/music/video',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item_id:String(item.id),revision:song.revision,video_id:video.id})});setSong(previous=>({...previous,...data.item}));onSaved?.(data.item)}else setSong(previous=>({...previous,youtube_id:video.id}));setChoosing(false)
  }catch(err){setError(err.message)}finally{locked.current=false;setBusy(false)}
 }
 const validVideo=/^[A-Za-z0-9_-]{11}$/.test(song?.youtube_id||'')
 return <dialog ref={dialog} className="add-item-dialog music-player" aria-labelledby="music-title" onCancel={event=>{event.preventDefault();if(!locked.current)onClose()}}>
  <div className="add-item-dialog-heading"><h2 id="music-title">{song?.title||item.title}</h2><button type="button" aria-label="Kapat" disabled={busy} onClick={onClose}><X aria-hidden="true"/></button></div>
  {error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>Yenile</button></p>}{!song&&!error&&<p role="status">Yükleniyor…</p>}
  {song&&<><p>{song.creator}{song.album?' · '+song.album:''}</p>
   {validVideo&&!choosing&&<YouTubeFrame videoId={song.youtube_id} title={song.title} autoPlay={index>0} onEnded={()=>{if(index<queue.length-1)setIndex(value=>value+1)}}/>}
   {queue.length>0&&<div className="social-pagination"><button type="button" className="btn-cancel" disabled={!index||busy} onClick={()=>setIndex(value=>value-1)}>Önceki</button><span>{index+1} / {queue.length}</span><button type="button" className="btn-cancel" disabled={index>=queue.length-1||busy} onClick={()=>setIndex(value=>value+1)}>Sonraki</button></div>}
   <button type="button" className="btn-cancel" disabled={busy} onClick={()=>setChoosing(value=>!value)}>{choosing&&validVideo?'Oynatıcıya dön':validVideo?'Başka video seç':'Video seç'}</button>
   {choosing&&<MusicSearch videoOnly initialQuery={(song.creator||'')+' '+song.title} disabled={busy} onSelect={choose}/>}
   <small>Oynatma YouTube üzerinden yapılır. Video açılamıyorsa başka bir sürüm seçebilirsin.</small>
  </>}
 </dialog>
}
