// Profildeki "Arkadaşları" bölümü: kişinin arkadaşları. Önce ilk 8 kişi görünür, "Tümünü göster" listenin
// kalanını 30'arlı sayfalarla getirir. Bir kişiye basınca onun profili açılır (kendine basınca Profilim).
import { useEffect, useRef, useState } from 'react'
import { Check } from 'lucide-react'
import { request } from './client'
import { Avatar } from '../components/ui'
import { t } from '../i18n/index.js'

const FIRST = 8
const read = (userId, offset, signal) => request('/api/collection/social/friends?' + new URLSearchParams({ user_id: userId, offset }), signal)

export default function ProfileFriends({ userId }) {
  const [people, setPeople] = useState([]), [total, setTotal] = useState(0), [loading, setLoading] = useState(true)
  const [error, setError] = useState(''), [attempt, setAttempt] = useState(0), [expanded, setExpanded] = useState(false), [busy, setBusy] = useState(false)
  const active = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    active.current = controller
    setLoading(true); setError(''); setExpanded(false)
    read(userId, 0, controller.signal)
      .then(page => { if (!controller.signal.aborted) { setPeople(page.people); setTotal(page.total) } })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [userId, attempt])

  async function showAll() {
    setExpanded(true)
    if (people.length >= total) return
    const controller = active.current
    setBusy(true); setError('')
    try {
      const all = [...people]
      while (all.length < total) {
        const page = await read(userId, all.length, controller.signal)
        if (!page.people.length) break
        all.push(...page.people)
      }
      if (!controller.signal.aborted) setPeople([...new Map(all.map(person => [person.id, person])).values()])
    } catch (err) { if (!controller.signal.aborted) setError(err.message) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }

  const shown = expanded ? people : people.slice(0, FIRST)
  return <section className="profile-friends" aria-labelledby="profile-friends-title">
    <div className="profile-friends-head">
      <h2 id="profile-friends-title">{t('Arkadaşları')}</h2>
      {!loading && !error && <span className="profile-friends-count">{total}</span>}
    </div>
    {loading ? <p role="status" className="profile-friends-empty">{t('Yükleniyor…')}</p>
      : error ? <p role="alert" className="profile-friends-empty">{error} <button type="button" className="btn-cancel" onClick={() => setAttempt(value => value + 1)}>{t('Tekrar dene')}</button></p>
      : !total ? <p className="profile-friends-empty">{t('Henüz arkadaşı yok.')}</p>
      : <>
        <ul className="profile-friends-list">{shown.map(person => {
          const name = person.display_name || person.username
          return <li key={person.id}>
            <a className="profile-friend" href={person.relationship === 'me' ? '#profilim' : '#kesfet/' + person.id}>
              <Avatar className="profile-friend-avatar" name={name} src={person.has_photo ? '/api/collection/social/photo?user_id=' + encodeURIComponent(person.id) : null} />
              <span className="profile-friend-identity"><strong>{name}</strong><span>@{person.username}</span></span>
              {person.relationship === 'me' && <span className="friend-badge">{t('Sen')}</span>}
              {person.relationship === 'accepted' && <span className="friend-badge"><Check aria-hidden="true" />{t('Arkadaşın')}</span>}
            </a>
          </li>
        })}</ul>
        {(!expanded && total > FIRST) && <button type="button" className="btn-cancel profile-friends-more" disabled={busy} onClick={showAll}>{t('Tümünü göster ({n})', { n: total })}</button>}
        {busy && <p role="status" className="profile-friends-empty">{t('Yükleniyor…')}</p>}
      </>}
  </section>
}
