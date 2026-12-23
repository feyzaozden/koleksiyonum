import { useEffect, useRef, useState } from 'react'
import { ChevronDown, CircleCheck, Globe, Lock } from 'lucide-react'
import { request } from './client'

const OPTIONS = [
  { value: false, title: 'Gizli hesap', text: 'Profilini ve koleksiyonunu yalnızca arkadaşların görebilir.', Icon: Lock,
    confirm: 'Hesabın gizli olsun mu?', detail: 'Arkadaşın olmayan kişiler profilini ve koleksiyonunu artık göremez.', action: 'Evet, gizli yap' },
  { value: true, title: 'Açık hesap', text: 'Herkes profilini ve koleksiyonunu görebilir.', Icon: Globe,
    confirm: 'Hesabın açık olsun mu?', detail: 'Arkadaşın olmayan kişiler de profilini ve koleksiyonunu görebilir.', action: 'Evet, açık yap' },
]

// Hesap gizliliği: şu anki seçim başlıkta ve kartta görünür; değiştirmeden önce onay istenir.
export default function PrivacyForm({ profile, disabled, onBusyChange, onSaved }) {
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)
  const locked = useRef(false), dialog = useRef(null), cancelButton = useRef(null)
  const current = OPTIONS.find(option => option.value === Boolean(profile.is_public))
  useEffect(() => {
    if (!pending) return
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    cancelButton.current?.focus()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [pending])
  async function change(is_public) {
    if (locked.current || disabled || Boolean(profile.is_public) === is_public) return
    locked.current = true; setBusy(true); onBusyChange(true); setError('')
    try {
      const saved = await request('/api/collection/social/privacy', undefined, { method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({is_public,revision:profile.revision}) })
      onSaved(saved)
      setPending(null)
    } catch (err) { setError(err.message) }
    finally { locked.current = false; setBusy(false); onBusyChange(false) }
  }
  return <section className="profile-password" aria-label="Hesap gizliliği">
    <button type="button" className="password-toggle" disabled={disabled} aria-expanded={expanded} aria-controls="profile-privacy-options" onClick={() => setExpanded(value => !value)}>
      <span>Hesap gizliliği</span>
      <span className="privacy-current">{current.title}<ChevronDown aria-hidden="true" className="password-toggle-icon" /></span>
    </button>
    <div id="profile-privacy-options" hidden={!expanded}>
      <div className="privacy-options" role="radiogroup" aria-label="Gizlilik seçenekleri">
        {OPTIONS.map(option => {
          const selected = option.value === current.value
          return <button type="button" role="radio" key={option.title} className="privacy-option" aria-checked={selected} disabled={disabled}
            onClick={() => { if (!selected) { setError(''); setPending(option) } }}>
            <option.Icon aria-hidden="true" className="privacy-option-icon" />
            <span className="privacy-option-text"><strong>{option.title}</strong><small>{option.text}</small>
              {selected && <span className="privacy-option-badge"><CircleCheck aria-hidden="true" />Şu an seçili</span>}</span>
          </button>
        })}
      </div>
      {error && !pending && <p role="alert" className="auth-error">{error}</p>}
    </div>
    {pending && <dialog ref={dialog} className="delete-dialog" aria-labelledby="privacy-confirm-title" onCancel={event => { event.preventDefault(); if (!busy) setPending(null) }}>
      <span className="confirm-symbol" aria-hidden="true"><pending.Icon /></span>
      <h2 id="privacy-confirm-title">{pending.confirm}</h2>
      <p>{pending.detail}</p>
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={() => setPending(null)}>Vazgeç</button>
        <button type="button" className="btn-save" disabled={busy} onClick={() => change(pending.value)}>{busy ? 'Kaydediliyor…' : pending.action}</button>
      </div>
    </dialog>}
  </section>
}
