import { useEffect,useRef,useState } from 'react'
import { request } from './client'
import MusicSearch from './MusicSearch'
export default function MusicPlayer({item,onClose,onSaved}){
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
  <div className="add-item-dialog-heading"><h2 id="music-title">{song?.title||item.title}</h2><button type="button" aria-label="Kapat" disabled={busy} onClick={onClose}>×</button></div>
  {error&&<p role="alert">{error} <button type="button" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>Yenile</button></p>}{!song&&!error&&<p role="status">Yükleniyor…</p>}
  {song&&<><p>{song.creator}{song.album?' · '+song.album:''}</p>
   {validVideo&&!choosing&&<iframe className="independent-music-video" title={song.title+' — YouTube oynatıcı'} src={'https://www.youtube-nocookie.com/embed/'+song.youtube_id+'?playsinline=1&origin='+encodeURIComponent(window.location.origin)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>}
   <button type="button" className="btn-cancel" disabled={busy} onClick={()=>setChoosing(value=>!value)}>{choosing&&validVideo?'Oynatıcıya dön':validVideo?'Başka video seç':'Video seç'}</button>
   {choosing&&<MusicSearch videoOnly initialQuery={(song.creator||'')+' '+song.title} disabled={busy} onSelect={choose}/>}
   <small>Oynatma YouTube üzerinden yapılır. Video açılamıyorsa başka bir sürüm seçebilirsin.</small>
  </>}
 </dialog>
}
