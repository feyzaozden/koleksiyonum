import { useRef, useState } from 'react'
import { request } from './client'

export default function PrivacyForm({ profile, disabled, onBusyChange, onSaved }) {
  const [error, setError] = useState('')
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
  return <fieldset disabled={disabled} className="social-privacy"><legend>Hesap gizliliği</legend>
    <label><input type="radio" name="privacy" checked={!profile.is_public} onChange={() => change(false)} /> Gizli hesap</label>
    <label><input type="radio" name="privacy" checked={profile.is_public} onChange={() => change(true)} /> Açık hesap</label>
    {error && <p role="alert">{error}</p>}
  </fieldset>
}
