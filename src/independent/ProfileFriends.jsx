// Profil kutusundaki "Arkadaşlar" düğmesi: kişinin arkadaş sayısını gösterir, basınca listeyi pencerede açar.
// Liste 30'arlı sayfalarla gelir; bir kişiye basınca pencere kapanır ve onun profili açılır (kendine basınca Profilim).
import { useEffect, useId, useRef, useState } from 'react'
import { Check, Users, X } from 'lucide-react'
import { request } from './client'
import { Avatar } from '../components/ui'
import { t } from '../i18n/index.js'

const read = (userId, offset, signal) => request('/api/collection/social/friends?' + new URLSearchParams({ user_id: userId, offset }), signal)

export default function ProfileFriends({ userId, name }) {
  const [people, setPeople] = useState([]), [total, setTotal] = useState(null), [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0), [open, setOpen] = useState(false), [busy, setBusy] = useState(false)
  const dialog = useRef(null), active = useRef(null), headingId = useId()

  useEffect(() => {
    const controller = new AbortController()
    active.current = controller
    setError(''); setTotal(null); setPeople([])
    read(userId, 0, controller.signal)
      .then(page => { if (!controller.signal.aborted) { setPeople(page.people); setTotal(page.total) } })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [userId, attempt])

  useEffect(() => {
    if (!open) return
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [open])

  async function more() {
    const controller = active.current
    setBusy(true); setError('')
    try {
      const page = await read(userId, people.length, controller.signal)
      if (!controller.signal.aborted) setPeople(previous => [...new Map([...previous, ...page.people].map(person => [person.id, person])).values()])
    } catch (err) { if (!controller.signal.aborted) setError(err.message) }
    finally { if (!controller.signal.aborted) setBusy(false) }
  }

  return <>
    <button type="button" className="friend-badge is-outline profile-friends-button" aria-haspopup="dialog" disabled={total == null && !error} onClick={() => error ? setAttempt(value => value + 1) : setOpen(true)}>
      <Users aria-hidden="true" />{t('Arkadaşlar')}{total != null && <span className="profile-friends-count">{total}</span>}
    </button>
    {open && <dialog ref={dialog} className="profile-friends-dialog" aria-labelledby={headingId}
      onCancel={event => { event.preventDefault(); setOpen(false) }}
      onClick={event => { if (event.target === event.currentTarget) setOpen(false) }}>
      <div className="profile-friends-head">
        <div className="profile-friends-heading">
          <h2 id={headingId}>{t('Arkadaşlar')} <span>{total}</span></h2>
          <p title={name}>{name}</p>
        </div>
        <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label={t('Arkadaşlar penceresini kapat')}><X aria-hidden="true" /></button>
      </div>
      <div className="profile-friends-scroll">
        {!total ? <p className="profile-friends-empty">{t('Henüz arkadaşı yok.')}</p>
          : <ul className="profile-friends-list">{people.map(person => {
            const label = person.display_name || person.username
            return <li key={person.id}>
              <a className="profile-friend" href={person.relationship === 'me' ? '#profilim' : '#kesfet/' + person.id} onClick={() => setOpen(false)}>
                <Avatar className="profile-friend-avatar" name={label} src={person.has_photo ? '/api/collection/social/photo?user_id=' + encodeURIComponent(person.id) : null} />
                <span className="profile-friend-identity"><strong>{label}</strong><span>@{person.username}</span></span>
                {person.relationship === 'me' && <span className="friend-badge">{t('Sen')}</span>}
                {person.relationship === 'accepted' && <span className="friend-badge"><Check aria-hidden="true" />{t('Arkadaşın')}</span>}
              </a>
            </li>
          })}</ul>}
        {error && <p role="alert" className="profile-friends-empty">{error}</p>}
        {people.length < total && <button type="button" className="btn-cancel profile-friends-more" disabled={busy} onClick={more}>{busy ? t('Yükleniyor…') : t('Daha fazla göster')}</button>}
      </div>
    </dialog>}
  </>
}
