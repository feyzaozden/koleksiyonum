import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Trash2 } from 'lucide-react'
import { EyeIcon } from '../components/AnimatedIcons'
import { request } from './client'
import { t } from '../i18n/index.js'

/** Kişi kendi hesabını siler: açıklama, ardından şifreyle onay penceresi. Geri alınamaz. */
export default function DeleteAccount({ disabled, onBusyChange }) {
  const [expanded, setExpanded] = useState(false), [open, setOpen] = useState(false), [busy, setBusy] = useState(false)
  const [password, setPassword] = useState(''), [visible, setVisible] = useState(false), [error, setError] = useState('')
  const dialog = useRef(null), input = useRef(null), locked = useRef(false)
  useEffect(() => {
    if (!open) return
    const element = dialog.current, opener = document.activeElement
    element.showModal(); input.current?.focus()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [open])
  const close = () => { if (busy) return; setOpen(false); setPassword(''); setVisible(false); setError('') }
  async function submit(event) {
    event.preventDefault()
    if (locked.current || !password) return
    locked.current = true; setBusy(true); onBusyChange(true); setError('')
    try {
      await request('/api/collection/delete-account', undefined, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) })
      location.replace('/auth')
    } catch (err) { setError(err.message); locked.current = false; setBusy(false); onBusyChange(false) }
  }
  return <section className="profile-password" aria-label={t('Hesabı silme')}>
    <button type="button" className="password-toggle" disabled={disabled || busy} aria-expanded={expanded} aria-controls="delete-account-info" onClick={() => setExpanded(value => !value)}><span>{t('Hesabımı sil')}</span><ChevronDown aria-hidden="true" className="password-toggle-icon" /></button>
    <div id="delete-account-info" className="delete-account-info" hidden={!expanded}>
      <p>{t('Hesabın, içeriklerin, notların, tepkilerin, arkadaşlıkların, bildirimlerin, fotoğrafın ve özetlerin kalıcı olarak silinir. Başkalarının içeriklerine yazdığın yorumlar “Silinmiş hesap” adıyla kalır.')}</p>
      <button type="button" className="btn-cancel admin-delete-open" disabled={disabled || busy} onClick={() => setOpen(true)}><Trash2 aria-hidden="true" />{t('Hesabımı sil')}</button>
    </div>
    {open && <dialog ref={dialog} className="delete-dialog" aria-labelledby="delete-account-title" aria-describedby="delete-account-text" onCancel={event => { event.preventDefault(); close() }}>
      <span className="delete-dialog-symbol" aria-hidden="true"><Trash2 /></span>
      <h2 id="delete-account-title">{t('Hesabın kalıcı olarak silinsin mi?')}</h2>
      <p id="delete-account-text">{t('Bu işlem geri alınamaz. Onaylamak için şifreni yaz.')}</p>
      <form className="admin-delete-confirm" onSubmit={submit}>
        <label htmlFor="delete-account-password">{t('Mevcut şifre')}</label>
        <span className="password-field">
          <input id="delete-account-password" ref={input} type={visible ? 'text' : 'password'} required maxLength={128} autoComplete="current-password" value={password} disabled={busy} onChange={event => setPassword(event.target.value)} />
          <button type="button" className="password-visibility" aria-label={visible ? t('Şifreyi gizle') : t('Şifreyi göster')} disabled={busy} onClick={() => setVisible(value => !value)}><EyeIcon crossed={visible} /></button>
        </span>
        {error && <p role="alert" className="auth-error">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn-cancel" disabled={busy} onClick={close}>{t('Vazgeç')}</button>
          <button type="submit" className="btn-danger" disabled={busy || !password}>{busy ? t('Siliniyor…') : t('Hesabımı kalıcı olarak sil')}</button>
        </div>
      </form>
    </dialog>}
  </section>
}
