import { useEffect,useRef,useState } from 'react'
import { Music } from 'lucide-react'
import { request } from './client'
import { t } from '../i18n/index.js'
export function MusicCover({releaseId,youtubeId}){
 const [failed,setFailed]=useState(null)
 const url=/^[A-Za-z0-9_-]{11}$/.test(youtubeId||'')?`https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`:/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(releaseId||'')?`https://coverartarchive.org/release/${releaseId}/front-250`:null
 return <span className="music-cover item-cover" data-type="music">{url&&failed!==url?<img src={url} loading="lazy" alt="" onError={()=>setFailed(url)}/>:<Music aria-hidden="true" className="item-cover-icon"/>}</span>
}
export default function MusicSearch({onSelect,disabled,videoOnly=false,initialQuery=''}){
 const [source,setSource]=useState('youtube'),[query,setQuery]=useState(initialQuery.slice(0,100)),[results,setResults]=useState([]),[page,setPage]=useState(null)
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[searched,setSearched]=useState(false),controller=useRef(null)
 useEffect(()=>()=>controller.current?.abort(),[])
 function reset(){controller.current?.abort();setBusy(false);setResults([]);setPage(null);setError('');setSearched(false)}
 async function search(next=null){
  if(disabled||busy||query.trim().length<2)return
  controller.current?.abort();const current=new AbortController();controller.current=current
  setBusy(true);setError('');if(!next){setResults([]);setPage(null)}
  try{const data=await request('/api/collection/music/search?'+new URLSearchParams({source,q:query.trim(),...(next?{page:next}:{})}),current.signal)
   if(!current.signal.aborted){setResults(previous=>next?[...previous,...data.results]:data.results);setPage(data.nextPage);setSearched(true)}
  }catch(err){if(!current.signal.aborted)setError(err.message)}finally{if(!current.signal.aborted)setBusy(false)}
 }
 return <section className="music-search" aria-label={t('Şarkı ara')}>
  {!videoOnly&&<div className="music-source-tabs">{[['youtube',t('YouTube’da ara')],['musicbrainz',t('Müzik kataloğu')]].map(([value,label])=><button type="button" key={value} disabled={disabled} aria-pressed={source===value} className="chip" onClick={()=>{reset();setSource(value)}}>{label}</button>)}</div>}
  <div className="music-search-bar"><input aria-label={t('Şarkı veya sanatçı')} placeholder={t('Şarkı veya sanatçı ara')} value={query} maxLength={100} disabled={disabled} onChange={event=>{reset();setQuery(event.target.value)}} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();event.stopPropagation();search()}}}/><button type="button" className="btn-save" disabled={disabled||busy||query.trim().length<2} onClick={()=>search()}>{busy?t('Aranıyor…'):t('Ara')}</button></div>
  {error&&<p role="alert">{error}</p>}{searched&&!results.length&&<p>{t('Sonuç bulunamadı. Sanatçı adıyla aramayı dene.')}</p>}
  <div className="music-results">{results.map((song,index)=><button type="button" className="music-result" key={song.id+':'+song.release_id+':'+index} disabled={disabled} onClick={()=>{controller.current?.abort();setBusy(false);onSelect(song)}}><MusicCover releaseId={song.release_id} youtubeId={song.source==='youtube'?song.id:null}/><span><strong>{song.title}</strong><span>{song.source==='youtube'?t('Kanal: '):''}{song.creator}</span><small>{song.source==='youtube'?'YouTube':[song.album,song.year].filter(Boolean).join(' · ')||t('Albüm bilgisi yok')}</small></span></button>)}</div>
  {page&&<button type="button" className="btn-cancel" disabled={disabled||busy} onClick={()=>search(page)}>{t('Daha fazla sonuç')}</button>}
 </section>
}
