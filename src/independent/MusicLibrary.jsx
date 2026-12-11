import { useEffect,useRef,useState } from 'react'
import { ArrowLeft, ListMusic, Play, Plus, X } from 'lucide-react'
import { SearchField } from '../components/ui'
import { request } from './client'
import { MusicCover } from './MusicSearch'
import MusicPlayer from './MusicPlayer'
import ItemMenu from './ItemMenu'
import ItemEngagement from './ItemEngagement'
import useEngagement from './useEngagement'
import ItemNote from '../components/ItemNote'
import StarsDisplay from '../components/StarsDisplay'
const read=(op,data={},signal)=>request('/api/collection/playlists/'+op+'?'+new URLSearchParams(data),signal)
const write=(op,data)=>request('/api/collection/playlists/'+op,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
const normalize=items=>items.map(item=>({...item,id:item.id_text||String(item.id)}))
function Dialog({title,onClose,children,busy=false}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current,opener=document.activeElement;el.showModal();return()=>{el.close();if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 return <dialog ref={ref} className="add-item-dialog" onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><div className="add-item-dialog-heading"><h2>{title}</h2><button type="button" disabled={busy} aria-label="Kapat" onClick={onClose}><X aria-hidden="true"/></button></div>{children}</dialog>
}
export default function MusicLibrary({userId,ownItems,onNew,onEdit,onDelete,onSaved,onFavorite,favoriteBusy=false}){
 const own=!userId,lock=useRef(false)
 const [lists,setLists]=useState([]),[selected,setSelected]=useState(null),[current,setCurrent]=useState(null),[songs,setSongs]=useState([])
 const [attempt,setAttempt]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [editor,setEditor]=useState(null),[name,setName]=useState(''),[description,setDescription]=useState(''),[deleting,setDeleting]=useState(false)
 const [picker,setPicker]=useState(null),[playing,setPlaying]=useState(null),[search,setSearch]=useState(''),[notice,setNotice]=useState(''),[choosingSongs,setChoosingSongs]=useState(false)
 const displayed=songs.filter(item=>[item.title,item.creator].join(' ').toLocaleLowerCase('tr').includes(search.toLocaleLowerCase('tr')))
 const engagement=useEngagement(selected?displayed:[])
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('')
  async function load(){try{
   const data=await read('list',userId?{user_id:userId}:{},controller.signal)
   let contents=[],playlist=null
   if(selected==='all'){
    if(ownItems)contents=ownItems.filter(i=>i.category==='muzik')
    else{let offset=0,total=1;while(offset<total){const page=await read('songs',{user_id:userId,offset},controller.signal);contents.push(...normalize(page.items));total=page.total;if(!page.items.length)break;offset+=page.items.length}}
   }else if(selected){const detail=await read('get',{id:selected},controller.signal);contents=normalize(detail.items);playlist=detail.playlist}
   if(!controller.signal.aborted){setLists(data.playlists);setSongs(contents);setCurrent(playlist)}
  }catch(err){if(!controller.signal.aborted){setError(err.message);setSongs([]);setCurrent(null)}}finally{if(!controller.signal.aborted)setLoading(false)}}
  load();return()=>controller.abort()
 },[userId,ownItems,selected,attempt])
 function refresh(){setAttempt(v=>v+1)}
 async function act(task){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await task();refresh()}catch(err){setError(err.message);if(err.status===409)refresh()}finally{lock.current=false;setBusy(false)}}
 function openEditor(p){setName(p?.name||'');setDescription(p?.description||'');setEditor(p||{});setChoosingSongs(false);setDeleting(false)}
 async function save(e){e.preventDefault();await act(async()=>{const data=await write(editor.id?'edit':'create',{...(editor.id?{id:editor.id,revision:current?.revision||editor.revision}:{}),name,description});setSelected(data.playlist.id);setEditor(null);setNotice('Liste kaydedildi.')})}
 const cover=p=>'/api/collection/playlists/cover?id='+p.id+'&v='+p.revision
 const membership=(op,item)=>act(()=>write(op,{id:current.id,revision:current.revision,item_id:String(item.id)}))
 return <section className="independent-playlists" aria-label="Müzik koleksiyonu">
  <div className="independent-music-toolbar">
   {selected&&<button type="button" className="btn-cancel" onClick={()=>{setSelected(null);setSearch('')}}><ArrowLeft aria-hidden="true"/>Çalma listeleri</button>}
   {own&&!selected&&<button type="button" className="btn-cancel" onClick={()=>openEditor(null)}><Plus aria-hidden="true"/>Çalma listesi</button>}
   {selected&&<button type="button" className="btn-cancel" disabled={loading||!songs.length} onClick={()=>setPlaying({queue:songs})}><Play aria-hidden="true"/>Listeyi dinle</button>}
   {own&&current&&<button type="button" className="btn-cancel" disabled={busy||loading} onClick={()=>openEditor(current)}>Listeyi düzenle</button>}
   {own&&(!selected||selected==='all')&&<button type="button" className="btn-add" onClick={onNew}><Plus aria-hidden="true"/>Yeni ekle</button>}
  </div>
  {error&&<p role="alert">{error} <button type="button" onClick={refresh}>Yenile</button></p>}{notice&&<p role="status">{notice}</p>}{loading&&<p role="status">Listeler yükleniyor…</p>}
  {!selected&&!loading&&<div className="playlist-card-grid"><button type="button" className="playlist-card" onClick={()=>setSelected('all')}><span className="playlist-cover"><ListMusic aria-hidden="true"/></span><strong>{own?'Eklediğim şarkılar':'Eklediği şarkılar'}</strong></button>{lists.map(p=><button type="button" className="playlist-card" key={p.id} onClick={()=>setSelected(p.id)}><span className="playlist-cover">{p.has_cover?<img src={cover(p)} alt="" loading="lazy"/>:<ListMusic aria-hidden="true"/>}</span><strong>{p.name}</strong><small>{p.song_count} şarkı</small>{p.description&&<p>{p.description}</p>}</button>)}</div>}
  {selected&&!loading&&<>
   <h3>{current?.name||(own?'Eklediğim şarkılar':'Eklediği şarkılar')}</h3>{current?.has_cover&&<img className="independent-playlist-cover" src={cover(current)} alt="Liste kapağı"/>}{current?.description&&<p className="independent-playlist-description">{current.description}</p>}
   <SearchField className="independent-playlist-search" label="Listede şarkı ara" placeholder="Listede ara…" value={search} onChange={setSearch}/>
   <div className="items-grid">{displayed.map(item=><article className="item-card" key={item.id} data-type="music">
    {own&&<ItemMenu item={item} onFavorite={onFavorite} favoriteBusy={favoriteBusy} onEdit={()=>onEdit(item)} onDelete={()=>onDelete(item)} onPlaylist={()=>setPicker(item)} onRemoveFromPlaylist={current?()=>membership('remove',item):undefined}/>}
    <MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id}/><div className="item-body"><div className="item-heading"><h4 className="item-title">{item.title}</h4><p className="item-meta">{item.creator}</p></div>{item.rating!=null&&<p className="item-facts"><StarsDisplay rating={item.rating}/></p>}{item.note&&<ItemNote note={item.note}/>}<div className="item-footer"><button type="button" className="btn-cancel" onClick={()=>setPlaying({item})}><Play aria-hidden="true"/>Dinle</button><ItemEngagement itemId={item.id} summary={engagement.values[item.id]} error={engagement.error} onRetry={engagement.reload}/></div></div>
   </article>)}</div>
   {!songs.length&&<p>{own&&current?'Henüz şarkı yok. Eklediğim şarkılar bölümündeki üç noktadan bu listeye şarkı ekleyebilirsin.':'Henüz şarkı yok.'}</p>}{songs.length>0&&!displayed.length&&<p>Aramaya uygun şarkı yok.</p>}
  </>}
  {editor&&<Dialog title={editor.id?'Listeyi düzenle':'Çalma listesi oluştur'} busy={busy} onClose={()=>setEditor(null)}>
   {error&&<p role="alert">{error}</p>}
   <form onSubmit={save}><label>Liste adı<input required maxLength={100} value={name} onChange={e=>setName(e.target.value)}/></label><label>Açıklama<textarea maxLength={1000} value={description} onChange={e=>setDescription(e.target.value)}/></label><div className="modal-actions"><button type="submit" className="btn-save" disabled={busy||loading}>Kaydet</button></div></form>
   {editor.id&&current&&<>
    <label>Kapak seç<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||loading} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)act(async()=>{if(file.size>5242880)throw new Error('Kapak en fazla 5 MB olabilir.');await request('/api/collection/playlists/cover?id='+current.id+'&revision='+current.revision,undefined,{method:'PUT',headers:{'Content-Type':file.type},body:file})})}}/></label>
    {current.has_cover&&<button type="button" disabled={busy||loading} onClick={()=>act(()=>request('/api/collection/playlists/cover?id='+current.id+'&revision='+current.revision,undefined,{method:'DELETE'}))}>Kapağı kaldır</button>}
    <button type="button" disabled={busy||loading} aria-expanded={choosingSongs} onClick={()=>setChoosingSongs(v=>!v)}>Şarkıları düzenle</button>
    {choosingSongs&&<div className="playlist-song-picker">{(ownItems||[]).filter(i=>i.category==='muzik').map(item=><label key={item.id}><input type="checkbox" disabled={busy||loading} checked={songs.some(i=>String(i.id)===String(item.id))} onChange={e=>membership(e.target.checked?'add':'remove',item)}/><span>{item.title}<small>{item.creator}</small></span></label>)}</div>}
    <button type="button" disabled={busy||loading} onClick={()=>setDeleting(true)}>Listeyi sil</button>
    {deleting&&<div role="group"><p>“{current.name}” listesini silmek istiyor musun? Şarkıların koleksiyonunda kalır.</p><button type="button" disabled={busy} onClick={()=>setDeleting(false)}>Vazgeç</button><button type="button" disabled={busy||loading} onClick={()=>act(async()=>{await write('delete',{id:current.id,revision:current.revision});setDeleting(false);setEditor(null);setSelected(null)})}>Listeyi sil</button></div>}
   </>}
  </Dialog>}
  {picker&&<Dialog title="Çalma listesine ekle" busy={busy} onClose={()=>setPicker(null)}>{error&&<p role="alert">{error}</p>}{lists.map(p=><button type="button" className="btn-cancel" disabled={busy||loading} key={p.id} onClick={()=>act(async()=>{await write('add',{id:p.id,revision:p.revision,item_id:String(picker.id)});setPicker(null);setNotice('Şarkı listeye eklendi.')})}>{p.name}</button>)}{!lists.length&&<p>Önce bir çalma listesi oluştur.</p>}</Dialog>}
  {playing&&<MusicPlayer {...playing} onClose={()=>setPlaying(null)} onSaved={item=>{onSaved?.(item);refresh()}}/>}
 </section>
}
