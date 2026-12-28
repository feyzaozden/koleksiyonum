import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { request } from './client'
import { DateText } from '../components/ui'

// Yönetici: sunucuda oluşan hatalar. Aynı hata tek satırda, kaç kez olduğuyla gösterilir.
export default function ServerErrors() {
  const [entries, setEntries] = useState(null), [error, setError] = useState(''), [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setEntries(null); setError('')
    request('/api/collection/activity/errors', controller.signal)
      .then(data => { if (!controller.signal.aborted) setEntries(data.entries) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [attempt])
  const busy = !entries && !error
  return <section className="admin-activity" aria-label="Hata kayıtları">
    <p className="admin-hint">Son 30 gün · Bir işlem sunucu yüzünden tamamlanamadığında burada görünür. Kullanıcı bilgisi veya yazılan metin kaydedilmez.</p>
    <div className="admin-filter-actions"><button type="button" className="btn-cancel" disabled={busy} onClick={() => setAttempt(value => value + 1)}><RefreshCw aria-hidden="true"/>Yenile</button></div>
    {error && <p role="alert" className="auth-error">{error}</p>}
    {busy && <p role="status" className="admin-hint">Yükleniyor…</p>}
    {entries?.length === 0 && <p className="admin-hint">Kayıtlı hata yok.</p>}
    {entries?.length > 0 && <ul className="independent-access-history">{entries.map(entry => <li key={entry.id}>
      <div className="access-entry-head"><strong>{entry.message}</strong><DateText value={entry.last_at}/></div>
      <span className="access-entry-action">{entry.count} kez oldu</span>
      <small>{[entry.source, entry.status > 0 && 'Durum ' + entry.status, entry.code && 'Kod ' + entry.code].filter(Boolean).join(' · ')}</small>
    </li>)}</ul>}
  </section>
}
