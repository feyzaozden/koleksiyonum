import { useEffect,useRef,useState } from 'react'
import { Heart, Play, Plus, X } from 'lucide-react'
import { TABS } from '../constants/tabs'
import { ItemCover, SearchField, StatusBadge } from '../components/ui'
import { posterUrl } from '../utils/poster'
import { request } from './client'
import { MusicCover } from './MusicSearch'
import MusicPlayer from './MusicPlayer'
import ItemEngagement from './ItemEngagement'
import useEngagement from './useEngagement'
import ItemNote from '../components/ItemNote'
import StarsDisplay from '../components/StarsDisplay'
import { lang, t } from '../i18n/index.js'

function FavoriteCover({item,className='independent-favorite-image',large=false}){
 if(item.category==='muzik')return <MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id}/>
 return <ItemCover item={item} className={className} large={large}/>
}
// Kutunun zemini: afişin bulanık hâli. Afiş yoksa ya da yüklenmezse çizilmez, kutu düz kalır.
function FavoriteBackdrop({item}){
 const [failed,setFailed]=useState(false),src=item.category==='muzik'?null:posterUrl(item)
 return src&&!failed?<img className="independent-favorite-backdrop" src={src} alt="" aria-hidden="true" loading="lazy" onError={()=>setFailed(true)}/>:null
}
const PLURAL={kitap:t('Kitaplar'),film:t('Filmler'),dizi:t('Diziler'),muzik:t('Müzik')}
function FavoriteDialog({title,onClose,busy,children,className=''}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current,opener=document.activeElement,overflow=document.body.style.overflow;el.showModal();document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=overflow;if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 return <dialog ref={ref} className={'add-item-dialog'+(className?' '+className:'')} aria-label={title} onClick={event=>{if(event.target===event.currentTarget&&!busy)onClose()}} onCancel={event=>{event.preventDefault();if(!busy)onClose()}}><div className="add-item-dialog-heading"><h2>{title}</h2><button type="button" className="icon-button" aria-label={t('Kapat')} disabled={busy} onClick={onClose}><X aria-hidden="true"/></button></div>{children}</dialog>
}
// Kendi favorine basınca koleksiyondaki kartı açılır (onOpen); başkasınınkine basınca ayrıntı penceresi.
// compact: başka birinin profilinde; favori yoksa bölüm hiç görünmez, boş kutular çizilmez.
export default function Favorites({userId,items,onFavorite,onOpen,busy=false,compact=false}){
 const own=Boolean(items)
 const [remote,setRemote]=useState([]),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState(''),[attempt,setAttempt]=useState(0)
 const [picker,setPicker]=useState(false),[query,setQuery]=useState(''),[pickType,setPickType]=useState(null),[active,setActive]=useState(null),[playing,setPlaying]=useState(false),[error,setError]=useState('')
 useEffect(()=>{
  if(own)return
  const controller=new AbortController();setLoading(true);setRemote([]);setLoadError('');setActive(null)
  request('/api/collection/favorites/list?'+new URLSearchParams({user_id:userId}),controller.signal).then(data=>{if(!controller.signal.aborted)setRemote(data.items)}).catch(err=>{if(!controller.signal.aborted)setLoadError(err.message)}).finally(()=>{if(!controller.signal.aborted)setLoading(false)})
  return()=>controller.abort()
 },[own,userId,attempt])
 const favorites=own?items.filter(item=>item.featured_at).sort((a,b)=>a.featured_at.localeCompare(b.featured_at)||String(a.id).localeCompare(String(b.id),undefined,{numeric:true})).slice(0,4):remote
 const selected=own?null:remote.find(item=>String(item.id)===String(active))
 const engagement=useEngagement(selected?[selected]:[])
 // Seçici: türe göre sekmeler, o türün içinde arama, afişli kart ızgarası.
 const available=(items||[]).filter(item=>!item.featured_at)
 const counts=Object.fromEntries(Object.keys(TABS).map(key=>[key,available.filter(item=>item.category===key).length]))
 const pickCategory=pickType&&counts[pickType]?pickType:Object.keys(TABS).find(key=>counts[key])||'kitap'
 const pickLabel=lang==='en'?PLURAL[pickCategory].toLowerCase():PLURAL[pickCategory]
 const needle=query.trim().toLocaleLowerCase('tr')
 const choices=available.filter(item=>item.category===pickCategory&&[item.title,item.creator].join(' ').toLocaleLowerCase('tr').includes(needle))
 function closePicker(){setError('');setPicker(false);setQuery('');setPickType(null)}
 async function choose(item){setError('');const result=await onFavorite(item,true,true);if(result.ok)closePicker();else setError(result.message)}
 if(compact&&!own&&!loading&&!loadError&&!favorites.length)return null
 const selectedMeta=selected?[TABS[selected.category]?.label,selected.creator,selected.year].filter(Boolean).join(' · '):''
 return <section className={'independent-favorites'+(compact?' is-compact':'')} aria-label={own?t('Favorilerim'):t('Favorileri')}>
  <h2>{own?t('Favorilerim'):compact?t('Favorileri'):t('Favoriler')}</h2>
  {loading&&<p role="status">{t('Favoriler yükleniyor…')}</p>}
  {loadError&&<p role="alert" className="auth-error">{loadError} <button type="button" className="btn-cancel" onClick={()=>setAttempt(value=>value+1)}>{t('Tekrar dene')}</button></p>}
  {!loading&&!loadError&&<div className="independent-favorite-grid">{Array.from({length:compact&&!own?favorites.length:4},(_,index)=>{
   const item=favorites[index]
   return item?<article className="independent-favorite-card" key={item.id}><FavoriteBackdrop item={item}/><button type="button" className="independent-favorite-open" onClick={()=>own?onOpen(item):setActive(item.id)}><FavoriteCover item={item} large/><span className="independent-favorite-text"><strong>{item.title}</strong>{item.creator&&<small>{item.creator}</small>}</span></button>{own&&<button type="button" className="independent-favorite-remove" aria-label={t('{title} favorilerden çıkar', { title: item.title })} disabled={busy} onClick={()=>onFavorite(item,false)}><X aria-hidden="true"/></button>}</article>:own?<button type="button" className="independent-favorite-card independent-favorite-empty" key={'empty'+index} disabled={busy} onClick={()=>{setQuery('');setPicker(true)}}><Plus aria-hidden="true"/>{t('Favori ekle')}</button>:<div className="independent-favorite-card independent-favorite-empty" key={'empty'+index} aria-label={t('Boş favori alanı')}><Heart aria-hidden="true"/></div>
  })}</div>}
  {picker&&<FavoriteDialog title={t('Favori seç')} className="favorite-picker-modal" onClose={closePicker} busy={busy}>
   <div className="favorite-picker-dialog">
    {error&&<p role="alert" className="auth-error">{error}</p>}
    {available.length>0&&<div className="type-tabs favorite-picker-tabs" role="group" aria-label={t('İçerik türü')}>{Object.keys(TABS).map(key=><button type="button" key={key} className="type-tab" aria-pressed={pickCategory===key} disabled={!counts[key]} onClick={()=>setPickType(key)}><span>{PLURAL[key]}</span><span className="type-tab-count">{counts[key]}</span></button>)}</div>}
    {available.length>0&&<SearchField value={query} onChange={setQuery} label={t('{type} içinde ara', { type: pickLabel })} placeholder={t('{type} içinde ara…', { type: pickLabel })} inputProps={{maxLength:100}}/>}
    {choices.length>0?<ul className={'favorite-picker-grid'+(pickCategory==='muzik'?' is-square':'')}>{choices.map(item=><li key={item.id}><button type="button" className="favorite-choice" disabled={busy} onClick={()=>choose(item)}><span className="favorite-choice-art"><FavoriteCover item={item} className="favorite-choice-cover"/><span className="favorite-choice-add" aria-hidden="true"><Plus/></span></span><strong>{item.title}</strong>{(item.creator||item.year)&&<small>{[item.creator,item.year].filter(Boolean).join(' · ')}</small>}</button></li>)}</ul>:<p className="favorite-picker-empty">{available.length?t('Aramana uygun içerik bulunamadı.'):t('Seçilebilecek içerik bulunamadı.')}</p>}
   </div>
  </FavoriteDialog>}
  {selected&&<FavoriteDialog title={selected.title} onClose={()=>{setActive(null);setPlaying(false)}} busy={false}>
   <div className="favorite-detail">
    <div className="favorite-detail-head">
     <FavoriteCover item={selected} className="favorite-detail-cover"/>
     <div className="favorite-detail-meta">
      {selectedMeta&&<p>{selectedMeta}</p>}
      <div className="favorite-detail-badges">
       <StatusBadge category={selected.category} status={selected.status}/>
       {selected.rating!=null&&<StarsDisplay rating={selected.rating}/>}
      </div>
      {selected.category==='muzik'&&!playing&&<button type="button" className="btn-cancel favorite-play-btn" onClick={()=>setPlaying(true)}><Play aria-hidden="true"/>{t('Dinle')}</button>}
     </div>
    </div>
    {selected.note&&<ItemNote note={selected.note} spoiler={selected.note_spoiler} own={false}/>}
    {playing&&<MusicPlayer inline item={selected} onClose={()=>setPlaying(false)}/>}
    <ItemEngagement itemId={selected.id} item={selected} summary={engagement.values[selected.id]} error={engagement.error} onRetry={engagement.reload} wordy inline/>
   </div>
  </FavoriteDialog>}
 </section>
}
