import '@fontsource-variable/onest'
import '../styles/index.css'
import '../utils/theme'
import '../i18n/validation'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import FriendsPanel from './FriendsPanel'
import WorkspaceIcon from './WorkspaceIcon'
import ImdbOverview from './ImdbOverview'
import FilterBar from '../components/FilterBar'
import { MonthlyActivity } from '../components/StatsBar'
import { FriendsTile, RecentCarousel } from './HomeOverview'
import UpNext from './UpNext'
import CollectionCard from '../components/CollectionCard'
import { TABS } from '../constants/tabs'
import { filterAndSortItems } from '../utils/filterSort'
import { Avatar, LoadMore, Toast } from '../components/ui'
import { ArrowLeft, ChevronDown, LogOut, Search, SearchX, X } from 'lucide-react'
import { focusCard } from '../utils/focusCard'
import { loadCollection, request, saveItem, saveCatalogItem, removeItem, linkCatalogItem, setBookCover } from './client'
import { ProgressDialog } from '../components/ItemProgress'
import ItemFormDialog from './ItemFormDialog'
import DeleteConfirm from '../components/DeleteConfirm'
import tmdbLogo from '../../public/assets/tmdb.svg?inline'
import ProfileDialog from './ProfileDialog'
import SocialDialog from './SocialDialog'
import FriendProfile from './FriendProfile'
import useEngagement from './useEngagement'
import NotificationsDialog from './NotificationsDialog'
import useNotificationCount from './useNotificationCount'
import MusicPlayer from './MusicPlayer'
import MusicLibrary from './MusicLibrary'
import Favorites from './Favorites'
import { MenuCloseIcon } from '../components/AnimatedIcons'
import PolicyPage from './PolicyDialog'
import useSiteVisit from './useSiteVisit'
import { LetterCard, LetterDialog } from './Letter'
import { readLetter, writeLetter } from './letterClient'
import YearSummaryHost from '../yearSummary/YearSummaryHost'
import { lang, t } from '../i18n/index.js'

function CollectionApp() {
  const [user, setUser] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [page, setPage] = useState(() => workspacePage())
  // #koleksiyonum/<id>[/yorumlar]: Koleksiyonum'da o içeriği bul, vurgula; istenirse yorumlarını aç.
  const [ownFocus, setOwnFocus] = useState(() => collectionFocus())
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const [profileTitle, setProfileTitle] = useState(t('Profil'))
  // Uygulama içinde sayfa değiştiyse profildeki geri butonu bir önceki ekrana döner.
  const moved = useRef(false)
  useEffect(() => {
    const sync = () => {
      moved.current = true
      setPage(workspacePage())
      setOwnFocus(collectionFocus())
      window.scrollTo(0, 0)
      setMenuOpen(false)
      setFriendsOpen(false)
      setNotificationsOpen(location.hash === '#bildirimlerim')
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
      setLogoutError(t('Çıkış yapılamadı. Tekrar dene.'))
    }
  }
  const [category, setCategory] = useState('kitap')
  const [search, setSearch] = useState('')
  const [topSearch, setTopSearch] = useState('')
  const [friendsOpen, setFriendsOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(() => location.hash === '#bildirimlerim')
  const [statusFilter, setStatusFilter] = useState('tumu')
  const [sort, setSort] = useState('added_newest')
  const [pagination, setPagination] = useState({ key: '', limit: PAGE })
  const [editor, setEditor] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [finishing, setFinishing] = useState(null)
  const [updating, setUpdating] = useState(null)
  const [playing,setPlaying] = useState(null)
  const favoriteLock=useRef(false)
  const [favoriteBusy,setFavoriteBusy]=useState(false),[notice,setNotice]=useState(null),[listOpen,setListOpen]=useState(false),musicLibrary=useRef(null)
  // Sonuç bulunulan ekranda kısa bildirimle söylenir. Favori seçme penceresi (quiet) hatayı kendi içinde gösterir.
  async function favorite(item,enabled,quiet=false){
    if(favoriteLock.current)return {ok:false,message:''}
    favoriteLock.current=true;setFavoriteBusy(true);setNotice(null)
    try{const data=await request('/api/collection/favorites/'+(enabled?'add':'remove'),undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({item_id:String(item.id)})});setItems(previous=>previous.map(entry=>String(entry.id)===String(data.item.id)?data.item:entry));setNotice({text:t(enabled?'“{title}” favorilerine eklendi.':'“{title}” favorilerinden çıkarıldı.',{title:item.title}),heart:enabled});return {ok:true}}
    catch(err){if(!quiet)setNotice({text:err.message,error:true});return {ok:false,message:err.message}}
    finally{favoriteLock.current=false;setFavoriteBusy(false)}
  }
  const notifications = useNotificationCount(Boolean(user))
  // Aylık mektup: Ana sayfadaki zarf son mektubu gösterir; zilden de aynı pencere açılır.
  const [latestLetter, setLatestLetter] = useState(null), [letterView, setLetterView] = useState(null)
  useEffect(() => {
    if (!user?.id) { setLatestLetter(null); return }
    const controller = new AbortController()
    readLetter('latest', {}, controller.signal).then(data => { if (!controller.signal.aborted) setLatestLetter(data.letter) }).catch(() => {})
    // Mektup e-postası seçilen dilde gitsin: tarayıcıdaki dil seçimi sunucuya da yazılır.
    readLetter('settings', {}, controller.signal).then(data => { if (!controller.signal.aborted && data.lang !== lang) return writeLetter('settings-save', { lang }) }).catch(() => {})
    return () => controller.abort()
  }, [user?.id])
  const openLetter = id => readLetter('get', { id }).then(data => setLetterView(data.letter)).catch(() => {})
  useSiteVisit(user?.id)
  // Gün gün izlenen dizi bölümleri (Aylık etkinlik). İçerikler değişince yeniden okunur; okunamazsa takvim eskisi gibi çalışır.
  const [watchLog, setWatchLog] = useState([])
  useEffect(() => {
    if (!user?.id || loading || page !== 'home') return
    const controller = new AbortController()
    request('/api/collection/watch-log', controller.signal).then(data => { if (!controller.signal.aborted) setWatchLog(data.days) }).catch(() => {})
    return () => controller.abort()
  }, [user?.id, loading, page, items])
  function reload() { setEditor(null); setDeleting(null); setAttempt(value => value + 1) }
  // cover: kitap formunda seçilen Open Library kapak numarası (null = kapak yok, undefined = dokunulmadı).
  async function save(payload, existing, selected, cover) {
    let saved
    const keep = value => setItems(previous => previous.some(item => item.id === value.id) ? previous.map(item => item.id === value.id ? value : item) : [value, ...previous])
    if(payload.category==='muzik'&&(selected||['youtube','musicbrainz'].includes(existing?.source))){
      const data=await request('/api/collection/music/'+(existing?'edit':'add'),undefined,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({note:payload.note,note_spoiler:payload.note_spoiler,rating:payload.rating,...(existing?{item_id:String(existing.id),revision:existing.revision}:{source:selected.source,id:selected.id,release_id:selected.release_id})})});saved=data.item
    }else if(existing&&selected){
      // Elle eklenmiş film/dizi kataloğa bağlanır, ardından kişisel alanlar kaydedilir.
      const linked = await linkCatalogItem(existing, selected)
      const { status, note, note_spoiler, start_date, end_date, rating } = payload
      try { saved = await saveItem({ status, note, note_spoiler, start_date, end_date, rating }, linked) }
      catch (err) { keep(linked); throw err }
    }else saved = selected ? await saveCatalogItem(payload, selected) : await saveItem(existing ? payload : { ...payload, emoji: TABS[payload.category].emoji }, existing)
    const currentCover = /^\/(\d+)\.jpg$/.exec(saved.poster_path || '')?.[1]
    if (payload.category === 'kitap' && cover !== undefined && String(cover ?? '') !== (currentCover || '')) {
      try { saved = await setBookCover(saved, cover) }
      catch (err) { keep(saved); throw new Error(t('Kitap kaydedildi ama kapak eklenemedi: ') + err.message) }
    }
    keep(saved)
    if (!existing) { setSearch(''); setStatusFilter('tumu'); setSort('added_newest'); setPagination({ key: '', limit: PAGE }) }
  }
  async function progress(id, patch, snapshot) {
    const saved = await saveItem(patch, snapshot || items.find(item => item.id === id))
    setItems(previous => previous.map(item => item.id === saved.id ? saved : item))
  }
  async function remove() {
    await removeItem(deleting)
    setItems(previous => previous.filter(item => item.id !== deleting.id))
  }
  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError(null); setItems([])
    let leaving = false
    async function load() {
      try {
        const session = await request('/auth/session', controller.signal)
        const { profile } = await request('/api/collection/profile', controller.signal)
        const collection = await loadCollection(controller.signal)
        if (controller.signal.aborted) return
        setUser({ ...session.user, ...profile }); setItems(collection)
      } catch (err) {
        if (controller.signal.aborted) return
        // Giriş yapmamış kişi boş bir "Giriş yap" ekranı yerine karşılama sayfasına gider.
        // Gizlilik politikası giriş yapmadan da okunur: aynı metin /gizlilik adresinde açılır. Doğrulanmamış hesabı karşılama sayfası doğrulama ekranında tutar; döngü olmaz.
        if (err.status === 401) { leaving = true; location.replace(location.hash === '#gizlilik-politikasi' ? '/gizlilik' : '/auth'); return }
        setError(err); if (err.status === 401) setUser(null)
      } finally { if (!controller.signal.aborted && !leaving) setLoading(false) }
    }
    load()
    return () => controller.abort()
  }, [attempt])
  const tab = TABS[category]
  const handledFocus = useRef(null)
  useEffect(() => {
    if (!ownFocus || loading) return
    const key = ownFocus.id + (ownFocus.comments ? '/yorumlar' : '')
    if (handledFocus.current === key) return
    const target = items.find(item => String(item.id) === ownFocus.id)
    if (!target) return
    handledFocus.current = key
    setCategory(target.category); setSearch(''); setStatusFilter('tumu')
    return focusCard('.workspace-library [data-item-id="' + target.id + '"]', ownFocus.comments)
  }, [ownFocus, items, loading])
  useEffect(() => { if (!ownFocus) handledFocus.current = null }, [ownFocus])
  const visible = filterAndSortItems(items, { category, search, statusFilter, sort })
  const filterKey = `${category}|${statusFilter}|${search}|${sort}`
  const baseLimit = pagination.key === filterKey ? pagination.limit : PAGE
  const focusIndex = ownFocus ? visible.findIndex(item => String(item.id) === ownFocus.id) : -1
  const limit = Math.max(baseLimit, focusIndex >= 0 ? Math.ceil((focusIndex + 1) / PAGE) * PAGE : PAGE)
  const shown = category === 'muzik' ? visible : visible.slice(0, limit)
  const engagement = useEngagement(category === 'muzik' ? [] : shown)
  const [, friendId = null, friendItem = null, friendExtra = null] = page.startsWith('discover/') ? page.split('/') : []
  const title = friendId ? profileTitle : page === 'home' ? (user ? t('Hoş geldin, ') + user.display_name + '!' : t('Koleksiyonum'))
    : PAGE_TITLES[page.split('/')[0]] || t('Koleksiyonum')
  // Sayfa içi araması olan sayfalarda üst çubuktaki genel arama gizlenir.
  const pageHasSearch = ['collection', 'ranking', 'discover', 'profile'].includes(page.split('/')[0])
  const unread = notifications.count > 0
  const statusCounts = Object.fromEntries(['tumu', 'bekliyor', 'devam', 'bitti'].map(status =>
    [status, items.filter(item => item.category === category && (status === 'tumu' || item.status === status)).length]))
  return <div className="workspace independent-collection">
    {/* Karartma hep yerinde durur; açılıp kapanırken yumuşakça belirip kaybolur (kapalıyken görünmez ve tıklanamaz). */}
    <button type="button" className={'workspace-overlay' + (menuOpen ? ' is-open' : '')} aria-label={t('Menüyü kapat')} onClick={() => setMenuOpen(false)} />
    <aside id="workspace-sidebar" className={'workspace-sidebar' + (menuOpen ? ' is-open' : '')}>
      <a className="workspace-brand" href="#ana-sayfa" onClick={() => setMenuOpen(false)}>koleksiyonum<span aria-hidden="true">.</span></a>
      <nav aria-label={t('Ana menü')}>
        <a href="#ana-sayfa" aria-current={page === 'home' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="home" />{t('Ana sayfa')}</a>
        <a href="#koleksiyonum" aria-current={page === 'collection' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="books" />{t('Koleksiyonum')}</a>
        {user && <>
          <a href="#kesfet" aria-current={page.startsWith('discover') ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="compass" />{t('Keşfet')}</a>
          <a href="#siralama" aria-current={page === 'ranking' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="trophy" />{t('Sıralama')}</a>
          <a href="#profilim" aria-current={page === 'profile' ? 'page' : undefined} onClick={() => setMenuOpen(false)}><WorkspaceIcon name="profile" />{t('Profilim')}</a>
        </>}
      </nav>
      {user && <div className="workspace-account">
        <a className="workspace-identity" href="#profilim" onClick={() => setMenuOpen(false)}>
          <Avatar className="profile-avatar" name={user.display_name || user.username} src={user.has_photo ? '/api/collection/profile/photo?v=' + user.revision : null} />
          <span><strong>{user.display_name}</strong><small>@{user.username}</small></span>
        </a>
        <button type="button" className="workspace-logout" onClick={logout} aria-label={t('Çıkış yap')} title={t('Çıkış yap')}><LogOut aria-hidden="true" /></button>
        {logoutError && <p role="alert">{logoutError}</p>}
      </div>}
    </aside>
    <header className="workspace-top">
      <button type="button" className="workspace-menu" aria-controls="workspace-sidebar" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><MenuCloseIcon open={menuOpen} />{t('Menü')}</button>
      {friendId && <a className="top-button top-icon-button workspace-back" href="#kesfet" aria-label={t('Geri dön')} onClick={event => { if (moved.current) { event.preventDefault(); history.back() } }}><ArrowLeft aria-hidden="true" /></a>}
      <h1 className="workspace-title">{title}</h1>
      {user && <div className="workspace-top-actions">
        {!pageHasSearch && <form role="search" className="search-field workspace-search" onSubmit={event => {
          event.preventDefault()
          const query = topSearch.trim()
          const match = Object.keys(TABS).find(key => filterAndSortItems(items, { category: key, search: query, statusFilter: 'tumu', sort }).length)
          if (query && match) setCategory(match)
          setSearch(query)
          setStatusFilter('tumu')
          location.hash = 'koleksiyonum'
        }}>
          <Search aria-hidden="true" className="search-field-icon" />
          <input type="search" aria-label={t('Koleksiyonunda ara')} placeholder={window.matchMedia('(max-width: 760px)').matches ? t('Ara…') : t('Koleksiyonunda ara…')} value={topSearch} onChange={event => setTopSearch(event.target.value)} />
          {topSearch && <button type="button" className="search-field-clear" aria-label={t('Aramayı temizle')} onClick={event => {
            setTopSearch('')
            setSearch('')
            event.currentTarget.form?.querySelector('input')?.focus()
          }}><X aria-hidden="true" /></button>}
        </form>}
        <button type="button" className="top-button top-icon-button" aria-label={t('Arkadaşlar')} aria-expanded={friendsOpen} aria-controls={friendsOpen ? 'workspace-friends' : undefined} onClick={() => { setNotificationsOpen(false); setFriendsOpen(value => !value) }}><WorkspaceIcon name="friends" /></button>
        <div className="notifications-anchor">
          <button type="button" className="top-button top-icon-button" aria-label={unread ? t('Bildirimler, {count} okunmamış', { count: notifications.count }) : t('Bildirimler')} aria-expanded={notificationsOpen} aria-controls={notificationsOpen ? 'notifications-panel' : undefined} onClick={() => { setFriendsOpen(false); setNotificationsOpen(value => !value) }}><WorkspaceIcon name="bell" />{unread && <span className="unread-dot" />}</button>
          {notificationsOpen && <NotificationsDialog counts={notifications.counts} onRead={notifications.refresh} onLetter={id => { setNotificationsOpen(false); openLetter(id) }} onFriend={person => { setNotificationsOpen(false); openFriend(person) }} onClose={() => setNotificationsOpen(false)} />}
        </div>
      </div>}
    </header>
    <main className="workspace-content">
    {page !== 'home' && page !== 'collection' && page !== 'ranking' && !user && <div className="workspace-subpage">
      {loading ? <p role="status">{t('Yükleniyor…')}</p> : error?.status === 401 ? <a href="/auth#giris">{t('Giriş yap')}</a> : <button type="button" onClick={reload}>{t('Tekrar dene')}</button>}
    </div>}
    {page === 'ranking' && (user ? <ImdbOverview items={items} user={user} /> : <section className="workspace-home">{loading ? <p>{t('Yükleniyor…')}</p> : <a href="/auth#giris">{t('Giriş yap')}</a>}</section>)}
    {page === 'home' && <section className="workspace-home" aria-label={t('Ana Sayfa')}>
      {user && !loading && !error && <LetterCard letter={latestLetter} onOpen={setLetterView} />}
      {loading ? <p role="status">{t('Koleksiyon yükleniyor…')}</p> : error ? <p role="alert">
        {error.status === 401 ? <a href="/auth#giris">{t('Giriş yap')}</a> : <button type="button" onClick={reload}>{t('Tekrar dene')}</button>}
      </p> : <RecentCarousel items={items} onOpen={item => {
        setCategory(item.category)
        setStatusFilter('tumu')
        setSearch(item.title)
        location.hash = 'koleksiyonum'
      }} />}
      {user && !loading && !error && <Favorites items={items} onOpen={item => { location.hash = 'koleksiyonum/' + item.id }} onFavorite={favorite} busy={favoriteBusy} />}
      {!loading && !error && <div className="home-row">
        <MonthlyActivity collectionItems={items.filter(item => item.category !== 'muzik')} watchLog={watchLog} />
        {user && <FriendsTile onOpenPanel={() => setFriendsOpen(true)} onFriend={openFriend} />}
      </div>}
      {user && !loading && !error && <UpNext items={items} primary={!latestLetter || Boolean(latestLetter.opened_at)} onOpen={item => { location.hash = 'koleksiyonum/' + item.id }} onContinue={setUpdating} />}
    </section>}
    <section className="workspace-library" hidden={page !== 'collection'} aria-label={t('Koleksiyonum')} data-type={tab.type}>
    {/* Çalma listesi açıkken araç çubuğu gizlenir; ekranda yalnızca liste kalır. */}
    {!(category === 'muzik' && listOpen) && <FilterBar category={category} counts={statusCounts} search={search} onSearchChange={setSearch} statusFilter={statusFilter} onStatusFilterChange={setStatusFilter} sort={sort} onSortChange={setSort}
      onNewList={!loading && !error ? () => musicLibrary.current?.newList() : undefined}
      onNew={!loading && !error ? () => setEditor({ category, item: null }) : undefined}
      tabs={<div className="type-tabs" role="group" aria-label={t('İçerik türü')}>{Object.entries(TABS).map(([key, value]) => <button type="button" key={key} data-type={value.type} className="type-tab" aria-pressed={category === key} onClick={() => { setCategory(key); setStatusFilter('tumu') }}>
        <span>{TAB_NAMES[key]}</span><span className="type-tab-count">{items.filter(item => item.category === key).length}</span>
      </button>)}</div>} />}
    <div className="main">
    {loading ? <p role="status">{t('Koleksiyon yükleniyor…')}</p> : error ? <div role="alert"><p>{error.message}</p>{error.status === 401 ? <a href="/auth#giris">{t('Giriş yap')}</a> : <button type="button" className="btn-cancel" onClick={() => setAttempt(value => value + 1)}>{t('Tekrar dene')}</button>}</div>
    : category === 'muzik' ? <MusicLibrary actions={musicLibrary} onListOpen={setListOpen} onNotice={setNotice} ownItems={items} songs={visible} search={search} focusItem={ownFocus?.id} onFavorite={favorite} favoriteBusy={favoriteBusy} onEdit={item => setEditor({ category: 'muzik', item })} onDelete={setDeleting} onSaved={saved => setItems(previous => previous.map(item => String(item.id) === String(saved.id) ? saved : item))} />
    : <>
      <div className="items-grid">{shown.map(item => <CollectionCard key={item.id} item={item} sort={sort} engagement={engagement}
        menu={{ onFavorite: favorite, favoriteBusy, onFinish: () => setFinishing(item), onEdit: () => setEditor({ category: item.category, item }), onDelete: () => setDeleting(item) }}
        onProgress={(id, patch) => progress(id, patch, item)} />)}</div>
      <LoadMore hasMore={shown.length < visible.length} count={shown.length} onMore={() => setPagination({ key: filterKey, limit: limit + PAGE })} />
      {!visible.length && <div className="empty">
        {search || statusFilter !== 'tumu' ? <SearchX aria-hidden="true" className="empty-icon" /> : <tab.Icon aria-hidden="true" className="empty-icon" />}
        <h3>{search || statusFilter !== 'tumu' ? t('Eşleşen içerik bulunamadı') : t('Koleksiyon boş')}</h3>
        {search || statusFilter !== 'tumu'
          ? <button type="button" className="btn-cancel empty-clear-filters" onClick={() => { setSearch(''); setStatusFilter('tumu') }}>{t('Filtreleri temizle')}</button>
          : <p>{t('İlk içeriğini eklemek için “Yeni ekle” butonunu kullan.')}</p>}
      </div>}
    </>}
    </div>
    </section>
    {editor && <ItemFormDialog category={editor.category} item={editor.item} onClose={() => setEditor(null)} onSave={save} onReload={reload} />}
    {deleting && <DeleteConfirm item={deleting} onCancel={() => setDeleting(null)} onConfirm={remove} />}
{page === 'profile' && user && <ProfileDialog onSaved={profile => setUser(previous => ({ ...previous, ...profile }))} />}
{user && <YearSummaryHost user={user} />}
{letterView && <LetterDialog key={letterView.id} letter={letterView} name={user?.display_name || user?.username || ''}
  onOpened={opened => setLatestLetter(previous => previous && previous.id === opened.id ? opened : previous)}
  onGo={() => { setLetterView(null); location.hash = 'koleksiyonum' }} onClose={() => setLetterView(null)} />}
{page === 'discover' && user && <SocialDialog />}
{friendId && user && <FriendProfile key={friendId} userId={friendId} focusItem={friendItem} openComments={friendExtra === 'yorumlar'} onTitle={setProfileTitle} />}
    {playing&&<MusicPlayer item={playing} onClose={()=>setPlaying(null)} onSaved={saved=>setItems(previous=>previous.map(item=>item.id===saved.id?saved:item))}/>}
    {finishing && <ProgressDialog item={finishing} finish onClose={() => setFinishing(null)} onSave={(id, patch) => progress(id, patch, finishing)} />}
    {updating && <ProgressDialog item={updating} onClose={() => setUpdating(null)} onSave={(id, patch) => progress(id, patch, updating)} />}
    <Toast notice={notice} onClose={() => setNotice(null)} />
    {page === 'privacy' && <PolicyPage />}
    {page === 'home' && <footer className="app-footer workspace-footer"><p>© {new Date().getFullYear()} koleksiyonum</p><nav className="workspace-footer-links" aria-label={t('Alt bilgi')}><a className="workspace-footer-policy" href={'/hakkinda' + (lang === 'en' ? '?dil=en' : '')}>{t('Hakkında')}</a><a className="workspace-footer-policy" href={'/sik-sorulan-sorular' + (lang === 'en' ? '?dil=en' : '')}>{t('Yardım')}</a><a className="workspace-footer-policy" href="#gizlilik-politikasi">{t('Gizlilik politikası')}</a><details className="app-footer-credits"><summary>{t('Kaynaklar')}<ChevronDown size={14} aria-hidden="true" /></summary><div className="workspace-source-panel"><a href="https://www.themoviedb.org" target="_blank" rel="noreferrer"><img src={tmdbLogo} alt="TMDB" width="80" height="32" /></a><p>{t('Film ve dizi bilgileri TMDB’den sağlanır.')}</p><p>This product uses the TMDB API but is not endorsed or certified by TMDB.</p><p>{t('Müzik bilgileri:')}{' '}<a href="https://musicbrainz.org" target="_blank" rel="noreferrer">MusicBrainz</a>{t('. Kapaklar:')}{' '}<a href="https://coverartarchive.org" target="_blank" rel="noreferrer">Cover Art Archive</a>{t('. Video araması ve oynatma: YouTube.')}</p></div></details></nav></footer>}
  </main>
  {friendsOpen && user && <FriendsPanel onClose={() => setFriendsOpen(false)} onFriend={(person, item) => { setFriendsOpen(false); openFriend(person, item) }} />}
  </div>
}

const PAGE = 12
const TAB_NAMES = { kitap: t('Kitaplar'), film: t('Filmler'), dizi: t('Diziler'), muzik: t('Müzik') }
const PAGE_TITLES = { collection: t('Koleksiyonum'), discover: t('Keşfet'), ranking: t('Sıralama'), profile: t('Profilim'), notifications: t('Bildirimlerim'), privacy: t('Gizlilik politikası') }

function collectionFocus() {
  const match = /^#koleksiyonum\/(\d{1,19})(\/yorumlar)?$/.exec(location.hash)
  return match ? { id: match[1], comments: Boolean(match[2]) } : null
}
function openFriend(person, item) {
  location.hash = person?.id ? 'kesfet/' + person.id + (item?.id ? '/' + item.id : '') : 'kesfet'
}

function workspacePage() {
  if (location.hash === '#koleksiyonum' || /^#koleksiyonum\/\d{1,19}(\/yorumlar)?$/.test(location.hash)) return 'collection'
  if (location.hash === '#kesfet') return 'discover'
  if (/^#kesfet\/[0-9a-f-]{36}(\/\d{1,19}(\/yorumlar)?)?$/i.test(location.hash)) return 'discover/' + location.hash.slice(8)
  if (location.hash === '#profilim' || location.hash === '#profilim/yorum-denetimi') return 'profile'
  if (location.hash === '#bildirimlerim') return 'home'
  if (location.hash === '#siralama' || location.hash === '#imdb') return 'ranking'
  if (location.hash === '#gizlilik-politikasi') return 'privacy'
  return 'home'
}

createRoot(document.getElementById('root')).render(<CollectionApp />)
