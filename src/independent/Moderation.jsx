import { useEffect, useRef, useState } from 'react'
import { Check, RefreshCw, Trash2 } from 'lucide-react'
import { request } from './client'
import { DateText } from '../components/ui'

const REASONS = { insult: 'Küfür veya hakaret', spoiler: 'Sürprizbozan', spam: 'Reklam veya spam', other: 'Diğer' }
const post = (op, data) => request('/api/collection/moderation/' + op, undefined, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })

// Yönetici: şikâyet edilen yorumlar ve yorumlarda engellenen sözcükler.
export default function Moderation() {
  const [entries, setEntries] = useState(null), [words, setWords] = useState(null), [saved, setSaved] = useState('')
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [attempt, setAttempt] = useState(0), [busy, setBusy] = useState(false), [removing, setRemoving] = useState(null)
  const locked = useRef(false)
  useEffect(() => {
    const controller = new AbortController()
    setError(''); setEntries(null)
    Promise.all([request('/api/collection/moderation/reports', controller.signal), request('/api/collection/moderation/words', controller.signal)])
      .then(([reports, list]) => { if (!controller.signal.aborted) { setEntries(reports.entries); setWords(list.words.join('\n')); setSaved(list.words.join('\n')) } })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [attempt])
  async function run(action) {
    if (locked.current) return
    locked.current = true; setBusy(true); setError(''); setNotice('')
    try { await action() } catch (err) { setError(err.message) } finally { locked.current = false; setBusy(false) }
  }
  const resolve = (entry, remove) => run(async () => {
    await post('resolve', { comment_id: entry.comment_id, remove })
    setRemoving(null); setEntries(previous => previous.filter(value => value.comment_id !== entry.comment_id)); setNotice(remove ? 'Yorum kaldırıldı.' : 'Şikâyet kapatıldı, yorum yerinde duruyor.')
  })
  const save = event => { event.preventDefault(); run(async () => {
    const text = (await post('words-save', { words: words.split(/[\n,]+/) })).words.join('\n')
    setWords(text); setSaved(text); setNotice('Sözcükler kaydedildi.')
  }) }
  return <section className="admin-activity" aria-label="Yorum denetimi">
    {error && <p role="alert" className="auth-error">{error}</p>}
    {notice && <p role="status" className="admin-notice">{notice}</p>}
    <div className="moderation-head"><h3>Şikâyet edilen yorumlar</h3><button type="button" className="btn-cancel admin-icon-btn" disabled={busy} aria-label="Listeyi yenile" title="Listeyi yenile" onClick={() => setAttempt(value => value + 1)}><RefreshCw aria-hidden="true" /></button></div>
    {!entries && !error && <p role="status" className="admin-hint">Yükleniyor…</p>}
    {entries?.length === 0 && <p className="admin-hint">Bekleyen şikâyet yok.</p>}
    {entries?.length > 0 && <ul className="independent-access-history">{entries.map(entry => <li key={entry.comment_id}>
      <div className="access-entry-head"><strong>{entry.title}</strong><DateText value={entry.last_at} /></div>
      <p className="discussion-body">{entry.body}</p>
      <small>{[entry.anonymous ? 'Anonim yorum' : entry.removed ? 'Silinmiş hesap' : '@' + entry.username, entry.reasons.map(reason => REASONS[reason]).join(', '), entry.total + ' kişi şikâyet etti'].join(' · ')}</small>
      <div className="admin-entry-actions">
        {removing === entry.comment_id
          ? <><button type="button" className="admin-entry-btn is-danger" disabled={busy} onClick={() => resolve(entry, true)}><Trash2 aria-hidden="true" />Evet, kalıcı olarak kaldır</button><button type="button" className="admin-entry-btn" disabled={busy} onClick={() => setRemoving(null)}>Vazgeç</button></>
          : <><button type="button" className="admin-entry-btn is-danger" disabled={busy} onClick={() => setRemoving(entry.comment_id)}><Trash2 aria-hidden="true" />Yorumu kaldır</button><button type="button" className="admin-entry-btn" disabled={busy} onClick={() => resolve(entry, false)}><Check aria-hidden="true" />Sorun yok</button></>}
      </div>
    </li>)}</ul>}
    {words != null && <form className="auth-form admin-form" onSubmit={save}>
      <label>Engellenen sözcükler<textarea rows={8} spellCheck={false} disabled={busy} value={words} onChange={event => setWords(event.target.value)} /></label>
      <small className="admin-hint">Her satıra bir sözcük yaz. Sonuna * koyarsan o harflerle başlayan bütün sözcükler engellenir. Bu sözcüklerden biri geçen yorum gönderilmez; eski yorumlar değişmez.</small>
      <div className="admin-form-actions"><button type="submit" className="btn-cancel" disabled={busy || words === saved}><Check aria-hidden="true" />{busy ? 'Kaydediliyor…' : 'Kaydet'}</button></div>
    </form>}
  </section>
}
