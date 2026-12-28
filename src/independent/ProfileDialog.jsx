import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { normalizeUsername, validateUsername } from '../utils/username'
import { request } from './client'
import PasswordForm from './PasswordForm'
import PrivacyForm from './PrivacyForm'
import LanguageForm from './LanguageForm'
import LetterForm from './LetterForm'
import YearSummaryCard from '../yearSummary/YearSummaryCard'
import ThemeMenu from './ThemeMenu'
import MyComments from './MyComments'
import LikedItems from './LikedItems'
import DeleteAccount from './DeleteAccount'
import AdminContent from './AdminContent'
import { Avatar } from '../components/ui'
import { ImageUp, Trash2, X } from 'lucide-react'
import { t } from '../i18n/index.js'

/** Tek satırla başlar, yazdıkça (ve satır kaydıkça) uzar. */
function GrowingTextarea({ value, ...props }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const element = ref.current
    const fit = () => { element.style.height = 'auto'; element.style.height = element.scrollHeight + element.offsetHeight - element.clientHeight + 'px' }
    fit()
    const observer = new ResizeObserver(() => fit())
    observer.observe(element.parentElement)
    return () => observer.disconnect()
  }, [value])
  return <textarea ref={ref} rows={1} value={value} {...props} />
}

/** "Profil fotoğrafını değiştir" penceresi: Fotoğraf yükle / Fotoğrafı kaldır. */
function PhotoDialog({ hasPhoto, onFile, onRemove, onClose }) {
  const dialog = useRef(null), input = useRef(null)
  useEffect(() => {
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  return <dialog ref={dialog} className="delete-dialog photo-dialog" aria-labelledby="photo-dialog-title" onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="photo-dialog-head"><h2 id="photo-dialog-title">{t('Profil fotoğrafı')}</h2><button type="button" className="icon-button" aria-label={t('Kapat')} onClick={onClose}><X aria-hidden="true" /></button></div>
    <div className="photo-dialog-options">
      <input ref={input} hidden type="file" accept="image/jpeg,image/png,image/webp" onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (file) onFile(file) }} />
      <button type="button" onClick={() => input.current?.click()}><ImageUp aria-hidden="true" /><span><strong>{t('Fotoğraf yükle')}</strong><small>{t('JPG, PNG veya WebP, en fazla 5 MB')}</small></span></button>
      <button type="button" className="is-danger" disabled={!hasPhoto} onClick={onRemove}><Trash2 aria-hidden="true" /><span><strong>{t('Fotoğrafı kaldır')}</strong><small>{hasPhoto ? t('Baş harfin gösterilir') : t('Şu an fotoğraf yok')}</small></span></button>
    </div>
  </dialog>
}

export default function ProfileDialog({ onSaved }) {
  const locked = useRef(false)
  const [profile, setProfile] = useState(null), [savedProfile, setSavedProfile] = useState(null), [error, setError] = useState(null), [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false), [attempt, setAttempt] = useState(0)
  const [photoMenuOpen, setPhotoMenuOpen] = useState(false)
  // Yorumlarım ve Beğendiğim içerikler aynı anda açılmaz: ekranda tek arama kutusu olur.
  const [section, setSection] = useState(null)
  const [usernameTouched, setUsernameTouched] = useState(false)
  const usernameError = usernameTouched && profile ? validateUsername(profile.username) : null
  async function photoChange(file) {
    if (locked.current) return
    if (file && file.size > 5 * 1024 * 1024) { setError(new Error(t('Fotoğraf en fazla 5 MB olabilir.'))); return }
    locked.current = true; setBusy(true); setError(null); setNotice('')
    try {
      const data = await request('/api/collection/profile/photo', undefined, {
        method: file ? 'PUT' : 'DELETE',
        headers: { 'X-Profile-Revision': String(profile.revision), ...(file ? { 'Content-Type': file.type } : {}) },
        ...(file ? { body: file } : {}),
      })
      // Preserve unsaved text fields while advancing the shared profile revision.
      setProfile(previous => ({ ...previous, has_photo: data.profile.has_photo, revision: data.profile.revision }))
      setSavedProfile(previous => previous ? { ...previous, has_photo: data.profile.has_photo, revision: data.profile.revision } : data.profile)
      setNotice(file ? t('Profil fotoğrafın güncellendi.') : t('Profil fotoğrafın kaldırıldı.'))
      onSaved(data.profile)
    } catch (err) { setError(err) }
    finally { locked.current = false; setBusy(false) }
  }
  useEffect(() => {
    const controller = new AbortController()
    setProfile(null); setSavedProfile(null); setError(null); setNotice('')
    request('/api/collection/profile', controller.signal).then(data => {
      if (!controller.signal.aborted) { setProfile(data.profile); setSavedProfile(data.profile) }
    }).catch(err => { if (!controller.signal.aborted) setError(err) })
    return () => controller.abort()
  }, [attempt])
  async function submit(event) {
    event.preventDefault()
    if (locked.current) return
    const validation = validateUsername(profile.username)
    if (validation) { setUsernameTouched(true); return }
    locked.current = true; setBusy(true); setError(null); setNotice('')
    try {
      const { username, display_name, bio, revision } = profile
      const data = await request('/api/collection/profile', undefined, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, display_name, bio, revision }) })
      onSaved(data.profile); setProfile(data.profile); setSavedProfile(data.profile); setNotice(t('Profilin güncellendi.'))
    } catch (err) { setError(err) }
    finally { locked.current = false; setBusy(false) }
  }
  const dirty = Boolean(profile && savedProfile && (profile.username !== savedProfile.username || profile.display_name !== savedProfile.display_name || (profile.bio || '') !== (savedProfile.bio || '')))
  const set = (key, value) => { setNotice(''); setProfile(previous => ({ ...previous, [key]: value })) }
  return <section className="workspace-subpage workspace-profile" aria-label={t('Profilim')}>
    {!profile && !error && <p role="status">{t('Profil yükleniyor…')}</p>}
    {profile && <form className="add-form profile-form" onSubmit={submit}><fieldset disabled={busy}>
      <div className="independent-avatar-controls">
        <Avatar className="independent-avatar" name={profile.display_name || profile.username} src={profile.has_photo ? `/api/collection/profile/photo?v=${profile.revision}` : null} />
        <div className="workspace-photo-options">
          <button type="button" className="btn-cancel" aria-haspopup="dialog" onClick={() => setPhotoMenuOpen(true)}>{t('Profil fotoğrafını değiştir')}</button>
          {photoMenuOpen && <PhotoDialog hasPhoto={profile.has_photo} onClose={() => setPhotoMenuOpen(false)}
            onFile={file => { setPhotoMenuOpen(false); photoChange(file) }} onRemove={() => { setPhotoMenuOpen(false); photoChange(null) }} />}
        </div>
      </div>
      <label>{t('Kullanıcı adı')}<input autoCapitalize="none" autoCorrect="off" spellCheck={false} value={profile.username} onBlur={() => setUsernameTouched(true)} onChange={event => set('username', normalizeUsername(event.target.value))} aria-invalid={Boolean(usernameError)} aria-describedby={usernameError ? 'profile-username-error' : undefined} /></label>
      {usernameError && <p id="profile-username-error" className="auth-error" role="alert">{usernameError}</p>}
      <label>{t('Ad soyad')}<input required maxLength={80} autoComplete="name" value={profile.display_name} onChange={event => set('display_name', event.target.value)} /></label>
      <label>{t('Biyografi')}<GrowingTextarea className="workspace-profile-bio" maxLength={160} value={profile.bio} onChange={event => set('bio', event.target.value)} /></label>
    </fieldset>{notice && <p role="status" className="admin-notice">{notice}</p>}<div className="modal-actions"><button type="button" className="btn-cancel" disabled={busy || !dirty} onClick={() => { setProfile(savedProfile); setUsernameTouched(false); setError(null); setNotice('') }}>{t('Vazgeç')}</button><button type="submit" className="btn-save" disabled={busy || !dirty}>{busy ? t('Kaydediliyor…') : t('Kaydet')}</button></div></form>}
    {error && <div className="auth-error" role="alert"><p>{error.message}</p>{error.status === 401 ? <a href="/auth#giris">{t('Giriş yap')}</a> : <button type="button" className="btn-cancel" disabled={busy} onClick={() => setAttempt(value => value + 1)}>{profile ? t('Değişikliklerden vazgeç ve güncel profili yükle') : t('Tekrar dene')}</button>}</div>}
    {profile && <PrivacyForm profile={profile} disabled={busy} onBusyChange={value => { locked.current = value; setBusy(value) }} onSaved={saved => { setProfile(previous => ({ ...previous, is_public:saved.is_public, revision:saved.revision })); setSavedProfile(previous => previous ? { ...previous, is_public:saved.is_public, revision:saved.revision } : saved); onSaved(saved) }} />}
    {profile && <ThemeMenu disabled={busy} />}
    {profile && <LanguageForm disabled={busy} />}
    {profile && <LetterForm disabled={busy} />}
    {profile && <YearSummaryCard disabled={busy} />}
    {profile && <PasswordForm disabled={busy} onBusyChange={value => { locked.current = value; setBusy(value) }} />}
    {profile && <MyComments open={section === 'comments'} onToggle={() => setSection(value => value === 'comments' ? null : 'comments')} disabled={busy} onBusyChange={value => { locked.current = value; setBusy(value) }} />}
    {profile && <LikedItems open={section === 'liked'} onToggle={() => setSection(value => value === 'liked' ? null : 'liked')} disabled={busy} />}
    {profile && <DeleteAccount disabled={busy} onBusyChange={value => { locked.current = value; setBusy(value) }} />}
    {profile && <AdminContent disabled={busy} name={profile.display_name || profile.username} onBusyChange={value=>{locked.current=value;setBusy(value)}}/>}
  </section>
}
