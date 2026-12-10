import '@fontsource-variable/fraunces'
import '@fontsource-variable/plus-jakarta-sans'
import '../styles/tokens.css'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './workspace.css'
import FriendsPanel from './FriendsPanel'
import WorkspaceIcon from './WorkspaceIcon'
import ImdbOverview from './ImdbOverview'
import '../index.css'
import FilterBar from '../components/FilterBar'
import { MonthlyActivity } from '../components/StatsBar'
import ItemNote from '../components/ItemNote'
import StarsDisplay from '../components/StarsDisplay'
import { TABS } from '../constants/tabs'
import { filterAndSortItems } from '../utils/filterSort'
import { fmtDate } from '../utils/format'
import { loadCollection, request, saveItem, saveCatalogItem, removeItem } from './client'
import ItemProgress, { ProgressDialog } from '../components/ItemProgress'
import ItemFormDialog from './ItemFormDialog'
import ItemMenu from './ItemMenu'
import DeleteConfirm from '../components/DeleteConfirm'
import './styles.css'
import tmdbLogo from '../../public/tmdb.svg?inline'
import ProfileDialog from './ProfileDialog'
import SocialDialog from './SocialDialog'
import useEngagement from './useEngagement'
import ItemEngagement from './ItemEngagement'
import NotificationsDialog from './NotificationsDialog'
import useNotificationCount from './useNotificationCount'
import MusicPlayer from './MusicPlayer'
import MusicLibrary from './MusicLibrary'
import Favorites from './Favorites'
import PolicyPage from './PolicyDialog'
import useSiteVisit from './useSiteVisit'
import { MusicCover } from './MusicSearch'

function CollectionApp() {
  const [user, setUser] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [page, setPage] = useState(() => workspacePage())
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  useEffect(() => {
    const sync = () => {
      setPage(workspacePage())
      window.scrollTo(0, 0)
      setMenuOpen(false)
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  async function logout() {
    try {
      const response = await fetch('/auth/logout', { method: 'POST' })
      if (!response.ok) throw new Error()
      location.replace('/auth')
    } catch {
      setLogoutError('Çıkış yapılamadı. Tekrar dene.')
    }
  }
  const [category, setCategory] = useState('kitap')
  const [search, setSearch] = useState('')
  const [topSearch, setTopSearch] = useState('')
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('tumu')
  const [sort, setSort] = useState('newest')
  const [editor, setEditor] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [notice, setNotice] = useState('')
  const [finishing, setFinishing] = useState(null)
  const [playing,setPlaying] = useState(null)
  const favoriteLock=useRef(false)
  const [favoriteBusy,setFavoriteBusy]=useState(false),[favoriteError,setFavoriteError]=useState('')
  async function favorite(item,enabled){
    if(favoriteLock.current)return false
    favoriteLock.current=true;setFavoriteBusy(true);setFavoriteError('')
    try{const data=await request('/api/collection/favorites/'+(enabled?'add':'remove'),undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item_id:String(item.id)})});setItems(previous=>previous.map(entry=>String(entry.id)===String(data.item.id)?data.item:entry));return true}
    catch(err){setFavoriteError(err.message);return false}
    finally{favoriteLock.current=false;setFavoriteBusy(false)}
  }
  const notifications = useNotificationCount(Boolean(user))
  useSiteVisit(user?.id)
  function reload() { setEditor(null); setDeleting(null); setAttempt(value => value + 1) }
  async function save(payload, existing, selected) {
    let saved
    if(payload.category==='muzik'&&(selected||['youtube','musicbrainz'].includes(existing?.source))){
      const data=await request('/api/collection/music/'+(existing?'edit':'add'),undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({note:payload.note,rating:payload.rating,...(existing?{item_id:String(existing.id),revision:existing.revision}:{source:selected.source,id:selected.id,release_id:selected.release_id})})});saved=data.item
    }else saved = selected ? await saveCatalogItem(payload, selected) : await saveItem(existing ? payload : { ...payload, emoji: TABS[payload.category].emoji }, existing)
    setItems(previous => existing ? previous.map(item => item.id === saved.id ? saved : item) : [saved, ...previous])
    if (!existing) { setSearch(''); setStatusFilter('tumu'); setSort('newest') }
    setNotice(existing ? 'Değişiklikler kaydedildi.' : 'İçerik koleksiyonuna eklendi.')
  }
  async function progress(id, patch, snapshot) {
    const saved = await saveItem(patch, snapshot || items.find(item => item.id === id))
    setItems(previous => previous.map(item => item.id === saved.id ? saved : item))
  }
  async function remove() {
    await removeItem(deleting)
    setItems(previous => previous.filter(item => item.id !== deleting.id))
    setNotice('İçerik silindi.')
  }
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(null); setItems([])
    async function load() {
      try {
        const session = await request('/auth/session', controller.signal)
        const { profile } = await request('/api/collection/profile', controller.signal)
        const collection = await loadCollection(controller.signal)
        if (controller.signal.aborted) return
        setUser({ ...session.user, ...profile }); setItems(collection)
      } catch (err) {
        if (!controller.signal.aborted) { setError(err); if (err.status === 401) setUser(null) }
      } finally { if (!controller.signal.aborted) setLoading(false) }
    }
    load()
    return () => controller.abort()
  }, [attempt])
  useEffect(() => {
    for (const suffix of ['', '-light', '-pale', '-glow']) document.documentElement.style.setProperty(`--active${suffix}`, `var(--${TABS[category].colorVar}${suffix})`)
  }, [category])
  const tab = TABS[category]
  const visible = filterAndSortItems(items, { category, search, statusFilter, sort })
  const engagement = useEngagement(visible)
  return <div className={'workspace independent-collection' + (friendsOpen ? ' workspace-with-friends' : '')}>
    {menuOpen && <button type="button" className="workspace-overlay" aria-label="Menüyü kapat" onClick={() => setMenuOpen(false)} />}
    <aside id="workspace-sidebar" className={'workspace-sidebar' + (menuOpen ? ' is-open' : '')}>
      <a className="workspace-brand" href="#ana-sayfa" onClick={() => setMenuOpen(false)}>koleksiyonum/</a>
      <nav aria-label="Ana menü">
        <a href="#ana-sayfa" aria-current={page === 'home' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="home" />Ana Sayfa</a>
        <a href="#koleksiyonum" aria-current={page === 'collection' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="books" />Koleksiyonum</a>
        {user && <>
          <a href="#kesfet" aria-current={page.startsWith('discover') ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="compass" />Keşfet</a>
          <a href="#imdb" aria-current={page === 'imdb' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="star" />IMDb</a>
          <a href="#profilim" aria-current={page === 'profile' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="profile" />Profilim</a>
          <a href="#bildirimlerim" aria-current={page === 'notifications' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="bell" />Bildirimlerim{notifications.count > 0 && <span className="notification-badge">{notifications.count}</span>}</a>
        </>}
      </nav>
      {user && <div className="workspace-account">
        <div className="workspace-identity">
          <span className="profile-avatar" aria-hidden="true">{user.has_photo ? <img src={'/api/collection/profile/photo?v=' + user.revision} alt="" /> : user.avatar_emoji || '📚'}</span>
          <div><strong>{user.display_name}</strong><small>@{user.username}</small></div>
        </div>
        <button type="button" onClick={logout}><WorkspaceIcon name="logout" />Çıkış yap</button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </div>}
    </aside>
    <header className="workspace-top">
      <button type="button" className="workspace-menu" aria-controls="workspace-sidebar" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}>☰ Menü</button>
      <strong>{user ? 'Hoş geldin, ' + user.display_name + '!' : 'Koleksiyonum'}</strong>
      {user && <div className="workspace-top-actions">
        <form role="search" onSubmit={event => {
          event.preventDefault()
          const query = topSearch.trim()
          const match = Object.keys(TABS).find(key => filterAndSortItems(items, { category: key, search: query, statusFilter: 'tumu', sort }).length)
          if (query && match) setCategory(match)
          setSearch(query)
          setStatusFilter('tumu')
          location.hash = 'koleksiyonum'
        }}>
          <input type="search" aria-label="Koleksiyonunda ara" placeholder="Koleksiyonunda ara…" value={topSearch} onChange={event => setTopSearch(event.target.value)} />
          {topSearch && <button type="button" className="workspace-search-clear" aria-label="Aramayı temizle" onClick={event => {
            setTopSearch('')
            setSearch('')
            event.currentTarget.form?.querySelector('input')?.focus()
          }}><WorkspaceIcon name="close" /></button>}
          <button type="submit" aria-label="Ara">⌕</button>
        </form>
        <button type="button" aria-expanded={friendsOpen} aria-controls={friendsOpen ? 'workspace-friends' : undefined} onClick={() => setFriendsOpen(value => !value)}><WorkspaceIcon name="friends" /> Arkadaşlar</button>
        <button type="button" aria-label="Bildirimlerim" onClick={() => { location.hash = 'bildirimlerim' }}><WorkspaceIcon name="bell" />{notifications.count > 0 && <span className="notification-badge">{notifications.count}</span>}</button>
      </div>}
    </header>
    <main className="workspace-content">
    {page !== 'home' && page !== 'collection' && page !== 'imdb' && page !== 'privacy' && !user && <div className="workspace-subpage">
      {loading ? <p role="status">Yükleniyor…</p> : error?.status === 401 ? <a href="/auth">Giriş yap</a> : <button type="button" onClick={reload}>Tekrar dene</button>}
    </div>}
    {page === 'imdb' && (user ? <ImdbOverview items={items} user={user} /> : <section className="workspace-home"><h1>IMDb</h1>{loading ? <p>Yükleniyor…</p> : <a href="/auth">Giriş yap</a>}</section>)}
    {page === 'home' && <section className="workspace-home" aria-label="Ana Sayfa">
      {loading ? <p role="status">Koleksiyon yükleniyor…</p> : error ? <p role="alert">
        {error.status === 401 ? <a href="/auth">Giriş yap</a> : <button type="button" onClick={reload}>Tekrar dene</button>}
      </p> : <HomeOverview items={items} onOpen={item => {
        setCategory(item.category)
        setStatusFilter('tumu')
        setSearch(item.title)
        location.hash = 'koleksiyonum'
      }} />}
      {user && !loading && !error && <Favorites items={items} onItemSaved={saved => setItems(previous => previous.map(item => String(item.id) === String(saved.id) ? saved : item))} onFavorite={favorite} busy={favoriteBusy} error={favoriteError} />}
      {!loading && !error && <MonthlyActivity collectionItems={items.filter(item => item.category !== 'muzik')} />}
    </section>}
    <section className="workspace-library" hidden={page !== 'collection'} aria-label="Koleksiyonum">
    <div className="tabs">{Object.entries(TABS).map(([key, value]) => <button type="button" key={key} className={'tab-btn' + (category === key ? ' active' : '')} aria-pressed={category === key} onClick={() => { setCategory(key); setStatusFilter('tumu') }}>{value.label}</button>)}</div>
    <div className="main">
    {loading ? <p role="status">Koleksiyon yükleniyor…</p> : error ? <div role="alert"><p>{error.message}</p>{error.status === 401 ? <a href="/auth">Giriş yap</a> : <button type="button" onClick={() => setAttempt(value => value + 1)}>Tekrar dene</button>}</div> : <>
      {category==='muzik'?<MusicLibrary ownItems={items} onFavorite={favorite} favoriteBusy={favoriteBusy} onNew={()=>setEditor({category:'muzik',item:null})} onEdit={item=>setEditor({category:'muzik',item})} onDelete={setDeleting} onSaved={saved=>setItems(previous=>previous.map(item=>String(item.id)===String(saved.id)?saved:item))}/>:<>
      <p role="status">{notice}</p>
      <dl className="workspace-status-counts">
        {[['tumu', 'Toplam'], ...Object.entries(tab.statusLabels)].map(([status, label]) => <div key={status}>
          <dt>{label}</dt><dd>{items.filter(item => item.category === category && (status === 'tumu' || item.status === status)).length}</dd>
        </div>)}
      </dl>
      <div className="add-item-toolbar collection-toolbar"><button type="button" className="btn-add" onClick={() => setEditor({ category, item: null })}>+ Yeni ekle</button></div>
      <FilterBar category={category} search={search} onSearchChange={setSearch} statusFilter={statusFilter} onStatusFilterChange={setStatusFilter} sort={sort} onSortChange={setSort} />
      <div className="items-grid">{visible.map(item => <article className="item-card" key={item.id}>
        <ItemMenu item={item} onFavorite={favorite} favoriteBusy={favoriteBusy} onFinish={() => setFinishing(item)} onEdit={() => setEditor({ category: item.category, item })} onDelete={() => setDeleting(item)} />
        {category==='muzik'?<MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id}/>: /^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(item.poster_path || '') ? <div className="item-cover"><img src={`https://image.tmdb.org/t/p/w185${item.poster_path}`} alt={`${item.title} afişi`} loading="lazy" /></div> : <div className="item-emoji" aria-hidden="true">{item.emoji || tab.emoji}</div>}
        <div className="item-body">
          <div className="item-heading">
            <h3 className="item-title">{item.title}</h3>
            {(item.creator || item.year) && <p className="item-meta">{[item.creator, item.year].filter(Boolean).join(' · ')}</p>}
            <StarsDisplay rating={item.rating} />
          </div>
          {(item.start_date || item.end_date) && <div className="item-dates">
            {item.start_date && <span>📅 {fmtDate(item.start_date)}</span>}
            {item.end_date && <span>🏁 {fmtDate(item.end_date)}</span>}
          </div>}
          {item.note && <ItemNote note={item.note} />}
          {category !== 'muzik' && <ItemProgress item={item} isOwner onSave={(id, patch) => progress(id, patch, item)} />}
          {category==='muzik'&&<button type="button" className="btn-cancel" onClick={()=>setPlaying(item)}>▶ Dinle</button>}
          <ItemEngagement itemId={item.id} summary={engagement.values[item.id]} error={engagement.error} onRetry={engagement.reload} />
        </div>
        <div className="item-actions"><span className={'status-badge ' + item.status}>{tab.statusLabels[item.status]}</span></div>
      </article>)}</div>
      {!visible.length && <div className="empty">
        <div className="empty-icon" aria-hidden="true">{search || statusFilter !== 'tumu' ? '🔎' : tab.emoji}</div>
        <h3>{search || statusFilter !== 'tumu' ? 'Eşleşen içerik bulunamadı' : 'Koleksiyon boş'}</h3>
        {search || statusFilter !== 'tumu'
          ? <button type="button" className="btn-cancel empty-clear-filters" onClick={() => { setSearch(''); setStatusFilter('tumu') }}>Filtreleri temizle</button>
          : <p>İlk içeriğini eklemek için Yeni ekle düğmesini kullan.</p>}
      </div>}
      </>}
    </>}
    </div>
    </section>
    {editor && <ItemFormDialog category={editor.category} item={editor.item} onClose={() => setEditor(null)} onSave={save} onReload={reload} />}
    {deleting && <DeleteConfirm item={deleting} onCancel={() => setDeleting(null)} onConfirm={remove} />}
{page === 'profile' && user && <ProfileDialog onSaved={profile => setUser(previous => ({ ...previous, ...profile }))} />}
{page.startsWith('discover') && user && <SocialDialog key={page} initialTarget={page.includes('/') ? { id: page.split('/')[1] } : null} />}
    {playing&&<MusicPlayer item={playing} onClose={()=>setPlaying(null)} onSaved={saved=>setItems(previous=>previous.map(item=>item.id===saved.id?saved:item))}/>}
{page === 'notifications' && user && <NotificationsDialog counts={notifications.counts} onRead={notifications.refresh} onFriend={openFriend} />}
    {finishing && <ProgressDialog item={finishing} finish onClose={() => setFinishing(null)} onSave={(id, patch) => progress(id, patch, finishing)} />}
    {page === 'privacy' && <PolicyPage />}
    {page === 'home' && <footer className="app-footer workspace-footer"><div className="workspace-footer-links"><span className="workspace-footer-brand">© 2026 Koleksiyonum</span><details className="app-footer-credits"><summary>Kaynaklar</summary><div className="workspace-source-panel"><a href="https://www.themoviedb.org" target="_blank" rel="noreferrer"><img src={tmdbLogo} alt="TMDB" width="80" height="32" /></a><p>Film ve dizi bilgileri TMDB’den sağlanır.</p><p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p><p>Müzik bilgileri: <a href="https://musicbrainz.org" target="_blank" rel="noreferrer">MusicBrainz</a>. Kapaklar: <a href="https://coverartarchive.org" target="_blank" rel="noreferrer">Cover Art Archive</a>. Video araması ve oynatma: YouTube.</p></div></details></div><a className="workspace-footer-policy" href="#gizlilik-politikasi">Gizlilik politikası</a></footer>}
  </main>
  {friendsOpen && user && <FriendsPanel onClose={() => setFriendsOpen(false)} onFriend={person => { setFriendsOpen(false); openFriend(person) }} />}
  </div>
}

function openFriend(person) {
  location.hash = person?.id ? 'kesfet/' + person.id : 'kesfet'
}

function workspacePage() {
  if (location.hash === '#koleksiyonum') return 'collection'
  if (location.hash === '#kesfet') return 'discover'
  if (/^#kesfet\/[0-9a-f-]{36}$/i.test(location.hash)) return 'discover/' + location.hash.slice(8)
  if (location.hash === '#profilim') return 'profile'
  if (location.hash === '#bildirimlerim') return 'notifications'
  if (location.hash === '#imdb') return 'imdb'
  if (location.hash === '#gizlilik-politikasi') return 'privacy'
  return 'home'
}

function HomeOverview({ items, onOpen }) {
  const latest = [...items].sort((a, b) => new Date(b.added_at || 0) - new Date(a.added_at || 0))
  const continuing = latest.filter(item => item.status === 'devam' && item.category !== 'muzik').slice(0, 2)
  const summary = [
    ['Toplam içerik', items.length],
    ...Object.entries(TABS).map(([category, tab]) => [
      tab.label, items.filter(item => item.category === category).length,
    ]),
  ]
  return <>
    <h2 className="workspace-continue-title">Kaldığın yerden devam et</h2>
    <div className="workspace-continue">
      {continuing.map(item => <button type="button" key={item.id} onClick={() => onOpen(item)}>
        <span className="workspace-cover" aria-hidden="true">
          {/^(\/)[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(item.poster_path || '')
            ? <img src={'https://image.tmdb.org/t/p/w185' + item.poster_path} alt="" />
            : <span className="workspace-cover-title">{item.title}</span>}
        </span>
        <span className="workspace-continue-detail">
          <small>{TABS[item.category]?.statusLabels[item.status]}</small>
          <strong>{item.title}</strong>
          <span>{item.creator}</span>
        </span>
      </button>)}
      {!continuing.length && <p>Devam eden içerik bulunmuyor.</p>}
    </div>
    <h2>Koleksiyon özeti</h2>
    <dl className="workspace-summary">
      {summary.map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}
    </dl>
    <h2>Son eklenenler</h2>
    <div className="workspace-recent">
      {latest.slice(0, 5).map(item => <button type="button" key={item.id} onClick={() => onOpen(item)}>
        <strong>{item.title}</strong><span>{item.creator}</span>
        {item.rating != null && <span>★ {item.rating}/10</span>}
        {item.category !== 'muzik' && <span>{TABS[item.category]?.statusLabels[item.status]}</span>}
      </button>)}
      {!latest.length && <p>Henüz içerik eklenmedi.</p>}
    </div>
  </>
}

createRoot(document.getElementById('root')).render(<CollectionApp />)
