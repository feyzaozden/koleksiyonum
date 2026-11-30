import { useEffect, useRef, useState } from 'react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import useEngagement from './useEngagement'
import ItemEngagement from './ItemEngagement'
import MusicPlayer from './MusicPlayer'
import MusicLibrary from './MusicLibrary'
import Favorites from './Favorites'

const labels = { accepted:'Arkadaşsınız', incoming:'Gelen istek', outgoing:'İstek bekliyor', none:'Arkadaş ekle' }
const api = (operation, data, signal) => request('/api/collection/social/' + operation + '?' + new URLSearchParams(data), signal)
export default function SocialDialog({ onClose, initialTarget=null }) {
  const dialog = useRef(null), locked = useRef(false)
  const [mode,setMode] = useState('connections'), [query,setQuery] = useState(''), [people,setPeople] = useState([])
  const [page,setPage] = useState(0), [attempt,setAttempt] = useState(0), [busy,setBusy] = useState(false)
  const [loading,setLoading] = useState(false), [error,setError] = useState(''), [target,setTarget] = useState(initialTarget)
  const [profile,setProfile] = useState(null), [items,setItems] = useState([]), [itemPage,setItemPage] = useState(0)
  const [menu,setMenu] = useState(null), [confirm,setConfirm] = useState(null)
  const engagement = useEngagement(items)
  const [playing,setPlaying]=useState(null)
  useEffect(() => {
    const element = dialog.current, opener = document.activeElement, overflow = document.body.style.overflow
    element.showModal(); document.body.style.overflow = 'hidden'
    return () => { element.close(); document.body.style.overflow = overflow; if (opener?.isConnected) opener.focus({preventScroll:true}) }
  }, [])
  useEffect(() => {
    const close = event => { if (!event.target.closest('.social-actions')) setMenu(null) }
    document.addEventListener('pointerdown',close)
    return () => document.removeEventListener('pointerdown',close)
  }, [])
  useEffect(() => {
    if (target) return
    const controller = new AbortController()
    setError(''); setPeople([]); setMenu(null)
    if (mode === 'search' && query.trim().length < 2) { setLoading(false); return () => controller.abort() }
    setLoading(true)
    const timer = setTimeout(() => {
      api(mode,{...(mode === 'search' ? {q:query.trim()} : {}),offset:page*30},controller.signal)
        .then(data => { if (!controller.signal.aborted) setPeople(data.people) })
        .catch(err => { if (!controller.signal.aborted) setError(err.message) })
        .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    },mode === 'search' ? 350 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [mode,query,page,attempt,target])
  useEffect(() => {
    if (!target) return
    const controller = new AbortController()
    setLoading(true); setError(''); setProfile(null); setItems([])
    async function load() {
      try {
        const value = await api('profile',{user_id:target.id},controller.signal)
        const contents = value.can_view ? await api('items',{user_id:target.id,offset:itemPage*30},controller.signal) : {items:[]}
        if (!controller.signal.aborted) { setProfile(value); setItems(contents.items) }
      } catch (err) { if (!controller.signal.aborted) setError(err.message) }
      finally { if (!controller.signal.aborted) setLoading(false) }
    }
    load(); return () => controller.abort()
  }, [target,itemPage,attempt])
  async function act(operation, person) {
    if (locked.current) return
    locked.current = true; setBusy(true); setError(''); setMenu(null)
    try {
      await request('/api/collection/social/'+operation,undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({user_id:person.id})})
      setConfirm(null); setAttempt(value => value+1)
    } catch (err) { setError(err.message) }
    finally { locked.current = false; setBusy(false) }
  }
  return <dialog ref={dialog} className="add-item-dialog social-dialog" aria-labelledby="social-title" onCancel={event => { event.preventDefault(); if (menu) setMenu(null); else if (confirm) setConfirm(null); else if (!locked.current) onClose() }}>
    <div className="add-item-dialog-heading"><h2 id="social-title">{target ? 'Profil' : 'Keşfet ve arkadaşlar'}</h2><button type="button" disabled={busy} onClick={onClose} aria-label="Kapat">×</button></div>
    {target ? <button type="button" className="btn-cancel" onClick={() => {setTarget(null);setItemPage(0)}}>← Kişilere dön</button> : <>
      <div className="social-tabs"><button type="button" aria-pressed={mode==='connections'} onClick={() => {setMode('connections');setPage(0)}}>Arkadaşlar ve istekler</button><button type="button" aria-pressed={mode==='search'} onClick={() => {setMode('search');setPage(0)}}>Kullanıcı ara</button></div>
      {mode==='search' && <label>Kullanıcı adı<input type="search" value={query} maxLength={30} placeholder="En az 2 karakter" onChange={event => {setQuery(event.target.value);setPage(0)}} /></label>}
    </>}
    {error && <p role="alert">{error} <button type="button" disabled={busy} onClick={() => setAttempt(value => value+1)}>Tekrar dene</button></p>}
    {loading && <p role="status">Yükleniyor…</p>}
    {!target && !loading && <><ul className="social-people">{people.map(person => <li key={person.id}>
      <button type="button" className="social-person" disabled={busy} onClick={() => {setTarget(person);setItemPage(0)}}><strong>{person.display_name}</strong><span>@{person.username}</span></button>
      <div className="social-actions" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null) }}><button type="button" disabled={busy || ['accepted','outgoing'].includes(person.relationship)} onClick={() => act(person.relationship==='incoming'?'accept':'request',person)}>{person.relationship==='incoming'?'İsteği kabul et':labels[person.relationship]}</button>
        {person.relationship!=='none' && <><button type="button" disabled={busy} aria-label="Arkadaşlık seçenekleri" aria-expanded={menu===person.id} onClick={() => setMenu(menu===person.id?null:person.id)}>⋯</button>{menu===person.id && <div className="social-menu"><button type="button" onClick={() => {setConfirm(person);setMenu(null)}}>{person.relationship==='accepted'?'Arkadaşlıktan çıkar':person.relationship==='incoming'?'İsteği reddet':'İsteği geri çek'}</button></div>}</>}
      </div>
    </li>)}</ul>{!people.length && !error && <p>{mode==='search' && query.trim().length<2?'Kullanıcı adı yazarak ara.':'Henüz kişi bulunmuyor.'}</p>}
      <div className="social-pagination"><button type="button" disabled={page===0||busy} onClick={() => setPage(value=>value-1)}>Önceki</button><button type="button" disabled={people.length<30||busy} onClick={() => setPage(value=>value+1)}>Sonraki</button></div>
    </>}
    {target && profile && !loading && <>
      <div className="profile-hero">{profile.has_photo && <img className="independent-avatar" src={'/api/collection/social/photo?user_id='+profile.id} alt="Profil fotoğrafı" />}<div><h3>{profile.display_name}</h3><p>@{profile.username}</p>{profile.bio && <p style={{whiteSpace:'pre-wrap'}}>{profile.bio}</p>}</div></div>
      {!profile.can_view ? <p>Bu hesap gizli. İçerikleri görmek için arkadaş olmalısın.</p> : <><Favorites key={'favorites-'+profile.id} userId={profile.id}/><MusicLibrary key={profile.id} userId={profile.id}/><div className="social-items">{items.filter(item => item.category !== 'muzik').map(item => <article key={item.id}>
        {/^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(item.poster_path||'') && <img src={'https://image.tmdb.org/t/p/w185'+item.poster_path} alt="" loading="lazy" />}
        <div className="social-item-body"><small>{TABS[item.category]?.label}</small><h4>{item.title}</h4><p>{[item.creator,item.year].filter(Boolean).join(' · ')}</p>{item.rating && <p>★ {item.rating}/10</p>}{item.note && <p style={{whiteSpace:'pre-wrap'}}>{item.note}</p>}{item.category==='muzik'&&<button type="button" className="btn-cancel" onClick={()=>setPlaying(item)}>▶ Dinle</button>}<ItemEngagement itemId={item.id} summary={engagement.values[item.id]} error={engagement.error} onRetry={engagement.reload} /></div>
      </article>)}</div>{!items.length && <p>Henüz içerik yok.</p>}<div className="social-pagination"><button type="button" disabled={!itemPage} onClick={() => setItemPage(value=>value-1)}>Önceki</button><button type="button" disabled={items.length<30} onClick={() => setItemPage(value=>value+1)}>Sonraki</button></div></>}
    </>}
    {confirm && <div role="group" aria-label="Arkadaşlık işlemini onayla"><p>@{confirm.username}: {confirm.relationship==='accepted'?'Arkadaşlığı kaldırmak':confirm.relationship==='incoming'?'İsteği reddetmek':'İsteği geri çekmek'} istiyor musun?</p><button type="button" disabled={busy} onClick={() => setConfirm(null)}>Vazgeç</button><button type="button" disabled={busy} onClick={() => act('remove',confirm)}>Onayla</button></div>}
    {playing&&<MusicPlayer item={playing} onClose={()=>setPlaying(null)}/>}
  </dialog>
}
