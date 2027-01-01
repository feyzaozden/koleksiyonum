import { useEffect,useImperativeHandle,useRef,useState } from 'react'
import { ArrowLeft, Check, ChevronDown, ImageUp, ListMusic, Pencil, Play, Plus, Trash2, X } from 'lucide-react'
import { PlayPauseIcon } from '../components/AnimatedIcons'
import CollectionCard from '../components/CollectionCard'
import DeleteConfirm from '../components/DeleteConfirm'
import { LoadMore, Rating } from '../components/ui'
import OverflowMenu from '../components/OverflowMenu'
import ItemMenu from './ItemMenu'
import { filterAndSortItems } from '../utils/filterSort'
import { request } from './client'
import MusicPlayer from './MusicPlayer'
import { MusicCover } from './MusicSearch'
import useEngagement from './useEngagement'
import { t, tn } from '../i18n/index.js'
const read=(op,data={},signal)=>request('/api/collection/playlists/'+op+'?'+new URLSearchParams(data),signal)
const write=(op,data)=>request('/api/collection/playlists/'+op,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
const normalize=items=>items.map(item=>({...item,id:item.id_text||String(item.id)}))
// Sunucu /api/collection/playlists/cover uç noktasında yalnızca id ve revision parametrelerini kabul eder.
const coverUrl=p=>'/api/collection/playlists/cover?id='+encodeURIComponent(p.id)+'&revision='+encodeURIComponent(p.revision)

// Seçilen kapak kaydedilmeden önce de görünsün diye data adresi olarak okunur (sayfa blob: adreslerine izin vermez).
const preview=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error(t('Görsel okunamadı. Başka bir dosya seç.')));reader.readAsDataURL(file)})
function PlaylistCover({playlist,image=null}){
 const src=image||(playlist?.has_cover?coverUrl(playlist):null)
 const [failed,setFailed]=useState(null)
 return <span className="playlist-cover">{src&&failed!==src?<img src={src} alt="" loading="lazy" onError={()=>setFailed(src)}/>:<ListMusic aria-hidden="true"/>}</span>
}
function summarizeSongs(items,fallbackCount=0){
 if(!items)return fallbackCount?tn(fallbackCount, '{n} şarkı', { n: fallbackCount }):t('Henüz şarkı yok')
 if(!items.length)return t('Henüz şarkı yok')
 const names=items.slice(0,2).map(item=>item.title).join(', ')
 return tn(items.length, '{n} şarkı · {names}', { n: items.length, names: names + (items.length > 2 ? ' +' + (items.length - 2) : '') })
}
function Dialog({title,onClose,children,busy=false}){
 const ref=useRef(null)
 useEffect(()=>{const el=ref.current,opener=document.activeElement;el.showModal();return()=>{el.close();if(opener?.isConnected)opener.focus({preventScroll:true})}},[])
 return <dialog ref={ref} className="add-item-dialog" onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose()}} onCancel={e=>{e.preventDefault();if(!busy)onClose()}}><div className="add-item-dialog-heading"><h2>{title}</h2><button type="button" className="icon-button" disabled={busy} aria-label={t('Kapat')} onClick={onClose}><X aria-hidden="true"/></button></div>{children}</dialog>
}
function PlaylistMenu({playlist,disabled=false,onEdit,onDelete}){
 return <OverflowMenu label={t('{title} için seçenekler',{title:playlist.name})} disabled={disabled}>{run=><>
  <button type="button" onClick={run(onEdit)}><Pencil aria-hidden="true"/>{t('Düzenle')}</button>
  <button type="button" className="delete" onClick={run(onDelete)}><Trash2 aria-hidden="true"/>{t('Sil')}</button>
 </>}</OverflowMenu>
}
/** Liste kutusu: kare kapak, altında ad ve şarkı sayısı. Şarkı kartlarından ayırt edilsin diye biçimi farklıdır. */
function PlaylistTile({playlist,onOpen,onPlay,onEdit,onDelete}){
 return <div className={'playlist-tile'+(onEdit?' has-menu':'')}>
  <button type="button" className="playlist-open" onClick={onOpen}><PlaylistCover playlist={playlist}/><span className="playlist-text"><strong>{playlist.name}</strong><small>{tn(playlist.song_count,'{n} şarkı',{n:playlist.song_count})}</small></span></button>
  {playlist.song_count>0&&<button type="button" className="playlist-play" aria-label={t('{name} listesini dinle', { name: playlist.name })} onClick={onPlay}><Play aria-hidden="true"/></button>}
  {onEdit&&<PlaylistMenu playlist={playlist} onEdit={onEdit} onDelete={onDelete}/>}
 </div>
}
const PAGE=12
// Kendi koleksiyonunda: üstte çalma listeleri, altta eklenen şarkılar (arama ve sıralama sayfanın araç çubuğundan gelir).
// Arkadaş profilinde: liste kartları; birine basınca şarkıları açılır.
export default function MusicLibrary({actions,userId,ownItems,songs:ownSongs,search:pageSearch='',sort='added_newest',focusItem=null,onListOpen,onNotice,onEdit,onDelete,onSaved,onFavorite,favoriteBusy=false}){
 const own=!userId,lock=useRef(false),coverInput=useRef(null)
 const [lists,setLists]=useState([]),[selected,setSelected]=useState(null),[current,setCurrent]=useState(null),[songs,setSongs]=useState([])
 const [attempt,setAttempt]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false)
 const [editor,setEditor]=useState(null),[name,setName]=useState(''),[description,setDescription]=useState(''),[deleting,setDeleting]=useState(null),[fromTile,setFromTile]=useState(false)
 const [picker,setPicker]=useState(null),[pickerSongs,setPickerSongs]=useState({}),[pickerWarning,setPickerWarning]=useState('')
 const [playing,setPlaying]=useState(null)
 ,[newCover,setNewCover]=useState(null),[choosingSongs,setChoosingSongs]=useState(false)
 const [pagination,setPagination]=useState({key:'',limit:PAGE})
 const query=(selected?'':pageSearch).trim().toLocaleLowerCase('tr')
 const displayed=own&&!selected?(ownSongs||[]):!selected?filterAndSortItems(songs.map(item=>({...item,category:'muzik'})),{category:'muzik',statusFilter:'tumu',search:pageSearch,sort}):songs
 const pageKey=`${userId||''}|${selected||''}|${query}|${sort}`
 const baseLimit=pagination.key===pageKey?pagination.limit:PAGE
 const focusIndex=focusItem?displayed.findIndex(item=>String(item.id)===String(focusItem)):-1
 const limit=Math.max(baseLimit,focusIndex>=0?Math.ceil((focusIndex+1)/PAGE)*PAGE:PAGE)
 const shown=displayed.slice(0,limit)
 const engagement=useEngagement(selected?[]:shown)
 const listOpen=useRef(onListOpen);listOpen.current=onListOpen
 useEffect(()=>{listOpen.current?.(Boolean(selected));return()=>listOpen.current?.(false)},[selected])
 // Bildirimden ya da yorumdan bir şarkıya gelindiyse açık liste kapanır; şarkı ana listede bulunur.
 useEffect(()=>{if(focusItem)setSelected(null)},[focusItem])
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
 // "Çalma listesine ekle" açıldığında her listenin içindeki şarkıları yükler; hangisinde ekli olduğu görünür.
 useEffect(()=>{
  if(!picker)return
  const nonEmpty=lists.filter(p=>p.song_count>0)
  if(!nonEmpty.length)return
  const controller=new AbortController()
  Promise.all(nonEmpty.map(p=>read('get',{id:p.id},controller.signal).then(d=>[p.id,normalize(d.items)])))
   .then(pairs=>{if(!controller.signal.aborted)setPickerSongs(prev=>({...prev,...Object.fromEntries(pairs)}))})
   .catch(()=>{if(!controller.signal.aborted)setPickerSongs(prev=>({...Object.fromEntries(nonEmpty.map(p=>[p.id,[]])),...prev}))})
  return()=>controller.abort()
 },[picker,lists])
 function refresh(){setAttempt(v=>v+1)}
 async function act(task){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await task();refresh()}catch(err){setError(err.message);if(err.status===409)refresh()}finally{lock.current=false;setBusy(false)}}
 // "Yeni liste" butonu araç çubuğunda, Sırala'nın yanındadır.
 useImperativeHandle(actions,()=>({newList:()=>openEditor(null)}))
 function openEditor(p,tile=false){setError('');setFromTile(tile);setName(p?.name||'');setDescription(p?.description||'');setEditor(p||{});setChoosingSongs(false);setDeleting(null);setNewCover(null)}
 // Liste kutusundan düzenlenince pencere liste ayrıntısını kullanır; kapanınca yine listelere dönülür.
 function editFromTile(p){setSelected(p.id);openEditor(p,true)}
 function closeEditor(){setEditor(null);setError('');if(fromTile)setSelected(null)}
 function openPicker(item){setError('');setPickerWarning('');setPickerSongs(Object.fromEntries(lists.filter(p=>!p.song_count).map(p=>[p.id,[]])));setPicker(item)}
 async function save(e){e.preventDefault();await act(async()=>{const data=await write(editor.id?'edit':'create',{...(editor.id?{id:editor.id,revision:current?.revision||editor.revision}:{}),name,description})
  // Yeni listede seçilen kapak, liste oluşunca yüklenir. Yüklenemezse liste yine de kalır; kapak sonradan eklenebilir.
  if(!editor.id&&newCover)try{await sendCover(data.playlist,newCover.file)}catch(err){onNotice?.({text:t('Liste oluşturuldu ama kapak eklenemedi: ')+err.message,error:true})}
  setSelected(fromTile?null:data.playlist.id);setEditor(null)})}
 const sendCover=(playlist,file)=>request(coverUrl(playlist),undefined,{method:'PUT',headers:{'Content-Type':file.type},body:file})
 function checkCover(file){if(file.size>5242880)throw new Error(t('Kapak en fazla 5 MB olabilir.'));if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error(t('JPG, PNG veya WebP bir görsel seç.'))}
 async function pickCover(file){
  if(editor.id)return act(async()=>{checkCover(file);await sendCover(current,file)})
  setError('');try{checkCover(file);setNewCover({file,url:await preview(file)})}catch(err){setError(err.message)}
 }
 const membership=(op,item)=>act(()=>write(op,{id:current.id,revision:current.revision,item_id:String(item.id)}))
 async function playList(p){setError('');try{const detail=await read('get',{id:p.id});const queue=normalize(detail.items);if(queue.length)setPlaying({queue});}catch(err){setError(err.message)}}
 const menuFor=item=>({onFavorite,favoriteBusy,onEdit:()=>onEdit(item),onDelete:()=>onDelete(item),onPlaylist:()=>openPicker(item),onRemoveFromPlaylist:current?()=>membership('remove',item):undefined})
 const card=item=><CollectionCard key={item.id} item={item} engagement={engagement} playing={playing?.item?.id===item.id} onPlay={()=>setPlaying({item})}
  menu={own?menuFor(item):undefined}/>
 const allOwnSongs=(ownItems||[]).filter(i=>i.category==='muzik')
 const pickerReady=lists.every(p=>!p.song_count||Array.isArray(pickerSongs[p.id]))
 return <section className="independent-playlists" aria-label={t('Müzik koleksiyonu')}>
  {error&&!editor&&!picker&&<p role="alert" className="auth-error">{error} <button type="button" className="btn-cancel" onClick={refresh}>{t('Yenile')}</button></p>}
  {own&&!selected&&<>
   <h2 className="library-section-title">{t('Çalma listeleri')}</h2>
   {!loading&&!lists.length&&<p className="playlist-hint">{t('Şarkılarını listelerde toplayabilirsin.')}</p>}
   <div className="playlist-row">
    {loading&&!lists.length&&<p role="status">{t('Listeler yükleniyor…')}</p>}
    {lists.map(p=><PlaylistTile key={p.id} playlist={p} onOpen={()=>setSelected(p.id)} onPlay={()=>playList(p)} onEdit={()=>editFromTile(p)} onDelete={()=>setDeleting(p)}/>)}
   </div>
   <h2 className="library-section-title">{t('Eklediğim şarkılar')}</h2>
   <div className="items-grid">{shown.map(card)}</div>
   <LoadMore hasMore={shown.length<displayed.length} count={shown.length} onMore={()=>setPagination({key:pageKey,limit:limit+PAGE})}/>
   {!displayed.length&&<p className="playlist-empty">{pageSearch?t('Aramaya uygun şarkı yok.'):t('Henüz şarkı eklemedin. “Yeni ekle” ile ilk şarkını ekleyebilirsin.')}</p>}
  </>}
  {!own&&!selected&&<>
   {loading&&<p role="status">{t('Şarkılar yükleniyor…')}</p>}
   {!loading&&lists.length>0&&<><h2 className="library-section-title">{t('Çalma listeleri')}</h2>
   <div className="playlist-row">{lists.map(p=><PlaylistTile key={p.id} playlist={p} onOpen={()=>setSelected(p.id)} onPlay={()=>playList(p)}/>)}</div></>}
   {!loading&&(displayed.length?<><h2 className="library-section-title">{t('Eklediği şarkılar')}</h2>
   <div className="items-grid">{shown.map(card)}</div>
   <LoadMore hasMore={shown.length<displayed.length} count={shown.length} onMore={()=>setPagination({key:pageKey,limit:limit+PAGE})}/></>:<p className="friend-empty">{query?t('Aramana uygun şarkı yok.'):t('Henüz şarkı eklememiş.')}</p>)}
  </>}
  {selected&&<>
   <button type="button" className="playlist-back" onClick={()=>setSelected(null)}><ArrowLeft aria-hidden="true"/>{t('Müziğe dön')}</button>
   {loading&&!current?<p role="status">{t('Liste yükleniyor…')}</p>:current&&<>
    <div className="playlist-header">
     <PlaylistCover playlist={current}/>
     <div className="playlist-header-info">
      <h2>{current.name}</h2>
      <small>{t('Çalma listesi')} · {tn(songs.length, '{n} şarkı', { n: songs.length })}</small>
      {current.description&&<p className="independent-playlist-description">{current.description}</p>}
     </div>
     <div className="playlist-header-actions">
      {songs.length>0&&<button type="button" className="btn-add" disabled={loading} onClick={()=>setPlaying({queue:songs})}><Play aria-hidden="true"/>{t('Dinle')}</button>}
      {own&&<PlaylistMenu playlist={current} disabled={busy||loading} onEdit={()=>openEditor(current)} onDelete={()=>setDeleting(current)}/>}
     </div>
    </div>
    {shown.length>0&&<ol className="playlist-songs">{shown.map(item=>{const active=playing?.item?.id===item.id;return <li key={item.id}>
     <button type="button" className="playlist-song" aria-label={(active?t('Çalıyor: '):t('Dinle: '))+item.title} onClick={()=>setPlaying({item})}>
      <span className="playlist-song-cover"><MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id}/><PlayPauseIcon playing={active}/></span>
      <span className="playlist-song-info"><strong>{item.title}</strong>{item.creator&&<small>{item.creator}</small>}</span>
      <Rating value={item.rating}/>
     </button>
     {own&&<ItemMenu item={{...item,category:'muzik'}} {...menuFor(item)}/>}
    </li>})}</ol>}
    <LoadMore hasMore={shown.length<displayed.length} count={shown.length} onMore={()=>setPagination({key:pageKey,limit:limit+PAGE})}/>
    {!songs.length&&!loading&&<div className="playlist-empty"><p>{t('Bu listede henüz şarkı yok.')}</p>{own&&<button type="button" className="btn-cancel" onClick={()=>{openEditor(current);setChoosingSongs(true)}}><Plus aria-hidden="true"/>{t('Şarkı ekle')}</button>}</div>}
   </>}
  </>}
  {editor&&<Dialog title={editor.id?t('Listeyi düzenle'):t('Çalma listesi oluştur')} busy={busy} onClose={closeEditor}>
   {error&&<p role="alert" className="auth-error">{error}</p>}
   {(!editor.id||current)&&<div className="playlist-cover-controls">
    <PlaylistCover playlist={editor.id?current:null} image={newCover?.url}/>
    <div className="playlist-cover-actions">
     <input ref={coverInput} hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={busy||loading} onChange={e=>{const file=e.target.files?.[0];e.target.value='';if(file)pickCover(file)}}/>
     <div className="playlist-cover-buttons">
      <button type="button" className="btn-cancel" disabled={busy||loading} onClick={()=>coverInput.current?.click()}><ImageUp aria-hidden="true"/>{(editor.id?current.has_cover:newCover)?t('Kapağı değiştir'):t('Kapak yükle')}</button>
      {!editor.id&&newCover&&<button type="button" className="btn-cancel playlist-danger-btn" disabled={busy} onClick={()=>setNewCover(null)}><Trash2 aria-hidden="true"/>{t('Kapağı kaldır')}</button>}
      {editor.id&&current.has_cover&&<button type="button" className="btn-cancel playlist-danger-btn" disabled={busy||loading} onClick={()=>act(()=>request('/api/collection/playlists/cover?id='+current.id+'&revision='+current.revision,undefined,{method:'DELETE'}))}><Trash2 aria-hidden="true"/>{t('Kapağı kaldır')}</button>}
     </div>
     <small>{t('JPG, PNG veya WebP, en fazla 5 MB')}</small>
    </div>
   </div>}
   <form className="add-form" onSubmit={save}>
    <label>{t('Liste adı')}<input required maxLength={100} value={name} disabled={busy||loading} onChange={e=>setName(e.target.value)}/></label>
    <label>{t('Açıklama')}<textarea maxLength={1000} rows={3} value={description} disabled={busy||loading} onChange={e=>setDescription(e.target.value)}/></label>
    <div className="modal-actions">
     <button type="button" className="btn-cancel" disabled={busy} onClick={closeEditor}>{t('Vazgeç')}</button>
     <button type="submit" className="btn-save" disabled={busy||loading}>{busy?t('Kaydediliyor…'):t('Kaydet')}</button>
    </div>
   </form>
   {editor.id&&current&&<div className="playlist-editor-extras">
    <div className="playlist-editor-section">
     <button type="button" className="playlist-section-toggle" disabled={busy||loading} aria-expanded={choosingSongs} onClick={()=>setChoosingSongs(v=>!v)}>
      <span><ListMusic aria-hidden="true"/>{t('Şarkıları düzenle')}{' '}<small>({songs.length})</small></span>
      <ChevronDown aria-hidden="true" className="password-toggle-icon"/>
     </button>
     {choosingSongs&&(allOwnSongs.length?<div className="playlist-song-picker">{allOwnSongs.map(item=><label key={item.id}><input type="checkbox" disabled={busy||loading} checked={songs.some(i=>String(i.id)===String(item.id))} onChange={e=>membership(e.target.checked?'add':'remove',item)}/><MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id}/><span className="playlist-song-info"><strong>{item.title}</strong>{item.creator&&<small>{item.creator}</small>}</span></label>)}</div>:<p className="playlist-picker-empty">{t('Koleksiyonunda henüz şarkı yok.')}</p>)}
    </div>
   </div>}
  </Dialog>}
  {deleting&&<DeleteConfirm playlist item={deleting} onCancel={()=>setDeleting(null)} onConfirm={async()=>{await write('delete',{id:deleting.id,revision:deleting.revision});setDeleting(null);setSelected(null);refresh()}}/>}
  {picker&&<Dialog title={t('Çalma listesine ekle')} busy={busy} onClose={()=>{setPicker(null);setPickerWarning('');setError('')}}>
   <div className="playlist-picker-dialog">
    <p className="playlist-picker-target"><strong>{picker.title}</strong>{picker.creator&&' · '+picker.creator}</p>
    {error&&<p role="alert" className="auth-error">{error}</p>}
    {pickerWarning&&<p role="alert" className="playlist-picker-warning">{pickerWarning}</p>}
    {lists.length>0?<div className="playlist-picker-list">{lists.map(p=>{
     const listItems=pickerSongs[p.id]
     const alreadyAdded=Boolean(listItems?.some(item=>String(item.id)===String(picker.id)))
     return <button type="button" className={'playlist-picker-item'+(alreadyAdded?' is-added':'')} disabled={busy||loading||!pickerReady} key={p.id} onClick={()=>{
      if(alreadyAdded){setPickerWarning(t('“{song}” zaten “{list}” çalma listesinde ekli.', { song: picker.title, list: p.name }));return}
      setPickerWarning('')
      const songTitle=picker.title,listName=p.name
      act(async()=>{await write('add',{id:p.id,revision:p.revision,item_id:String(picker.id)});setPicker(null);onNotice?.({text:t('“{song}”, “{list}” listesine eklendi.', { song: songTitle, list: listName })})})
     }}><PlaylistCover playlist={p}/><span className="playlist-text"><strong>{p.name}</strong><small>{summarizeSongs(listItems,p.song_count)}</small></span>{alreadyAdded?<span className="playlist-added-badge"><Check aria-hidden="true"/>{t('Eklendi')}</span>:<Plus aria-hidden="true" className="playlist-picker-plus"/>}</button>
    })}</div>:<div className="playlist-picker-empty"><p>{t('Önce bir çalma listesi oluştur.')}</p><button type="button" className="btn-cancel" onClick={()=>{setPicker(null);openEditor(null)}}><Plus aria-hidden="true"/>{t('Çalma listesi oluştur')}</button></div>}
   </div>
  </Dialog>}
  {playing&&<MusicPlayer {...playing} onClose={()=>setPlaying(null)} onSaved={item=>{onSaved?.(item);refresh()}}/>}
 </section>
}
