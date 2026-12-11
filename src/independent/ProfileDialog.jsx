import { useEffect, useRef, useState } from 'react'
import { normalizeUsername, validateUsername } from '../utils/username'
import { request } from './client'
import PasswordForm from './PasswordForm'
import PrivacyForm from './PrivacyForm'
import MyComments from './MyComments'
import AdminContent from './AdminContent'
import { Avatar } from '../components/ui'

export default function ProfileDialog({ onSaved }) {
  const locked = useRef(false)
  const [profile, setProfile] = useState(null), [error, setError] = useState(null)
  const [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0)
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false)
  const [usernameTouched, setUsernameTouched] = useState(false)
  const photoInput = useRef(null)
  const usernameError = usernameTouched && profile ? validateUsername(profile.username) : null
  async function photoChange(file) {
    if (locked.current) return
    if (file && file.size > 5 * 1024 * 1024) { setError(new Error('Fotoğraf en fazla 5 MB olabilir.')); return }
    locked.current = true; setBusy(true); setError(null)
    try {
      const data = await request('/api/collection/profile/photo', undefined, {
        method: file ? 'PUT' : 'DELETE',
        headers: { 'X-Profile-Revision': String(profile.revision), ...(file ? { 'Content-Type': file.type } : {}) },
        ...(file ? { body: file } : {}),
      })
      // Preserve unsaved text fields while advancing the shared profile revision.
      setProfile(previous => ({ ...previous, has_photo: data.profile.has_photo, revision: data.profile.revision }))
      onSaved(data.profile)
    } catch (err) { setError(err) }
    finally { locked.current = false; setBusy(false) }
  }
  useEffect(() => {
    const controller = new AbortController()
    setProfile(null); setError(null)
    request('/api/collection/profile', controller.signal).then(data => {
      if (!controller.signal.aborted) setProfile(data.profile)
    }).catch(err => { if (!controller.signal.aborted) setError(err) })
    return () => controller.abort()
  }, [attempt])
  async function submit(event) {
    event.preventDefault()
    if (locked.current) return
    const validation = validateUsername(profile.username)
    if (validation) { setUsernameTouched(true); return }
    locked.current = true; setBusy(true); setError(null)
    try {
      const { username, display_name, bio, revision } = profile
      const data = await request('/api/collection/profile', undefined, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, display_name, bio, revision }) })
      onSaved(data.profile); setProfile(data.profile)
    } catch (err) { setError(err) }
    finally { locked.current = false; setBusy(false) }
  }
  const set = (key, value) => setProfile(previous => ({ ...previous, [key]: value }))
  return <section className="workspace-subpage workspace-profile" aria-label="Profilim">
    {!profile && !error && <p role="status">Profil yükleniyor…</p>}
    {profile && <form className="add-form profile-form" onSubmit={submit}><fieldset disabled={busy} style={{ border: 0, padding: 0 }}>
      <div className="independent-avatar-controls">
        <Avatar className="independent-avatar" name={profile.display_name || profile.username} src={profile.has_photo ? `/api/collection/profile/photo?v=${profile.revision}` : null} />
        <div className="workspace-photo-options">
          <button type="button" className="btn-cancel" aria-expanded={photoMenuOpen} aria-controls="profile-photo-options" onClick={() => setPhotoMenuOpen(value => !value)}>Profil fotoğrafını değiştir</button>
          <div id="profile-photo-options" hidden={!photoMenuOpen}>
            <button type="button" className="btn-cancel" onClick={() => photoInput.current?.click()}>Fotoğraf yükle</button>
            <button type="button" className="btn-cancel" disabled={!profile.has_photo} onClick={() => { setPhotoMenuOpen(false); photoChange(null) }}>Fotoğrafı kaldır</button>
          </div>
          <input ref={photoInput} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) { setPhotoMenuOpen(false); photoChange(file) } }} />
        </div>
      </div>
      <label>Kullanıcı adı<input autoCapitalize="none" autoCorrect="off" spellCheck={false} value={profile.username} onBlur={() => setUsernameTouched(true)} onChange={event => set('username', normalizeUsername(event.target.value))} aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? 'profile-username-error' : undefined} /></label>
      {usernameError && <p id="profile-username-error" className="auth-error" role="alert">{usernameError}</p>}
      <label>Ad soyad<input required maxLength={80} autoComplete="name" value={profile.display_name} onChange={event => set('display_name', event.target.value)} /></label>
      <label>Biyografi<textarea className="workspace-profile-bio" maxLength={160} rows={2} value={profile.bio} onChange={event => set('bio', event.target.value)} /></label>
    </fieldset><div className="modal-actions"><button type="button" className="btn-cancel" disabled={busy} onClick={() => setAttempt(value => value + 1)}>Vazgeç</button><button type="submit" className="btn-save" disabled={busy}>{busy ? 'Kaydediliyor…' : 'Kaydet'}</button></div></form>}
    {error && <div className="auth-error" role="alert"><p>{error.message}</p>{error.status === 401 ? <a href="/auth">Giriş yap</a> : <button type="button" className="btn-cancel" disabled={busy} onClick={() => setAttempt(value => value + 1)}>{profile ? 'Değişikliklerden vazgeç ve güncel profili yükle' : 'Tekrar dene'}</button>}</div>}
    {profile && <PrivacyForm profile={profile} disabled={busy} onBusyChange={value => { locked.current = value; setBusy(value) }} onSaved={saved => { setProfile(previous => ({ ...previous, is_public:saved.is_public, revision:saved.revision })); onSaved(saved) }} />}
    {profile && <PasswordForm disabled={busy} onBusyChange={value => { locked.current = value; setBusy(value) }} />}
    {profile && <MyComments disabled={busy} onBusyChange={value => { locked.current = value; setBusy(value) }} />}
    {profile && <AdminContent disabled={busy} onBusyChange={value=>{locked.current=value;setBusy(value)}}/>}
  </section>
}
