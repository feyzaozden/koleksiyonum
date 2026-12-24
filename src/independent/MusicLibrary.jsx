import { useEffect,useRef,useState } from 'react'
import { ArrowLeft, ChevronDown, ImageUp, ListMusic, Pencil, Play, Plus, Trash2, X } from 'lucide-react'
import CollectionCard from '../components/CollectionCard'
import DeleteConfirm from '../components/DeleteConfirm'
import { SearchField } from '../components/ui'
import { request } from './client'
import MusicPlayer from './MusicPlayer'
import { MusicCover } from './MusicSearch'
import useEngagement from './useEngagement'
const read=(op,data={},signal)=>request('/api/collection/playlists/'+op+'?'+new URLSearchParams(data),signal)
const write=(op,data)=>request('/api/collection/playlists/'+op,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
const normalize=items=>items.map(item=>({...item,id:item.id_text||String(item.id)}))
function Dialog({title,onClose,children,busy=false}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current,opener=document.activeElement;el.showModal();return()=>{el.close();if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 return <dialog ref={ref} className="add-item-dialog" onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose()}} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><div className="add-item-dialog-heading"><h2>{title}</h2><button type="button" className="icon-button" disabled={busy} aria-label="Kapat" onClick={onClose}><X aria-hidden="true"/></button></div>{children}</dialog>
}
// Kendi koleksiyonunda: üstte çalma listeleri, altta eklenen şarkılar (arama ve sıralama sayfanın araç çubuğundan gelir).
// Arkadaş profilinde: liste kartları; birine basınca şarkıları açılır.
export default function MusicLibrary({userId,ownItems,songs:ownSongs,search:pageSearch='',onEdit,onDelete,onSaved,onFavorite,favoriteBusy=false}){
 const own=!userId,lock=useRef(false),coverInput=useRef(null)
 const [lists,setLists]=useState([]),[selected,setSelected]=useState(null),[current,setCurrent]=useState(null),[songs,setSongs]=useState([])
 const [attempt,setAttempt]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [editor,setEditor]=useState(null),[name,setName]=useState(''),[description,setDescription]=useState(''),[deleting,setDeleting]=useState(false)
 const [picker,setPicker]=useState(null),[playing,setPlaying]=useState(null),[search,setSearch]=useState(''),[notice,setNotice]=useState(''),[choosingSongs,setChoosingSongs]=useState(false)
 const query=(own||!selected?pageSearch:search).trim().toLocaleLowerCase('tr')
 const displayed=own&&!selected?(ownSongs||[]):songs.filter(item=>[item.title,item.creator].join(' ').toLocaleLowerCase('tr').includes(query))
 const engagement=useEngagement(displayed)
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('')
  async function load(){try{
   const data=await read('list',userId?{user_id:userId}:{},controller.signal)
   let contents=[],playlist=null
   // Başka birinin müziğinde liste seçilmemişken de eklediği şarkılar gösterilir.
   if(selected==='all'||(!own&&!selected)){
    if(ownItems)contents=ownItems.filter(i=>i.category==='muzik')
    else{let offset=0,total=1;while(offset<total){const page=await read('songs',{user_id:userId,offset},controller.signal);contents.push(...normalize(page.items));total=page.total;if(!page.items.length)break;offset+=page.items.length}}
   }else if(selected){const detail=await read('get',{id:selected},controller.signal);contents=normalize(detail.items);playlist=detail.playlist}
   if(!controller.signal.aborted){setLists(data.playlists);setSongs(contents);setCurrent(playlist)}
  }catch(err){if(!controller.signal.aborted){setError(err.message);setSongs([]);setCurrent(null)}}finally{if(!controller.signal.aborted)setLoading(false)}}
  load();return()=>controller.abort()
 },[own,userId,ownItems,selected,attempt])
 function refresh(){setAttempt(v=>v+1)}
 async function act(task){if(lock.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await task();refresh()}catch(err){setError(err.message);if(err.status===409)refresh()}finally{lock.current=false;setBusy(false)}}
 function openEditor(p){setError('');setName(p?.name||'');setDescription(p?.description||'');setEditor(p||{});setChoosingSongs(false);setDeleting(false)}
 async function save(e){e.preventDefault();await act(async()=>{const data=await write(editor.id?'edit':'create',{...(editor.id?{id:editor.id,revision:current?.revision||editor.revision}:{}),name,description});setSelected(data.playlist.id);setEditor(null)})}
 const cover=p=>'/api/collection/playlists/cover?id='+p.id+'&v='+p.revision
 const membership=(op,item)=>act(()=>write(op,{id:current.id,revision:current.revision,item_id:String(item.id)}))
 async function playList(p){setError('');try{const detail=await read('get',{id:p.id});const queue=normalize(detail.items);if(queue.length)setPlaying({queue});else setNotice('Bu listede henüz şarkı yok.')}catch(err){setError(err.message)}}
 const card=item=><CollectionCard key={item.id} item={item} engagement={engagement} playing={playing?.item?.id===item.id} onPlay={()=>setPlaying({item})}
  menu={own?{onFavorite,favoriteBusy,onEdit:()=>onEdit(item),onDelete:()=>onDelete(item),onPlaylist:()=>{setError('');setPicker(item)},onRemoveFromPlaylist:current?()=>membership('remove',item):undefined}:undefined}/>
 const listCover=p=><span className="playlist-cover">{p.has_cover?<img src={cover(p)} alt="" loading="lazy"/>:<ListMusic aria-hidden="true"/>}</span>
 const allOwnSongs=(ownItems||[]).filter(i=>i.category==='muzik')
 return <section className="independent-playlists" aria-label="Müzik koleksiyonu">
  {error&&!editor&&!picker&&<p role="alert" className="auth-error">{error} <button type="button" className="btn-cancel" onClick={refresh}>Yenile</button></p>}{notice&&<p role="status" className="notice">{notice}</p>}
  {own&&!selected&&<>
   <h2 className="library-section-title">Çalma listeleri</h2>
   <div className="playlist-row">
    {loading&&!lists.length&&<p role="status">Listeler yükleniyor…</p>}
    {lists.map(p=><div className="playlist-tile" key={p.id}>
     <button type="button" className="playlist-open" onClick={()=>setSelected(p.id)}>{listCover(p)}<span className="playlist-text"><strong>{p.name}</strong><small>{p.song_count} şarkı</small></span></button>
     <button type="button" className="playlist-play" aria-label={p.name+' listesini dinle'} disabled={!p.song_count} onClick={()=>playList(p)}><Play aria-hidden="true"/></button>
    </div>)}
    <button type="button" className="playlist-create" onClick={()=>openEditor(null)}><Plus aria-hidden="true"/>Çalma listesi oluştur</button>
   </div>
   <h2 className="library-section-title">Eklediğim şarkılar</h2>
   <div className="items-grid">{displayed.map(card)}</div>
   {!displayed.length&&<p className="playlist-empty">{pageSearch?'Aramaya uygun şarkı yok.':'Henüz şarkı eklemedin. “Yeni ekle” ile ilk şarkını ekleyebilirsin.'}</p>}
  </>}
  {!own&&!selected&&<>
   {loading&&<p role="status">Şarkılar yükleniyor…</p>}
   {!loading&&lists.length>0&&<><h2 className="library-section-title">Çalma listeleri</h2>
   <div className="playlist-row">{lists.map(p=><div className="playlist-tile" key={p.id}>
    <button type="button" className="playlist-open" onClick={()=>setSelected(p.id)}>{listCover(p)}<span className="playlist-text"><strong>{p.name}</strong><small>{p.song_count} şarkı</small></span></button>
    <button type="button" className="playlist-play" aria-label={p.name+' listesini dinle'} disabled={!p.song_count} onClick={()=>playList(p)}><Play aria-hidden="true"/></button>
   </div>)}</div></>}
   {!loading&&(displayed.length?<><h2 className="library-section-title">Eklediği şarkılar</h2>
   <div className="items-grid">{displayed.map(card)}</div></>:<p className="friend-empty">{query?'Aramana uygun şarkı yok.':'Henüz şarkı eklememiş.'}</p>)}
  </>}
  {selected&&<>
   <div className="independent-music-toolbar">
    <button type="button" className="btn-cancel" onClick={()=>{setSelected(null);setSearch('')}}><ArrowLeft aria-hidden="true"/>Çalma listeleri</button>
    <button type="button" className="btn-cancel" disabled={loading||!songs.length} onClick={()=>setPlaying({queue:songs})}><Play aria-hidden="true"/>Listeyi dinle</button>
    {own&&current&&<button type="button" className="btn-cancel" disabled={busy||loading} onClick={()=>openEditor(current)}><Pencil aria-hidden="true"/>Listeyi düzenle</button>}
   </div>
   {loading?<p role="status">Liste yükleniyor…</p>:<>
    <h2 className="library-section-title">{current?.name||'Eklediği şarkılar'}</h2>{current?.description&&<p className="independent-playlist-description">{current.description}</p>}
    {!own&&<SearchField className="independent-playlist-search" label="Listede şarkı ara" placeholder="Listede ara…" value={search} onChange={setSearch}/>}
    <div className="items-grid">{displayed.map(card)}</div>
    {!songs.length&&<p className="playlist-empty">{own&&current?'Henüz şarkı yok. Eklediğim şarkılar bölümündeki üç noktadan bu listeye şarkı ekleyebilirsin.':'Henüz şarkı yok.'}</p>}
    {songs.length>0&&!displayed.length&&<p className="playlist-empty">Aramaya uygun şarkı yok.</p>}
   </>}
  </>}
  {editor&&<Dialog title={editor.id?'Listeyi düzenle':'Çalma listesi oluştur'} busy={busy} onClose={()=>{setEditor(null);setError('')}}>
   {error&&<p role="alert" className="auth-error">{error}</p>}
   {editor.id&&current&&<div className="playlist-cover-controls">
    {listCover(current)}
    <div className="playlist-cover-actions">
     <input ref={coverInput} hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||loading} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)act(async()=>{if(file.size>5242880)throw new Error('Kapak en fazla 5 MB olabilir.');await request('/api/collection/playlists/cover?id='+current.id+'&revision='+current.revision,undefined,{method:'PUT',headers:{'Content-Type':file.type},body:file})})}}/>
     <div className="playlist-cover-buttons">
      <button type="button" className="btn-cancel" disabled={busy||loading} onClick={()=>coverInput.current?.click()}><ImageUp aria-hidden="true"/>{current.has_cover?'Kapağı değiştir':'Kapak yükle'}</button>
      {current.has_cover&&<button type="button" className="btn-cancel playlist-danger-btn" disabled={busy||loading} onClick={()=>act(()=>request('/api/collection/playlists/cover?id='+current.id+'&revision='+current.revision,undefined,{method:'DELETE'}))}><Trash2 aria-hidden="true"/>Kapağı kaldır</button>}
     </div>
     <small>JPG, PNG veya WebP, en fazla 5 MB</small>
    </div>
   </div>}
   <form className="add-form" onSubmit={save}>
    <label>Liste adı<input required maxLength={100} value={name} disabled={busy||loading} onChange={e=>setName(e.target.value)}/></label>
    <label>Açıklama<textarea maxLength={1000} rows={3} value={description} disabled={busy||loading} onChange={e=>setDescription(e.target.value)}/></label>
    <div className="modal-actions">
     <button type="button" className="btn-cancel" disabled={busy} onClick={()=>{setEditor(null);setError('')}}>Vazgeç</button>
     <button type="submit" className="btn-save" disabled={busy||loading}>{busy?'Kaydediliyor…':'Kaydet'}</button>
    </div>
   </form>
   {editor.id&&current&&<div className="playlist-editor-extras">
    <div className="playlist-editor-section">
     <button type="button" className="playlist-section-toggle" disabled={busy||loading} aria-expanded={choosingSongs} onClick={()=>setChoosingSongs(v=>!v)}>
      <span><ListMusic aria-hidden="true"/>Şarkıları düzenle <small>({songs.length})</small></span>
      <ChevronDown aria-hidden="true" className="password-toggle-icon"/>
     </button>
     {choosingSongs&&(allOwnSongs.length?<div className="playlist-song-picker">{allOwnSongs.map(item=><label key={item.id}><input type="checkbox" disabled={busy||loading} checked={songs.some(i=>String(i.id)===String(item.id))} onChange={e=>membership(e.target.checked?'add':'remove',item)}/><MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id}/><span className="playlist-song-info"><strong>{item.title}</strong>{item.creator&&<small>{item.creator}</small>}</span></label>)}</div>:<p className="playlist-picker-empty">Koleksiyonunda henüz şarkı yok.</p>)}
    </div>
    <div className="playlist-danger-zone">
     <button type="button" className="btn-cancel playlist-danger-btn" disabled={busy||loading} onClick={()=>setDeleting(true)}><Trash2 aria-hidden="true"/>Listeyi sil</button>
    </div>
   </div>}
  </Dialog>}
  {deleting&&current&&<DeleteConfirm playlist item={current} onCancel={()=>setDeleting(false)} onConfirm={async()=>{await write('delete',{id:current.id,revision:current.revision});setDeleting(false);setEditor(null);setSelected(null);refresh()}}/>}
  {picker&&<Dialog title="Çalma listesine ekle" busy={busy} onClose={()=>{setPicker(null);setError('')}}>
   <div className="playlist-picker-dialog">
    <p className="playlist-picker-target"><strong>{picker.title}</strong>{picker.creator&&' · '+picker.creator}</p>
    {error&&<p role="alert" className="auth-error">{error}</p>}
    {lists.length>0?<div className="playlist-picker-list">{lists.map(p=><button type="button" className="playlist-picker-item" disabled={busy||loading} key={p.id} onClick={()=>act(async()=>{await write('add',{id:p.id,revision:p.revision,item_id:String(picker.id)});setPicker(null)})}>{listCover(p)}<span className="playlist-text"><strong>{p.name}</strong><small>{p.song_count} şarkı</small></span><Plus aria-hidden="true" className="playlist-picker-plus"/></button>)}</div>:<div className="playlist-picker-empty"><p>Önce bir çalma listesi oluştur.</p><button type="button" className="btn-cancel" onClick={()=>{setPicker(null);openEditor(null)}}><Plus aria-hidden="true"/>Çalma listesi oluştur</button></div>}
   </div>
  </Dialog>}
  {playing&&<MusicPlayer {...playing} onClose={()=>setPlaying(null)} onSaved={item=>{onSaved?.(item);refresh()}}/>}
 </section>
}
