import { useEffect,useRef,useState } from 'react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import { MusicCover } from './MusicSearch'
import MusicPlayer from './MusicPlayer'
import ItemEngagement from './ItemEngagement'
import useEngagement from './useEngagement'
import ItemNote from '../components/ItemNote'
import StarsDisplay from '../components/StarsDisplay'

function FavoriteCover({item}){
 const [failed,setFailed]=useState(false)
 if(item.category==='muzik')return <MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id}/>
 return <span className="independent-favorite-image">{!failed&&/^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(item.poster_path||'')?<img src={'https://image.tmdb.org/t/p/w185'+item.poster_path} alt="" loading="lazy" onError={()=>setFailed(true)}/>:<span aria-hidden="true">{item.emoji||TABS[item.category]?.emoji}</span>}</span>
}
function FavoriteDialog({title,onClose,busy,children}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current,opener=document.activeElement,overflow=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=overflow;if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 return <dialog ref={ref} className="add-item-dialog" aria-label={title} onCancel={event=>{event.preventDefault();if(!busy)onClose()}}><div className="add-item-dialog-heading"><h2>{title}</h2><button type="button" aria-label="Kapat" disabled={busy} onClick={onClose}>×</button></div>{children}</dialog>
}
export default function Favorites({userId,items,onFavorite,onItemSaved,busy=false,error=''}){
 const own=Boolean(items)
 const [remote,setRemote]=useState([]),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState(''),[attempt,setAttempt]=useState(0)
 const [picker,setPicker]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(null),[playing,setPlaying]=useState(false)
 useEffect(()=>{
  if(own)return
  const controller=new AbortController();setLoading(true);setRemote([]);setLoadError('');setActive(null)
  request('/api/collection/favorites/list?'+new URLSearchParams({user_id:userId}),controller.signal).then(data=>{if(!controller.signal.aborted)setRemote(data.items)}).catch(err=>{if(!controller.signal.aborted)setLoadError(err.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
  return()=>controller.abort()
 },[own,userId,attempt])
 const favorites=own?items.filter(item=>item.featured_at).sort((a,b)=>a.featured_at.localeCompare(b.featured_at)||String(a.id).localeCompare(String(b.id),undefined,{numeric:true})).slice(0,4):remote
 const selected=(own?items:remote).find(item=>String(item.id)===String(active))
 const engagement=useEngagement(selected?[selected]:[])
 const choices=(items||[]).filter(item=>!item.featured_at&&[item.title,item.creator].join(' ').toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr')))
 async function choose(item){if(await onFavorite(item,true)){setPicker(false);setQuery('')}}
 return <section className="independent-favorites" aria-label="Favoriler">
  <h2>Favoriler</h2>
  {loading&&<p role="status">Favoriler yükleniyor…</p>}{loadError&&<p role="alert">{loadError} <button type="button" onClick={()=>setAttempt(value=>value+1)}>Tekrar dene</button></p>}
  {error&&<p role="alert">{error}</p>}
  {!loading&&!loadError&&<div className="independent-favorite-grid">{Array.from({length:4},(_,index)=>{
   const item=favorites[index]
   return item?<article className="independent-favorite-card" key={item.id}><button type="button" className="independent-favorite-open" onClick={()=>setActive(item.id)}><FavoriteCover item={item}/><strong>{item.title}</strong>{item.creator&&<small>{item.creator}</small>}</button>{own&&<button type="button" className="independent-favorite-remove" aria-label={item.title+' favorilerden çıkar'} disabled={busy} onClick={()=>onFavorite(item,false)}>Favorilerden çıkar</button>}</article>:own?<button type="button" className="independent-favorite-card independent-favorite-empty" key={'empty'+index} disabled={busy} onClick={()=>setPicker(true)}><span aria-hidden="true">＋</span>Favori ekle</button>:<div className="independent-favorite-card independent-favorite-empty" key={'empty'+index} aria-label="Boş favori alanı"><span aria-hidden="true">♡</span></div>
  })}</div>}
  {picker&&<FavoriteDialog title="Favori seç" onClose={()=>setPicker(false)} busy={busy}>{error&&<p role="alert">{error}</p>}<input type="search" aria-label="İçerik ara" placeholder="İçerik veya sanatçı/yazar ara" value={query} onChange={event=>setQuery(event.target.value)}/><div className="independent-favorite-picker">{choices.map(item=><button type="button" key={item.id} disabled={busy} onClick={()=>choose(item)}><strong>{item.title}</strong><small>{item.creator}</small></button>)}</div>{!choices.length&&<p>Seçilebilecek içerik bulunamadı.</p>}</FavoriteDialog>}
  {selected&&<FavoriteDialog title={selected.title} onClose={()=>{setActive(null);setPlaying(false)}} busy={false}><p>{[selected.creator,selected.year].filter(Boolean).join(' · ')}</p>{selected.rating!=null&&<StarsDisplay rating={selected.rating}/>} {selected.note&&<ItemNote note={selected.note}/>} {selected.category==='muzik'&&<button type="button" className="btn-cancel" onClick={()=>setPlaying(true)}>▶ Dinle</button>}<ItemEngagement itemId={selected.id} summary={engagement.values[selected.id]} error={engagement.error} onRetry={engagement.reload}/>{playing&&<MusicPlayer item={selected} onClose={()=>setPlaying(false)} onSaved={onItemSaved}/>}</FavoriteDialog>}
 </section>
}
