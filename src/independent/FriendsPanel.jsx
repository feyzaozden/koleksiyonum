import { useEffect, useState } from 'react'
import { loadFriends, loadFriendItems } from './friendCollections'

export default function FriendsPanel({ onClose, onFriend }) {
  const [people, setPeople] = useState(null)
  const [recent, setRecent] = useState(null)
  const [activityError, setActivityError] = useState(false)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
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
  return <aside id="workspace-friends" className="workspace-friends" aria-labelledby="workspace-friends-title">
    <div className="workspace-friends-heading">
      <h2 id="workspace-friends-title">Arkadaşlar</h2>
      <button type="button" aria-label="Arkadaşlar panelini kapat" onClick={onClose}>×</button>
    </div>
    {people?.length > 0 && <section className="workspace-friend-activity">
      <h3>Son aktiviteler</h3>
      {activityError ? <p>Son aktiviteler yüklenemedi.</p> : !recent ? <p role="status">Yükleniyor…</p>
        : recent.length ? <ul>{recent.map(item => <li key={item.id}>
          <button type="button" onClick={() => onFriend(item.owner)}>
            <span><strong>{item.owner.display_name || item.owner.username}</strong><small>{item.title} koleksiyonuna eklendi.</small>
              <small><time dateTime={item.added_at}>{new Date(item.added_at).toLocaleDateString('tr-TR')}</time></small></span>
          </button>
        </li>)}</ul> : <p>Henüz gösterilecek ekleme yok.</p>}
      <h3>Arkadaş listesi</h3>
    </section>}
    {error ? <p role="alert">{error} <button type="button" onClick={() => { setError(''); setAttempt(value => value + 1) }}>Tekrar dene</button></p>
      : !people ? <p role="status">Yükleniyor…</p>
      : !people.length ? <p>Henüz arkadaşın yok.</p>
      : <ul>{people.map(person => <li key={person.id}>
        <button type="button" onClick={() => onFriend(person)}>
          <span className="workspace-friend-initial" aria-hidden="true">{(person.display_name || person.username || '?').slice(0, 1).toLocaleUpperCase('tr')}</span>
          <span><strong>{person.display_name || person.username}</strong><small>@{person.username}</small></span>
        </button>
      </li>)}</ul>}
  </aside>
}
