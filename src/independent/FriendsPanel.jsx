import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { loadFriends, loadFriendItems } from './friendCollections'
import { Avatar, DateText } from '../components/ui'
import { t } from '../i18n/index.js'

const photo = id => '/api/collection/social/photo?user_id=' + encodeURIComponent(id)

export default function FriendsPanel({ onClose, onFriend }) {
  const [people, setPeople] = useState(null)
  const [recent, setRecent] = useState(null)
  const [activityError, setActivityError] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const panel = useRef(null), close = useRef(onClose)
  useEffect(() => { close.current = onClose }, [onClose])
  // Esc ile kapanır; açılınca odak panele gelir, kapanınca açan butona döner.
  useEffect(() => {
    const opener = document.activeElement
    panel.current?.focus()
    const escape = event => { if (event.key === 'Escape') close.current() }
    document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('keydown', escape); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      try {
        const friends = await loadFriends(controller.signal)
        if (!controller.signal.aborted) setPeople(friends)
        try {
          const items = await loadFriendItems(friends, controller.signal, true)
          if (!controller.signal.aborted) setRecent(items.filter(item => item.added_at)
            .sort((a, b) => new Date(b.added_at) - new Date(a.added_at)).slice(0, 5))
        } catch {
          if (!controller.signal.aborted) setActivityError(true)
        }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message)
      }
    }
    load()
    return () => controller.abort()
  }, [attempt])
  return <>
  <div className="drawer-backdrop" aria-hidden="true" onClick={onClose} />
  <aside id="workspace-friends" className="workspace-friends" aria-labelledby="workspace-friends-title" ref={panel} tabIndex={-1}>
    <div className="workspace-friends-heading">
      <h2 id="workspace-friends-title">{t('Arkadaşlar')}</h2>
      <button type="button" className="icon-button" aria-label={t('Arkadaşlar panelini kapat')} onClick={onClose}><X aria-hidden="true" /></button>
    </div>
    <div className="workspace-friends-body">
      {people?.length > 0 && <section className="workspace-friend-section" aria-label={t('Son aktiviteler')}>
        <h3>{t('Son aktiviteler')}</h3>
        {activityError ? <p className="workspace-friends-empty">{t('Son aktiviteler yüklenemedi.')}</p> : !recent ? <p role="status" className="workspace-friends-status">{t('Yükleniyor…')}</p>
          : recent.length ? <ul>{recent.map(item => <li key={item.id}>
            <button type="button" onClick={() => onFriend(item.owner, item)}>
              <Avatar name={item.owner.display_name || item.owner.username} src={photo(item.owner.id)} />
              <span><strong>{item.owner.display_name || item.owner.username}</strong><span className="workspace-friend-action"><b>{item.title}</b>{' '}{t('koleksiyonuna eklendi.')}</span>
                <small><DateText value={item.added_at} /></small></span>
            </button>
          </li>)}</ul> : <p className="workspace-friends-empty">{t('Henüz gösterilecek ekleme yok.')}</p>}
      </section>}
      <section className="workspace-friend-section" aria-label={t('Arkadaş listesi')}>
        {people?.length > 0 && <h3>{t('Arkadaş listesi')}</h3>}
        {error ? <p role="alert" className="auth-error">{error} <button type="button" className="btn-cancel workspace-friends-retry" onClick={() => { setError(''); setAttempt(value => value + 1) }}>{t('Tekrar dene')}</button></p>
          : !people ? <p role="status" className="workspace-friends-status">{t('Yükleniyor…')}</p>
          : !people.length ? <p className="workspace-friends-empty">{t('Henüz arkadaşın yok.')}</p>
          : <ul>{people.map(person => <li key={person.id}>
            <button type="button" onClick={() => onFriend(person)}>
              <Avatar name={person.display_name || person.username} src={photo(person.id)} />
              <span><strong>{person.display_name || person.username}</strong><small>@{person.username}</small></span>
            </button>
          </li>)}</ul>}
      </section>
    </div>
  </aside>
  </>
}
