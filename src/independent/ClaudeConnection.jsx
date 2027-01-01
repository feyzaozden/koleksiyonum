import { useEffect, useRef, useState } from 'react'
import { Check, Copy, KeyRound, Unplug } from 'lucide-react'
import { IconSwap } from '../components/AnimatedIcons'
import { request } from './client'
import { DateText } from '../components/ui'

// Yönetici: kendi Claude hesabını siteye salt okunur olarak bağlar. Anahtar yalnızca oluşturulduğunda bir kez görünür.
export default function ClaudeConnection() {
  const [state, setState] = useState(null), [key, setKey] = useState(''), [asking, setAsking] = useState(null)
  const [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0)
  const locked = useRef(false)
  const [copied, setCopied] = useState('')
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(''), 2000)
    return () => clearTimeout(timer)
  }, [copied])
  useEffect(() => {
    const controller = new AbortController()
    setError('')
    request('/api/collection/claude/status', controller.signal)
      .then(data => { if (!controller.signal.aborted) setState(data) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [attempt])
  async function run(op) {
    if (locked.current) return
    locked.current = true; setBusy(true); setError(''); setNotice('')
    try {
      const { key: created, ...data } = await request('/api/collection/claude/' + op, undefined, { method: 'POST' })
      setState(data); setKey(created || ''); setAsking(null)
      setNotice(op === 'create' ? 'Anahtar hazır. Bu sayfadan çıkınca bir daha gösterilmez.' : 'Bağlantı kesildi. Eski anahtar artık çalışmaz.')
    } catch (err) { setError(err.message) } finally { locked.current = false; setBusy(false) }
  }
  async function copy(value, label) {
    try { await navigator.clipboard.writeText(value); setError(''); setNotice(label + ' kopyalandı.'); setCopied(label) } catch { setNotice(''); setError('Kopyalanamadı. Metni seçip elle kopyala.') }
  }
  const field = (label, value) => <div className="claude-field">
    <label>{label}<input readOnly value={value} spellCheck={false} onFocus={event => event.target.select()} /></label>
    <button type="button" className="btn-cancel admin-icon-btn" aria-label={label + ' kopyala'} title={label + ' kopyala'} onClick={() => copy(value, label)}><IconSwap on={copied === label} off={Copy} active={Check} /></button>
  </div>
  return <section className="admin-activity" aria-label="Claude bağlantısı">
    <p className="admin-hint">Kendi Claude hesabında siteyle ilgili soru sorabilirsin. Claude yalnızca okur; bir şey ekleyemez, değiştiremez, silemez. İçerik adları, durumlar, puanlar ve tarihler gider. E-posta, kullanıcı adı, not ve yorum gitmez; kişiler “Kişi 1, Kişi 2” diye geçer. Arkadaşın olmayan gizli hesaplar yalnızca toplamlara ve ortalamalara katılır.</p>
    {error && <p role="alert" className="auth-error">{error}</p>}
    {notice && <p role="status" className="admin-notice">{notice}</p>}
    {!state && !error && <p role="status" className="admin-hint">Yükleniyor…</p>}
    {!state && error && <div className="admin-filter-actions"><button type="button" className="btn-cancel" onClick={() => setAttempt(value => value + 1)}>Tekrar dene</button></div>}
    {state && !state.connected && <div className="admin-filter-actions"><button type="button" className="btn-cancel" disabled={busy} onClick={() => run('create')}><KeyRound aria-hidden="true" />{busy ? 'Oluşturuluyor…' : 'Anahtar oluştur'}</button></div>}
    {state?.connected && <>
      <p className="admin-hint">Anahtar oluşturuldu: <DateText value={state.created_at} /> · {state.last_used_at ? <>Claude son bağlandı: <DateText value={state.last_used_at} /></> : 'Claude henüz bağlanmadı'}</p>
      {key && <div className="auth-form admin-form">
        {field('Adres', state.url)}
        {field('Anahtar', key)}
        <ol className="claude-steps">
          <li>Bilgisayarda claude.ai/customize/connectors sayfasını aç.</li>
          <li>Add (Ekle), sonra Add custom connector (Özel bağlayıcı ekle) seç.</li>
          <li>Adresi yapıştır, Continue (Devam) bas.</li>
          <li>Sign-in method (Giriş yöntemi) için API key seç, anahtarı yapıştır. Send as alanı Authorization: Bearer olsun.</li>
          <li>Add (Ekle) bas. Yeni bir sohbette + düğmesinden Koleksiyonum bağlantısını aç.</li>
        </ol>
        <small className="admin-hint">Anahtarı kimseyle paylaşma. Kaybedersen yenisini oluştur; Claude tarafındaki eski bağlantıyı silip yeniden eklemen gerekir.</small>
      </div>}
      <div className="admin-entry-actions">
        {asking
          ? <><button type="button" className="admin-entry-btn is-danger" disabled={busy} onClick={() => run(asking)}>{asking === 'create' ? 'Evet, eski anahtar geçersiz olsun' : 'Evet, bağlantıyı kes'}</button><button type="button" className="admin-entry-btn" disabled={busy} onClick={() => setAsking(null)}>Vazgeç</button></>
          : <><button type="button" className="admin-entry-btn" disabled={busy} onClick={() => setAsking('create')}><KeyRound aria-hidden="true" />Yeni anahtar oluştur</button><button type="button" className="admin-entry-btn is-danger" disabled={busy} onClick={() => setAsking('revoke')}><Unplug aria-hidden="true" />Bağlantıyı kes</button></>}
      </div>
      {state.people.length > 0 && <details className="claude-people">
        <summary>Kim kaç numara?</summary>
        <p className="admin-hint">Bu liste yalnızca burada görünür, Claude’a gitmez.</p>
        <ul>{state.people.map(person => <li key={person.number}>Kişi {person.number}: @{person.username}</li>)}</ul>
      </details>}
    </>}
  </section>
}
