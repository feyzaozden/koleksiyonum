import { useEffect, useRef, useState } from 'react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import useEngagement from './useEngagement'
import ItemEngagement from './ItemEngagement'
import MusicPlayer from './MusicPlayer'
import MusicLibrary from './MusicLibrary'
import Favorites from './Favorites'
import WorkspaceIcon from './WorkspaceIcon'

const labels = { accepted:'Arkadaşsınız', incoming:'Gelen istek', outgoing:'İstek bekliyor', none:'Arkadaş ekle' }
const api = (operation, data, signal) => request('/api/collection/social/' + operation + '?' + new URLSearchParams(data), signal)
export default function SocialDialog({ initialTarget=null }) {
  const locked = useRef(false)
  const [mode,setMode] = useState('friends'), [query,setQuery] = useState(''), [people,setPeople] = useState([])
  const [hasMore,setHasMore] = useState(false)
  const searching = query.trim().length >= 2
  const [page,setPage] = useState(0), [attempt,setAttempt] = useState(0), [busy,setBusy] = useState(false)
  const [loading,setLoading] = useState(false), [error,setError] = useState(''), [target,setTarget] = useState(initialTarget)
  const [profile,setProfile] = useState(null), [items,setItems] = useState([]), [itemPage,setItemPage] = useState(0)
  const [menu,setMenu] = useState(null), [confirm,setConfirm] = useState(null)
  const engagement = useEngagement(items)
  const [playing,setPlaying]=useState(null)
  useEffect(() => {
    const close = event => { if (!event.target.closest('.social-actions')) setMenu(null) }
    document.addEventListener('pointerdown',close)
    return () => document.removeEventListener('pointerdown',close)
  }, [])
  useEffect(() => {
    if (target) return
    const controller = new AbortController()
    setError(''); setPeople([]); setMenu(null)
    setLoading(true)
    async function loadPeople() {
      if (searching) {
        const data = await api('search', { q:query.trim(), offset:page*30 }, controller.signal)
        return { rows:data.people, more:data.people.length === 30 }
      }
      const matches = []
      for (let offset = 0; matches.length <= (page + 1) * 30; offset += 30) {
        const data = await api('connections', { offset }, controller.signal)
        matches.push(...data.people.filter(person => mode === 'friends' ? person.relationship === 'accepted' : ['incoming','outgoing'].includes(person.relationship)))
        if (data.people.length < 30) break
      }
      return { rows:matches.slice(page*30,(page+1)*30), more:matches.length > (page+1)*30 }
    }
    const timer = setTimeout(() => {
      loadPeople()
        .then(({rows,more}) => { if (!controller.signal.aborted) { setPeople(rows); setHasMore(more) } })
        .catch(err => { if (!controller.signal.aborted) setError(err.message) })
        .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    },searching ? 350 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [mode,query,page,attempt,target,searching])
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
  return <section className="workspace-subpage social-dialog workspace-discover" aria-label={target ? 'Profil' : 'Keşfet'}>
    {target ? <button type="button" className="btn-cancel" onClick={() => {setTarget(null);setItemPage(0)}}>← Kişilere dön</button> : <>
      <div className="social-tabs" role="group" aria-label="Kişi listeleri">
        {[['friends','Arkadaşlar'],['requests','İstekler']].map(([key,label]) => <button key={key} type="button" aria-pressed={!searching && mode===key} onClick={() => {setMode(key);setQuery('');setPage(0)}}>{label}</button>)}
      </div>
      <div className="discover-search" role="search">
        <input type="search" aria-label="Kullanıcı ara" value={query} maxLength={30} placeholder="Kullanıcı ara…" onChange={event => {setQuery(event.target.value);setPage(0)}} />
        {query && <button type="button" aria-label="Aramayı temizle" onClick={() => {setQuery('');setPage(0)}}><WorkspaceIcon name="close" /></button>}
      </div>
    </>}
    {error && <p role="alert">{error} <button type="button" disabled={busy} onClick={() => setAttempt(value => value+1)}>Tekrar dene</button></p>}
    {loading && <p role="status">Yükleniyor…</p>}
    {!target && !loading && <><ul className="social-people">{people.map(person => <li key={person.id}>
      <button type="button" className="social-person" disabled={busy} onClick={() => {setTarget(person);setItemPage(0)}}>
        <span className="discover-avatar" aria-hidden="true">
          {(person.display_name || person.username || '?').slice(0,1).toLocaleUpperCase('tr')}
          <img src={'/api/collection/social/photo?user_id='+encodeURIComponent(person.id)} alt="" loading="lazy" onError={event => {event.currentTarget.hidden=true}} />
        </span>
        <span className="discover-identity"><strong>{person.display_name || person.username}</strong><span>@{person.username}</span></span>
      </button>
      <div className="social-actions" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setMenu(null) }}><button type="button" disabled={busy || ['accepted','outgoing'].includes(person.relationship)} onClick={() => act(person.relationship==='incoming'?'accept':'request',person)}>{person.relationship==='incoming'?'İsteği kabul et':labels[person.relationship]}</button>
        {person.relationship!=='none' && <>
          <button className="discover-more" type="button" disabled={busy} aria-label="Arkadaşlık seçenekleri" aria-expanded={menu===person.id} onClick={() => setMenu(menu===person.id?null:person.id)}>⋯</button>
          {menu===person.id && <div className="social-menu"><button type="button" className="discover-remove" onClick={() => {setConfirm(person);setMenu(null)}}>{person.relationship==='accepted'?'Arkadaşlıktan çıkar':person.relationship==='incoming'?'İsteği reddet':'İsteği geri çek'}</button></div>}
        </>}
      </div>
    </li>)}</ul>{!people.length && !error && <p className="discover-empty">{searching ? 'Eşleşen kullanıcı bulunamadı.' : mode==='friends' ? 'Henüz arkadaşın yok.' : 'Bekleyen arkadaşlık isteği yok.'}</p>}
      {(page > 0 || hasMore) && <div className="social-pagination"><button type="button" disabled={page===0||busy} onClick={() => setPage(value=>value-1)}>Önceki</button><button type="button" disabled={!hasMore||busy} onClick={() => setPage(value=>value+1)}>Sonraki</button></div>}
    </>}
    {target && profile && !loading && <>
      <div className="profile-hero">{profile.has_photo && <img className="independent-avatar" src={'/api/collection/social/photo?user_id='+profile.id} alt="Profil fotoğrafı" />}<div><h3>{profile.display_name}</h3><p>@{profile.username}</p>{profile.bio && <p style={{whiteSpace:'pre-wrap'}}>{profile.bio}</p>}</div></div>
      {!profile.can_view ? <p>Bu hesap gizli. İçerikleri görmek için arkadaş olmalısın.</p> : <><Favorites key={'favorites-'+profile.id} userId={profile.id}/><MusicLibrary key={profile.id} userId={profile.id}/><div className="social-items">{items.filter(item => item.category !== 'muzik').map(item => <article key={item.id}>
        {/^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(item.poster_path||'') && <img src={'https://image.tmdb.org/t/p/w185'+item.poster_path} alt="" loading="lazy" />}
        <div className="social-item-body"><small>{TABS[item.category]?.label}</small><h4>{item.title}</h4><p>{[item.creator,item.year].filter(Boolean).join(' · ')}</p>{item.rating && <p>★ {item.rating}/10</p>}{item.note && <p style={{whiteSpace:'pre-wrap'}}>{item.note}</p>}{item.category==='muzik'&&<button type="button" className="btn-cancel" onClick={()=>setPlaying(item)}>▶ Dinle</button>}<ItemEngagement itemId={item.id} summary={engagement.values[item.id]} error={engagement.error} onRetry={engagement.reload} /></div>
      </article>)}</div>{!items.length && <p>Henüz içerik yok.</p>}<div className="social-pagination"><button type="button" disabled={!itemPage} onClick={() => setItemPage(value=>value-1)}>Önceki</button><button type="button" disabled={items.length<30} onClick={() => setItemPage(value=>value+1)}>Sonraki</button></div></>}
    </>}
    {confirm && <div className="discover-confirm" role="group" aria-label="Arkadaşlık işlemini onayla"><p>@{confirm.username}: {confirm.relationship==='accepted'?'Arkadaşlığı kaldırmak':confirm.relationship==='incoming'?'İsteği reddetmek':'İsteği geri çekmek'} istiyor musun?</p><button type="button" className="btn-cancel" disabled={busy} onClick={() => setConfirm(null)}>Vazgeç</button><button type="button" className="discover-remove" disabled={busy} onClick={() => act('remove',confirm)}>Onayla</button></div>}
    {playing&&<MusicPlayer item={playing} onClose={()=>setPlaying(null)}/>}
  </section>
}
