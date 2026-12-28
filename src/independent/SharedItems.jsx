import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { request } from './client'
import { formatRating } from '../utils/format'

const kinds = [['film', 'Filmler'], ['dizi', 'Diziler'], ['kitap', 'Kitaplar']]

// Yönetici: en az iki kişinin bitirdiği içerikler ve kimlerin bitirdiği.
export default function SharedItems() {
  const [entries, setEntries] = useState(null), [error, setError] = useState(''), [attempt, setAttempt] = useState(0), [kind, setKind] = useState('film')
  useEffect(() => {
    const controller = new AbortController()
    setEntries(null); setError('')
    request('/api/collection/activity/shared', controller.signal)
      .then(data => { if (!controller.signal.aborted) setEntries(data.entries) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [attempt])
  const busy = !entries && !error, shown = entries?.filter(entry => entry.category === kind)
  return <section className="admin-activity" aria-label="Ortak içerikler">
    <p className="admin-hint">En az iki kişinin bitirdiği içerikler. Gizli hesapların adı, arkadaşın değilse gösterilmez. Kitaplar ve elle eklenenler başlıkla eşleşir; farklı yazılan başlıklar ayrı sayılır.</p>
    <div className="admin-shared-filters" role="group" aria-label="Tür">
      {kinds.map(([key, label]) => <button key={key} type="button" className="chip" aria-pressed={kind === key} onClick={() => setKind(key)}>{label}{entries && ' ' + entries.filter(entry => entry.category === key).length}</button>)}
      <button type="button" className="btn-cancel admin-icon-btn" disabled={busy} aria-label="Listeyi yenile" title="Listeyi yenile" onClick={() => setAttempt(value => value + 1)}><RefreshCw aria-hidden="true"/></button>
    </div>
    {error && <p role="alert" className="auth-error">{error}</p>}
    {busy && <p role="status" className="admin-hint">Yükleniyor…</p>}
    {shown?.length === 0 && <p className="admin-hint">Bu türde ortak içerik yok.</p>}
    {shown?.length > 0 && <ul className="independent-access-history">{shown.map(entry => <li key={entry.key}>
      <div className="access-entry-head"><strong>{entry.title}</strong><span>{entry.total} kişi</span></div>
      <small>{[...entry.people.map(person => '@' + person.username + (person.rating ? ' ' + formatRating(person.rating) : '')), entry.hidden > 0 && entry.hidden + ' gizli hesap'].filter(Boolean).join(' · ')}</small>
    </li>)}</ul>}
  </section>
}
