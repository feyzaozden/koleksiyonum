// Başka bir kişinin profili: üstte kimlik kutusu (arkadaşları, zevk uyumu, arkadaşlık eylemi, ⋯ içinde Bilgi),
// altında favorileri, onun altında tür sekmeleri ve koleksiyonu. Gizli ve arkadaş olunmayan hesapta
// yalnızca kimlik kutusu ve "Bu hesap gizli" kutusu görünür.
import { useEffect, useRef, useState } from 'react'
import { Check, Clock, Info, MoreHorizontal, UserMinus, UserPlus } from 'lucide-react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import { Avatar, LoadMore, SearchField } from '../components/ui'
import { MenuSelect } from '../components/FilterBar'
import { filterAndSortItems, resolveSortFor, sortOptionsFor } from '../utils/filterSort'
import CollectionCard from '../components/CollectionCard'
import Favorites from './Favorites'
import { LockIcon } from '../components/AnimatedIcons'
import ProfileFriends from './ProfileFriends'
import FriendMatch from './FriendMatch'
import ProfileInfo from './ProfileInfo'
import MusicLibrary from './MusicLibrary'
import useEngagement from './useEngagement'
import { focusCard } from '../utils/focusCard'
import { lang, t } from '../i18n/index.js'

const api = (operation, data, signal) => request('/api/collection/social/' + operation + '?' + new URLSearchParams(data), signal)
const NAMES = { kitap: t('Kitaplar'), film: t('Filmler'), dizi: t('Diziler'), muzik: t('Müzik') }
const UNITS = lang === 'en' ? { kitap: 'books', film: 'films', dizi: 'series', muzik: 'songs' } : { kitap: 'kitap', film: 'film', dizi: 'dizi', muzik: 'şarkı' }
const SEARCH = { kitap: t('Kitaplarda ara'), film: t('Filmlerde ara'), dizi: t('Dizilerde ara'), muzik: t('Şarkılarda ara') }
const PAGE = 12

async function loadRelationship(userId, signal) {
  for (let offset = 0; ; offset += 30) {
    const { people } = await api('connections', { offset }, signal)
    const match = people.find(person => person.id === userId)
    if (match) return match.relationship
    if (people.length < 30) return 'none'
  }
}
async function loadItems(userId, signal) {
  const all = []
  for (let offset = 0; ; offset += 50) {
    const { items } = await api('items', { user_id: userId, offset, limit: 50 }, signal)
    all.push(...items)
    if (items.length < 50) return all
  }
}

export default function FriendProfile({ userId, focusItem = null, openComments = false, onTitle }) {
  const [profile, setProfile] = useState(null), [relationship, setRelationship] = useState('none'), [items, setItems] = useState([])
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [attempt, setAttempt] = useState(0)
  const [category, setCategory] = useState('kitap'), [status, setStatus] = useState('tumu'), [sort, setSort] = useState('added_newest'), [limit, setLimit] = useState(PAGE), [search, setSearch] = useState('')
  const [info, setInfo] = useState(false), [listOpen, setListOpen] = useState(false)
  const [menu, setMenu] = useState(false), [confirm, setConfirm] = useState(null), [busy, setBusy] = useState(false), [actionError, setActionError] = useState('')
  const locked = useRef(false), menuRoot = useRef(null), dialog = useRef(null), cancelButton = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true); setError('')
    Promise.all([api('profile', { user_id: userId }, controller.signal), loadRelationship(userId, controller.signal)])
      .then(async ([value, rel]) => {
        const contents = value.can_view ? await loadItems(userId, controller.signal) : []
        if (controller.signal.aborted) return
        setProfile(value); setRelationship(rel); setItems(contents)
      })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [userId, attempt])
  // Arkadaşlar panelinden ya da Yorumlarım'dan bir içeriğe gelindiyse: türünü seç, karta kaydır, vurgula; istenirse yorumları aç.
  const focusTarget = focusItem ? items.find(item => String(item.id) === focusItem) : null
  useEffect(() => {
    if (!focusTarget) return
    const sortedType = filterAndSortItems(items, { category: focusTarget.category, statusFilter: 'tumu', search: '', sort })
    setCategory(focusTarget.category); setStatus('tumu'); setSearch('')
    setLimit(Math.max(PAGE, Math.ceil((sortedType.indexOf(focusTarget) + 1) / PAGE) * PAGE))
    return focusCard('.friend-collection [data-item-id="' + focusTarget.id + '"]', openComments)
  }, [focusTarget, items, openComments, sort])
  useEffect(() => { onTitle?.(relationship === 'accepted' ? t('Arkadaş profili') : t('Profil')) }, [relationship, onTitle])
  useEffect(() => {
    if (!menu) return
    const outside = event => { if (!menuRoot.current?.contains(event.target)) setMenu(false) }
    const escape = event => { if (event.key === 'Escape') setMenu(false) }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [menu])
  useEffect(() => {
    if (!confirm) return
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    cancelButton.current?.focus()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [confirm])

  const music = category === 'muzik'
  const ofCategory = items.filter(item => item.category === category)
  const query = search.trim().toLocaleLowerCase('tr')
  const filtered = filterAndSortItems(items, { category, statusFilter: status, search, sort: resolveSortFor(category, sort) })
  const visible = music ? [] : filtered.slice(0, limit)
  const engagement = useEngagement(visible)

  async function act(operation) {
    if (locked.current) return
    locked.current = true; setBusy(true); setActionError(''); setMenu(false)
    try {
      await request('/api/collection/social/' + operation, undefined, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: userId }) })
      setConfirm(null); setAttempt(value => value + 1)
    } catch (err) { setActionError(err.message) }
    finally { locked.current = false; setBusy(false) }
  }
  function pick(next) { setCategory(next); setStatus('tumu'); setLimit(PAGE) }

  if (loading && !profile) return <section className="workspace-subpage friend-profile"><p role="status">{t('Profil yükleniyor…')}</p></section>
  if (error && !profile) return <section className="workspace-subpage friend-profile"><p role="alert">{error} <button type="button" className="btn-cancel" onClick={() => setAttempt(value => value + 1)}>{t('Tekrar dene')}</button></p></section>
  if (!profile) return null

  const name = profile.display_name || profile.username
  const counts = Object.fromEntries(Object.keys(NAMES).map(key => [key, items.filter(item => item.category === key).length]))
  const statuses = music ? [] : [['tumu', t('Tümü')], ...Object.entries(TABS[category].statusLabels)].map(([value, label]) => ({ value, label, count: value === 'tumu' ? ofCategory.length : ofCategory.filter(item => item.status === value).length }))
  const removeText = { accepted: [t('Arkadaşlıktan çıkar'), t('{name} arkadaşlıktan çıkarılsın mı?', { name }), profile.is_public ? t('Koleksiyonunu görmeye devam edebilirsin, ama artık arkadaş listende görünmez.') : t('Hesabı gizli olduğu için koleksiyonunu artık göremezsin. İstersen daha sonra yeniden arkadaşlık isteği gönderebilirsin.')],
    incoming: [t('İsteği reddet'), t('{name} adlı kişinin isteği reddedilsin mi?', { name }), t('İstek silinir. Bu kişi sana daha sonra yeniden istek gönderebilir.')] }[relationship]

  return <section className="workspace-subpage friend-profile" aria-label={name}>
    <div className="friend-hero">
      <div className="friend-hero-main">
        <Avatar className="friend-avatar" name={name} src={profile.has_photo ? '/api/collection/social/photo?user_id=' + encodeURIComponent(profile.id) : null} />
        <div className="friend-identity">
          <h2>{name}</h2>
          <p className="friend-username">@{profile.username}</p>
          {profile.bio && <p className="friend-bio">{profile.bio}</p>}
          {profile.can_view && <div className="friend-badges">
            <ProfileFriends key={'friends-' + profile.id} userId={profile.id} name={name} />
            {relationship === 'accepted' && <FriendMatch key={'match-' + profile.id} userId={profile.id} name={name} items={items} />}
          </div>}
        </div>
        <div className="friend-actions" ref={menuRoot}>
          {relationship === 'none' && <button type="button" className="btn-add" disabled={busy} onClick={() => act('request')}><UserPlus aria-hidden="true" />{t('Arkadaş ekle')}</button>}
          {relationship === 'outgoing' && <button type="button" className="btn-cancel" disabled={busy} onClick={() => act('remove')}><Clock aria-hidden="true" />{t('İsteği geri çek')}</button>}
          {relationship === 'incoming' && <button type="button" className="btn-add" disabled={busy} onClick={() => act('accept')}><Check aria-hidden="true" />{t('İsteği kabul et')}</button>}
          {removeText && <button type="button" className="icon-button friend-more" disabled={busy} aria-label={t('{name} için seçenekler', { name })} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(value => !value)}><MoreHorizontal aria-hidden="true" /></button>}
          {menu && removeText && <div className="friend-menu" role="menu">
              {/* Bilgi yalnızca arkadaşlarda */}
              {relationship === 'accepted' && <button type="button" role="menuitem" onClick={() => { setMenu(false); setInfo(true) }}><Info aria-hidden="true" />{t('Bilgi')}</button>}
              <button type="button" role="menuitem" className="discover-remove" onClick={() => { setMenu(false); setActionError(''); setConfirm(removeText) }}><UserMinus aria-hidden="true" />{removeText[0]}</button>
          </div>}
        </div>
      </div>
      {actionError && !confirm && <p role="alert" className="auth-error">{actionError}</p>}
    </div>

    {!profile.can_view ? <div className="friend-locked">
      <span className="friend-locked-icon" aria-hidden="true"><LockIcon /></span>
      <h3>{t('Bu hesap gizli')}</h3>
      <p>{relationship === 'outgoing' ? t('Arkadaşlık isteğin gönderildi. {name} isteğini kabul edince koleksiyonunu görebilirsin.', { name }) : t('Koleksiyonunu, favorilerini ve şarkılarını görmek için arkadaş olmalısın.')}</p>
    </div> : <>
      <Favorites key={'favorites-' + profile.id} userId={profile.id} compact />
      <section className="friend-collection" aria-label={NAMES[category]}>
        <div className="type-tabs friend-tabs" role="group" aria-label={t('İçerik türü')}>{Object.keys(NAMES).map(key => <button type="button" key={key} className="type-tab" aria-pressed={category === key} onClick={() => pick(key)}>
          <span>{NAMES[key]}</span><span className="type-tab-count">{counts[key]}</span>
        </button>)}</div>
        {!(music && listOpen) && <div className="friend-collection-head">
          <SearchField className="friend-search" label={SEARCH[category]} placeholder={SEARCH[category] + '…'} value={search} onChange={value => { setSearch(value); setLimit(PAGE) }} inputProps={{ maxLength: 60 }} />
          {!music && <MenuSelect label={t('Durum')} value={status} options={statuses} onChange={value => { setStatus(value); setLimit(PAGE) }} />}
          <MenuSelect label={t('Sırala')} value={resolveSortFor(category, sort)} options={sortOptionsFor(category)} onChange={value => { setSort(value); setLimit(PAGE) }} />
        </div>}
        {music ? <MusicLibrary key={'music-' + profile.id} onListOpen={setListOpen} userId={profile.id} search={search} sort={resolveSortFor('muzik', sort)} focusItem={focusItem} /> : <>
          <div className="items-grid">{visible.map(item => <CollectionCard key={item.id} item={item} sort={sort} engagement={engagement} />)}</div>
          {!filtered.length && <p className="friend-empty">{query ? t('Aramana uygun içerik yok.') : ofCategory.length ? t('Bu durumda içerik yok.') : t('Henüz {unit} eklememiş.', { unit: UNITS[category] })}</p>}
          <LoadMore hasMore={filtered.length > limit} count={visible.length} onMore={() => setLimit(value => value + PAGE)} />
        </>}
      </section>
    </>}

    {info && <ProfileInfo profile={profile} name={name} onClose={() => setInfo(false)} />}
    {confirm && <dialog ref={dialog} className="delete-dialog" aria-labelledby="friend-confirm-title" aria-describedby="friend-confirm-text" onCancel={event => { event.preventDefault(); if (!busy) setConfirm(null) }}>
      <span className="delete-dialog-symbol" aria-hidden="true"><UserMinus /></span>
      <h2 id="friend-confirm-title">{confirm[1]}</h2>
      <p id="friend-confirm-text">{confirm[2]}</p>
      {actionError && <p role="alert" className="auth-error">{actionError}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={() => setConfirm(null)}>{t('Vazgeç')}</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={() => act('remove')}>{confirm[0]}</button>
      </div>
    </dialog>}
  </section>
}
