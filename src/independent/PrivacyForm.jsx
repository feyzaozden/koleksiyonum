import { useRef, useState } from 'react'
import { request } from './client'

export default function PrivacyForm({ profile, disabled, onBusyChange, onSaved }) {
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(false)
  const locked = useRef(false)
  async function change(is_public) {
    if (locked.current || disabled || profile.is_public === is_public) return
    locked.current = true; onBusyChange(true); setError('')
    try {
      const saved = await request('/api/collection/social/privacy', undefined, { method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({is_public,revision:profile.revision}) })
      onSaved(saved)
    } catch (err) { setError(err.message) }
    finally { locked.current = false; onBusyChange(false) }
  }
  return <section className="profile-password" aria-label="Hesap gizliliği">
    <button type="button" className="password-toggle" disabled={disabled} aria-expanded={expanded} aria-controls="profile-privacy-options" onClick={() => setExpanded(value => !value)}><span>Hesap gizliliği</span><span aria-hidden="true">{expanded ? '−' : '+'}</span></button>
    <div id="profile-privacy-options" hidden={!expanded}>
      <div className="workspace-privacy-options" role="group" aria-label="Gizlilik seçenekleri">
        <button type="button" className="btn-cancel" disabled={disabled} aria-pressed={!profile.is_public} onClick={() => change(false)}>Gizli hesap</button>
        <button type="button" className="btn-cancel" disabled={disabled} aria-pressed={profile.is_public} onClick={() => change(true)}>Açık hesap</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </div>
  </section>
}
