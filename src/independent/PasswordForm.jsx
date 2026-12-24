import { useRef, useState } from 'react'
import { ChevronDown, Eye, EyeOff } from 'lucide-react'
import PasswordRequirements from '../components/PasswordRequirements'
import { validateNewPassword } from '../utils/authValidation'
import { request } from './client'

const HIDDEN_FIELDS = { current: false, next: false, confirm: false }

export default function PasswordForm({ disabled, onBusyChange }) {
  const [expanded, setExpanded] = useState(false), [busy, setBusy] = useState(false)
  const [current, setCurrent] = useState(''), [password, setPassword] = useState(''), [confirmation, setConfirmation] = useState('')
  const [visible, setVisible] = useState(HIDDEN_FIELDS), [confirmTouched, setConfirmTouched] = useState(false)
  const [error, setError] = useState(null), [message, setMessage] = useState('')
  const locked = useRef(false)
  const mismatch = confirmation.length > 0 && confirmation !== password && (confirmTouched || !password.startsWith(confirmation))
  async function run(action) {
    if (locked.current || disabled) return
    locked.current = true; setBusy(true); onBusyChange(true); setError(null); setMessage('')
    try { await action() } catch (err) { setError(err) }
    finally { locked.current = false; setBusy(false); onBusyChange(false) }
  }
  function resetForm() {
    setCurrent(''); setPassword(''); setConfirmation('')
    setVisible(HIDDEN_FIELDS); setConfirmTouched(false); setError(null)
  }
  function submit(event) {
    event.preventDefault()
    setConfirmTouched(true)
    const validation = validateNewPassword(password, { requireSymbol: true }) || (password.length > 128 ? 'Şifre en fazla 128 karakter olabilir.' : '') || (password !== confirmation ? 'Şifreler eşleşmiyor.' : '')
    if (validation) { setError(new Error(validation)); return }
    run(async () => {
      await request('/api/collection/password', undefined, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({current_password:current,password,password_confirmation:confirmation}) })
      resetForm(); setExpanded(false)
      setMessage('Şifren değiştirildi. Diğer cihazlardaki oturumların kapatıldı; burada devam edebilirsin.')
    })
  }
  function forgot() {
    run(async () => {
      const { user } = await request('/auth/session')
      await request('/auth/forgot-password',undefined,{ method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:user.email}) })
      setMessage('Hesabın uygunsa şifre sıfırlama bağlantısı e-posta adresine gönderildi.')
    })
  }
  const toggleField = key => setVisible(previous => ({ ...previous, [key]: !previous[key] }))
  return <section className="profile-password" aria-label="Şifre değiştirme">
    <button type="button" className="password-toggle" disabled={disabled || busy} aria-expanded={expanded} aria-controls="independent-password-form" onClick={() => { setExpanded(value => !value); resetForm(); setMessage('') }}><span>Şifre değiştir</span><ChevronDown aria-hidden="true" className="password-toggle-icon" /></button>
    {message && <p role="status" className="password-success">{message}</p>}
    <form id="independent-password-form" className="auth-form" hidden={!expanded} onSubmit={submit}>
      <div className="auth-field">
        {/* "Şifremi unuttum" etiketle aynı satırda, sağda */}
        <div className="auth-field-head"><label htmlFor="current-password">Mevcut şifre</label><button type="button" className="workspace-forgot-link" disabled={busy || disabled} onClick={forgot}>Şifremi unuttum</button></div>
        <span className="password-field">
          <input id="current-password" type={visible.current ? 'text' : 'password'} required maxLength={128} autoComplete="current-password" value={current} disabled={busy || disabled} onChange={e => setCurrent(e.target.value)} />
          <button type="button" className="password-visibility" aria-label={visible.current ? 'Şifreyi gizle' : 'Şifreyi göster'} disabled={busy || disabled} onClick={() => toggleField('current')}>{visible.current ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
        </span>
      </div>
      <div className="auth-field">
        <label htmlFor="new-password">Yeni şifre</label>
        <span className="password-field">
          <input id="new-password" type={visible.next ? 'text' : 'password'} required minLength={8} maxLength={128} autoComplete="new-password" value={password} disabled={busy || disabled} onChange={e => setPassword(e.target.value)} aria-describedby="new-password-rules" />
          <button type="button" className="password-visibility" aria-label={visible.next ? 'Şifreyi gizle' : 'Şifreyi göster'} disabled={busy || disabled} onClick={() => toggleField('next')}>{visible.next ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
        </span>
      </div>
      <div className="auth-field">
        <label htmlFor="confirm-password">Yeni şifre tekrar</label>
        <span className="password-field">
          <input id="confirm-password" type={visible.confirm ? 'text' : 'password'} required minLength={8} maxLength={128} autoComplete="new-password" value={confirmation} disabled={busy || disabled} onBlur={() => { if (confirmation.length > 0) setConfirmTouched(true) }} onChange={e => setConfirmation(e.target.value)} aria-invalid={mismatch || undefined} aria-describedby={mismatch ? 'confirm-password-note new-password-rules' : 'new-password-rules'} />
          <button type="button" className="password-visibility" aria-label={visible.confirm ? 'Şifreyi gizle' : 'Şifreyi göster'} disabled={busy || disabled} onClick={() => toggleField('confirm')}>{visible.confirm ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
        </span>
        {mismatch && <p id="confirm-password-note" className="password-mismatch" role="alert">Şifreler eşleşmiyor.</p>}
      </div>
      <PasswordRequirements password={password} id="new-password-rules" />
      {error && <div role="alert" className="auth-error">{error.message}{error.status === 401 && <a href="/auth#giris"> Giriş yap</a>}</div>}
      <div className="modal-actions">
        <button type="submit" className="btn-cancel" disabled={busy || disabled}>{busy ? 'İşleniyor…' : 'Şifremi güncelle'}</button>
      </div>
    </form>
  </section>
}
