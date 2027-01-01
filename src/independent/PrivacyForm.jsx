import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { LockIcon } from '../components/AnimatedIcons'
import { request } from './client'
import { t } from '../i18n/index.js'

const OPTIONS = [
  { value: false, title: t('Gizli hesap'), short: t('Gizli'), text: t('Profilini ve koleksiyonunu yalnızca arkadaşların görebilir.'),
    confirm: t('Hesabın gizli olsun mu?'), detail: t('Arkadaşın olmayan kişiler profilini ve koleksiyonunu artık göremez.'), action: t('Evet, gizli yap') },
  { value: true, title: t('Açık hesap'), short: t('Açık'), text: t('Herkes profilini ve koleksiyonunu görebilir.'),
    confirm: t('Hesabın açık olsun mu?'), detail: t('Arkadaşın olmayan kişiler de profilini ve koleksiyonunu görebilir.'), action: t('Evet, açık yap') },
]

// Hesap gizliliği: tek satır; sağdaki "Gizli ⌄" düğmesi yanında küçük bir menü açar. Değiştirmeden önce onay istenir.
export default function PrivacyForm({ profile, disabled, onBusyChange, onSaved }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const locked = useRef(false), dialog = useRef(null), cancelButton = useRef(null), menuRoot = useRef(null), menuButton = useRef(null), menuId = useId()
  const current = OPTIONS.find(option => option.value === Boolean(profile.is_public))
  useEffect(() => {
    if (!pending) return
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    cancelButton.current?.focus()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [pending])
  // Menü: dışına tıklayınca ya da Esc ile kapanır; ok tuşlarıyla seçenekler arasında gezilir.
  useEffect(() => {
    if (!menuOpen) return
    menuRoot.current.querySelector('[aria-checked="true"]')?.focus()
    const outside = event => { if (!menuRoot.current?.contains(event.target)) setMenuOpen(false) }
    const keys = event => {
      if (event.key === 'Escape') { setMenuOpen(false); menuButton.current?.focus() }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const list = [...menuRoot.current.querySelectorAll('[role="menuitemradio"]')]
        const index = list.indexOf(document.activeElement)
        list[(index + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
      }
    }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', keys)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', keys) }
  }, [menuOpen])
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
  return <section className="profile-password" aria-label={t('Hesap gizliliği')}>
    <div className="privacy-row">
      <span id="profile-privacy-label">{t('Hesap gizliliği')}</span>
      <div className="menu-select privacy-menu" ref={menuRoot}>
        <button type="button" ref={menuButton} className="menu-select-button" aria-haspopup="menu" aria-expanded={menuOpen} aria-controls={menuId} aria-describedby="profile-privacy-label" disabled={disabled}
          onClick={() => setMenuOpen(value => !value)}>
          <span className="privacy-menu-icon"><LockIcon open={current.value} /></span><strong>{current.short}</strong><ChevronDown aria-hidden="true" />
        </button>
        {menuOpen && <div className="menu-select-panel privacy-menu-panel" role="menu" id={menuId} aria-label={t('Hesap gizliliği')}>
          {OPTIONS.map(option => {
            const selected = option.value === current.value
            return <button type="button" role="menuitemradio" key={option.title} aria-checked={selected}
              onClick={() => { setMenuOpen(false); if (selected) { menuButton.current?.focus(); return } setError(''); setPending(option) }}>
              <span className="privacy-menu-icon"><LockIcon open={option.value} /></span>
              <span className="privacy-menu-text"><strong>{option.title}</strong><small>{option.text}</small></span>
              {selected && <Check aria-hidden="true" />}
            </button>
          })}
        </div>}
      </div>
    </div>
    {error && !pending && <p role="alert" className="auth-error privacy-error">{error}</p>}
    {pending && <dialog ref={dialog} className="delete-dialog" aria-labelledby="privacy-confirm-title" onCancel={event => { event.preventDefault(); if (!busy) setPending(null) }}>
      <span className="confirm-symbol" aria-hidden="true"><pending.Icon /></span>
      <h2 id="privacy-confirm-title">{pending.confirm}</h2>
      <p>{pending.detail}</p>
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} type="button" className="btn-cancel" disabled={busy} onClick={() => setPending(null)}>{t('Vazgeç')}</button>
        <button type="button" className="btn-save" disabled={busy} onClick={() => change(pending.value)}>{busy ? t('Kaydediliyor…') : pending.action}</button>
      </div>
    </dialog>}
  </section>
}
