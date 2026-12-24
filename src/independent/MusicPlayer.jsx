import { useEffect,useRef,useState } from 'react'
import { SkipBack, SkipForward, X } from 'lucide-react'
import { request } from './client'
import MusicSearch from './MusicSearch'
import YouTubeFrame from './YouTubeFrame'
import { t } from '../i18n/index.js'
// Alta yerleşen koyu oynatıcı çubuğu. Video YouTube kuralı gereği görünür kalır (en az 200 px).
// inline: başka bir pencerenin içinde (ör. favori ayrıntısı) çubuk yerine kutu olarak gösterilir.
export default function MusicPlayer({item:initialItem,onClose,onSaved,queue=[],inline=false}){
 const [index,setIndex]=useState(0)
 const item=queue.length?queue[Math.min(index,queue.length-1)]:initialItem
 const dialog=useRef(null),locked=useRef(false),close=useRef(onClose);close.current=onClose
 const [song,setSong]=useState(null),[choosing,setChoosing]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[attempt,setAttempt]=useState(0)
 useEffect(()=>{
  if(inline)return
  const element=dialog.current,opener=document.activeElement
  element.show()
  const escape=event=>{if(event.key==='Escape'&&!locked.current&&!document.querySelector('dialog[open]:modal'))close.current()}
  document.addEventListener('keydown',escape)
  return()=>{document.removeEventListener('keydown',escape);element.close();if(opener?.isConnected)opener.focus({preventScroll:true})}
 },[inline])
 useEffect(()=>{const controller=new AbortController();setSong(null);setError('');request('/api/collection/music/play?item_id='+item.id,controller.signal).then(data=>{if(!controller.signal.aborted){setSong(data.item);setChoosing(!data.item.youtube_id)}}).catch(err=>{if(!controller.signal.aborted)setError(err.message)});return()=>controller.abort()},[item.id,attempt])
 async function choose(video){
  if(locked.current)return
  locked.current=true;setBusy(true);setError('')
  try{if(song.own){const data=await request('/api/collection/music/video',undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item_id:String(item.id),revision:song.revision,video_id:video.id})});setSong(previous=>({...previous,...data.item}));onSaved?.(data.item)}else setSong(previous=>({...previous,youtube_id:video.id}));setChoosing(false)
  }catch(err){setError(err.message)}finally{locked.current=false;setBusy(false)}
 }
 const validVideo=/^[A-Za-z0-9_-]{11}$/.test(song?.youtube_id||'')
 const body=<>
  <div className="music-player-bar">
   <div className="music-player-video">{song&&validVideo&&!choosing&&<YouTubeFrame videoId={song.youtube_id} title={song.title} autoPlay={index>0} onEnded={()=>{if(index<queue.length-1)setIndex(value=>value+1)}}/>}</div>
   <div className="music-player-info">
    <strong id="music-title">{song?.title||item.title}</strong>
    <span>{song?[song.creator,song.album].filter(Boolean).join(' · '):!error&&t('Yükleniyor…')}</span>
    {song&&<button type="button" className="music-player-link" disabled={busy} onClick={()=>setChoosing(value=>!value)}>{choosing&&validVideo?t('Oynatıcıya dön'):validVideo?t('Başka video seç'):t('Video seç')}</button>}
   </div>
   {queue.length>0&&<div className="music-player-nav">
    <button type="button" aria-label={t('Önceki şarkı')} disabled={!index||busy} onClick={()=>setIndex(value=>value-1)}><SkipBack aria-hidden="true"/></button>
    <span>{index+1} / {queue.length}</span>
    <button type="button" aria-label={t('Sonraki şarkı')} disabled={index>=queue.length-1||busy} onClick={()=>setIndex(value=>value+1)}><SkipForward aria-hidden="true"/></button>
   </div>}
   <button type="button" className="music-player-close" aria-label={t('Oynatıcıyı kapat')} disabled={busy} onClick={onClose}><X aria-hidden="true"/></button>
  </div>
  {error&&<p role="alert" className="music-player-message">{error} <button type="button" disabled={busy} onClick={()=>setAttempt(value=>value+1)}>{t('Yenile')}</button></p>}
  {song&&choosing&&<div className="music-player-chooser"><MusicSearch videoOnly initialQuery={(song.creator||'')+' '+song.title} disabled={busy} onSelect={choose}/><small>{t('Oynatma YouTube üzerinden yapılır. Video açılamıyorsa başka bir sürüm seçebilirsin.')}</small></div>}
 </>
 return inline?<section className="music-player is-inline" aria-labelledby="music-title">{body}</section>:<dialog ref={dialog} className="music-player" aria-labelledby="music-title">{body}</dialog>
}
