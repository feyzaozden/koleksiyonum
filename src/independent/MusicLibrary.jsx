import { useEffect,useRef,useState } from 'react'
import { ArrowLeft, ListMusic, Play, Plus, X } from 'lucide-react'
import CollectionCard from '../components/CollectionCard'
import { SearchField } from '../components/ui'
import { request } from './client'
import MusicPlayer from './MusicPlayer'
import useEngagement from './useEngagement'
const read=(op,data={},signal)=>request('/api/collection/playlists/'+op+'?'+new URLSearchParams(data),signal)
const write=(op,data)=>request('/api/collection/playlists/'+op,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
const normalize=items=>items.map(item=>({...item,id:item.id_text||String(item.id)}))
function Dialog({title,onClose,children,busy=false}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current,opener=document.activeElement;el.showModal();return()=>{el.close();if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 return <dialog ref={ref} className="add-item-dialog" onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><div className="add-item-dialog-heading"><h2>{title}</h2><button type="button" disabled={busy} aria-label="Kapat" onClick={onClose}><X aria-hidden="true"/></button></div>{children}</dialog>
}
// Kendi koleksiyonunda: üstte çalma listeleri, altta eklenen şarkılar (arama ve sıralama sayfanın araç çubuğundan gelir).
// Arkadaş profilinde: liste kartları; birine basınca şarkıları açılır.
export default function MusicLibrary({userId,ownItems,songs:ownSongs,search:pageSearch='',onEdit,onDelete,onSaved,onFavorite,favoriteBusy=false}){
 const own=!userId,lock=useRef(false)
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
 function openEditor(p){setName(p?.name||'');setDescription(p?.description||'');setEditor(p||{});setChoosingSongs(false);setDeleting(false)}
 async function save(e){e.preventDefault();await act(async()=>{const data=await write(editor.id?'edit':'create',{...(editor.id?{id:editor.id,revision:current?.revision||editor.revision}:{}),name,description});setSelected(data.playlist.id);setEditor(null)})}
 const cover=p=>'/api/collection/playlists/cover?id='+p.id+'&v='+p.revision
 const membership=(op,item)=>act(()=>write(op,{id:current.id,revision:current.revision,item_id:String(item.id)}))
 async function playList(p){setError('');try{const detail=await read('get',{id:p.id});const queue=normalize(detail.items);if(queue.length)setPlaying({queue});else setNotice('Bu listede henüz şarkı yok.')}catch(err){setError(err.message)}}
 const card=item=><CollectionCard key={item.id} item={item} engagement={engagement} playing={playing?.item?.id===item.id} onPlay={()=>setPlaying({item})}
  menu={own?{onFavorite,favoriteBusy,onEdit:()=>onEdit(item),onDelete:()=>onDelete(item),onPlaylist:()=>setPicker(item),onRemoveFromPlaylist:current?()=>membership('remove',item):undefined}:undefined}/>
 const listCover=p=><span className="playlist-cover">{p.has_cover?<img src={cover(p)} alt="" loading="lazy"/>:<ListMusic aria-hidden="true"/>}</span>
 return <section className="independent-playlists" aria-label="Müzik koleksiyonu">
  {error&&<p role="alert">{error} <button type="button" onClick={refresh}>Yenile</button></p>}{notice&&<p role="status" className="notice">{notice}</p>}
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
   {!displayed.length&&<p className="empty">{pageSearch?'Aramaya uygun şarkı yok.':'Henüz şarkı eklemedin. “Yeni ekle” ile ilk şarkını ekleyebilirsin.'}</p>}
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
    {own&&current&&<button type="button" className="btn-cancel" disabled={busy||loading} onClick={()=>openEditor(current)}>Listeyi düzenle</button>}
   </div>
   {loading?<p role="status">Liste yükleniyor…</p>:<>
    <h2 className="library-section-title">{current?.name||'Eklediği şarkılar'}</h2>{current?.description&&<p className="independent-playlist-description">{current.description}</p>}
    {!own&&<SearchField className="independent-playlist-search" label="Listede şarkı ara" placeholder="Listede ara…" value={search} onChange={setSearch}/>}
    <div className="items-grid">{displayed.map(card)}</div>
    {!songs.length&&<p>{own&&current?'Henüz şarkı yok. Eklediğim şarkılar bölümündeki üç noktadan bu listeye şarkı ekleyebilirsin.':'Henüz şarkı yok.'}</p>}{songs.length>0&&!displayed.length&&<p>Aramaya uygun şarkı yok.</p>}
   </>}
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
  {picker&&<Dialog title="Çalma listesine ekle" busy={busy} onClose={()=>setPicker(null)}>{error&&<p role="alert">{error}</p>}{lists.map(p=><button type="button" className="btn-cancel" disabled={busy||loading} key={p.id} onClick={()=>act(async()=>{await write('add',{id:p.id,revision:p.revision,item_id:String(picker.id)});setPicker(null)})}>{p.name}</button>)}{!lists.length&&<p>Önce bir çalma listesi oluştur.</p>}</Dialog>}
  {playing&&<MusicPlayer {...playing} onClose={()=>setPlaying(null)} onSaved={item=>{onSaved?.(item);refresh()}}/>}
 </section>
}
