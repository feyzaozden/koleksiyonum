// Başka bir kişinin profili: üstte kimlik kutusu (rozetler, arkadaşlık eylemi, tür sayıları),
// altında favorileri ve Koleksiyonum sayfasıyla aynı sekmeli koleksiyonu. Gizli ve arkadaş olunmayan hesapta
// yalnızca kimlik kutusu ve "Bu hesap gizli" kutusu görünür.
import { useEffect, useRef, useState } from 'react'
import { Check, Clock, Lock, MoreHorizontal, UserMinus, UserPlus } from 'lucide-react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import { Avatar, SearchField } from '../components/ui'
import { MenuSelect } from '../components/FilterBar'
import CollectionCard from '../components/CollectionCard'
import Favorites from './Favorites'
import MusicLibrary from './MusicLibrary'
import useEngagement from './useEngagement'

const api = (operation, data, signal) => request('/api/collection/social/' + operation + '?' + new URLSearchParams(data), signal)
const NAMES = { kitap: 'Kitaplar', film: 'Filmler', dizi: 'Diziler', muzik: 'Müzik' }
const UNITS = { kitap: 'kitap', film: 'film', dizi: 'dizi', muzik: 'şarkı' }
const SEARCH = { kitap: 'Kitaplarda ara', film: 'Filmlerde ara', dizi: 'Dizilerde ara', muzik: 'Şarkılarda ara' }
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

export default function FriendProfile({ userId, focusItem = null, onTitle }) {
  const [profile, setProfile] = useState(null), [relationship, setRelationship] = useState('none'), [items, setItems] = useState([])
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [attempt, setAttempt] = useState(0)
  const [category, setCategory] = useState('kitap'), [status, setStatus] = useState('tumu'), [limit, setLimit] = useState(PAGE), [search, setSearch] = useState('')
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
  // Arkadaşlar panelinden bir içeriğe basıldıysa: türünü seç, karta kaydır ve vurgula.
  const focusTarget = focusItem ? items.find(item => String(item.id) === focusItem) : null
  useEffect(() => {
    if (!focusTarget) return
    const sameType = items.filter(item => item.category === focusTarget.category)
    setCategory(focusTarget.category); setStatus('tumu'); setSearch('')
    setLimit(Math.max(PAGE, Math.ceil((sameType.indexOf(focusTarget) + 1) / PAGE) * PAGE))
    let tries = 0
    const timer = setInterval(() => {
      const card = document.querySelector('.friend-collection [data-item-id="' + focusTarget.id + '"]')
      if (card) {
        document.querySelectorAll('.item-card.is-focused').forEach(element => element.classList.remove('is-focused'))
        card.classList.add('is-focused'); card.scrollIntoView({ block: 'center' })
      }
      if (card || ++tries > 50) clearInterval(timer)
    }, 100)
    return () => clearInterval(timer)
  }, [focusTarget, items])
  useEffect(() => { onTitle?.(relationship === 'accepted' ? 'Arkadaş profili' : 'Profil') }, [relationship, onTitle])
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
  const filtered = ofCategory.filter(item => (status === 'tumu' || item.status === status) && (!query || [item.title, item.creator].join(' ').toLocaleLowerCase('tr').includes(query)))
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

  if (loading && !profile) return <section className="workspace-subpage friend-profile"><p role="status">Profil yükleniyor…</p></section>
  if (error && !profile) return <section className="workspace-subpage friend-profile"><p role="alert">{error} <button type="button" className="btn-cancel" onClick={() => setAttempt(value => value + 1)}>Tekrar dene</button></p></section>
  if (!profile) return null

  const name = profile.display_name || profile.username
  const counts = Object.fromEntries(Object.keys(NAMES).map(key => [key, items.filter(item => item.category === key).length]))
  const statuses = music ? [] : [['tumu', 'Tümü'], ...Object.entries(TABS[category].statusLabels)].map(([value, label]) => ({ value, label, count: value === 'tumu' ? ofCategory.length : ofCategory.filter(item => item.status === value).length }))
  const removeText = { accepted: ['Arkadaşlıktan çıkar', name + ' arkadaşlıktan çıkarılsın mı?', profile.is_public ? 'Koleksiyonunu görmeye devam edebilirsin, ama artık arkadaş listende görünmez.' : 'Hesabı gizli olduğu için koleksiyonunu artık göremezsin. İstersen daha sonra yeniden arkadaşlık isteği gönderebilirsin.'],
    incoming: ['İsteği reddet', name + ' adlı kişinin isteği reddedilsin mi?', 'İstek silinir. Bu kişi sana daha sonra yeniden istek gönderebilir.'] }[relationship]

  return <section className="workspace-subpage friend-profile" aria-label={name}>
    <div className="friend-hero">
      <div className="friend-hero-main">
        <Avatar className="friend-avatar" name={name} src={profile.has_photo ? '/api/collection/social/photo?user_id=' + encodeURIComponent(profile.id) : null} />
        <div className="friend-identity">
          <h2>{name}</h2>
          <p className="friend-username">@{profile.username}</p>
          {profile.bio && <p className="friend-bio">{profile.bio}</p>}
          {(relationship === 'accepted' || !profile.is_public) && <div className="friend-badges">
            {relationship === 'accepted' && <span className="friend-badge is-friend"><Check aria-hidden="true" />Arkadaşsınız</span>}
            {!profile.is_public && <span className="friend-badge is-outline"><Lock aria-hidden="true" />Gizli hesap</span>}
          </div>}
        </div>
        <div className="friend-actions" ref={menuRoot}>
          {relationship === 'none' && <button type="button" className="btn-add" disabled={busy} onClick={() => act('request')}><UserPlus aria-hidden="true" />Arkadaş ekle</button>}
          {relationship === 'outgoing' && <button type="button" className="btn-cancel" disabled={busy} onClick={() => act('remove')}><Clock aria-hidden="true" />İsteği geri çek</button>}
          {relationship === 'incoming' && <button type="button" className="btn-add" disabled={busy} onClick={() => act('accept')}><Check aria-hidden="true" />İsteği kabul et</button>}
          {removeText && <>
            <button type="button" className="icon-button friend-more" disabled={busy} aria-label={name + ' için arkadaşlık seçenekleri'} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(value => !value)}><MoreHorizontal aria-hidden="true" /></button>
            {menu && <div className="friend-menu" role="menu">
              <button type="button" role="menuitem" className="discover-remove" onClick={() => { setMenu(false); setActionError(''); setConfirm(removeText) }}><UserMinus aria-hidden="true" />{removeText[0]}</button>
            </div>}
          </>}
        </div>
      </div>
      {actionError && !confirm && <p role="alert" className="auth-error">{actionError}</p>}
      {profile.can_view && <div className="friend-stats" role="group" aria-label="Koleksiyon özeti">
        {Object.keys(NAMES).map(key => <button type="button" key={key} className="friend-stat" aria-pressed={category === key} onClick={() => pick(key)}>
          <strong>{counts[key]}</strong><span>{UNITS[key]}</span>
        </button>)}
      </div>}
    </div>

    {!profile.can_view ? <div className="friend-locked">
      <span className="friend-locked-icon" aria-hidden="true"><Lock /></span>
      <h3>Bu hesap gizli</h3>
      <p>{relationship === 'outgoing' ? 'Arkadaşlık isteğin gönderildi. ' + name + ' isteğini kabul edince koleksiyonunu görebilirsin.' : 'Koleksiyonunu, favorilerini ve şarkılarını görmek için arkadaş olmalısın.'}</p>
    </div> : <>
      <Favorites key={'favorites-' + profile.id} userId={profile.id} compact />
      <section className="friend-collection" aria-label={NAMES[category]}>
        <div className="friend-collection-head">
          <h2>{NAMES[category]}</h2>
          <SearchField className="friend-search" label={SEARCH[category]} placeholder={SEARCH[category] + '…'} value={search} onChange={value => { setSearch(value); setLimit(PAGE) }} inputProps={{ maxLength: 60 }} />
          {!music && <MenuSelect label="Durum" value={status} options={statuses} onChange={value => { setStatus(value); setLimit(PAGE) }} />}
        </div>
        {music ? <MusicLibrary key={'music-' + profile.id} userId={profile.id} search={search} /> : <>
          <div className="items-grid">{visible.map(item => <CollectionCard key={item.id} item={item} engagement={engagement} />)}</div>
          {!filtered.length && <p className="friend-empty">{query ? 'Aramana uygun içerik yok.' : ofCategory.length ? 'Bu durumda içerik yok.' : 'Henüz ' + UNITS[category] + ' eklememiş.'}</p>}
          {filtered.length > limit && <div className="friend-more-row"><button type="button" className="btn-cancel" onClick={() => setLimit(value => value + PAGE)}>Daha fazla göster</button></div>}
        </>}
      </section>
    </>}

    {confirm && <dialog ref={dialog} className="delete-dialog" aria-labelledby="friend-confirm-title" aria-describedby="friend-confirm-text" onCancel={event => { event.preventDefault(); if (!busy) setConfirm(null) }}>
      <span className="delete-dialog-symbol" aria-hidden="true"><UserMinus /></span>
      <h2 id="friend-confirm-title">{confirm[1]}</h2>
      <p id="friend-confirm-text">{confirm[2]}</p>
      {actionError && <p role="alert" className="auth-error">{actionError}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={() => setConfirm(null)}>Vazgeç</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={() => act('remove')}>{confirm[0]}</button>
      </div>
    </dialog>}
  </section>
}
