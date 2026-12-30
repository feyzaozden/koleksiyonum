// Profilin ⋯ menüsündeki "Bilgi": kayıt tarihi, arkadaş olunan tarih ve hesabın gizli mi açık mı olduğu.
import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import { DateText } from '../components/ui'
import { t } from '../i18n/index.js'

export default function ProfileInfo({ profile, name, onClose }) {
  const dialog = useRef(null), headingId = useId()
  useEffect(() => {
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  return <dialog ref={dialog} className="profile-friends-dialog" aria-labelledby={headingId}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="profile-friends-head">
      <div className="profile-friends-heading"><h2 id={headingId}>{t('Bilgi')}</h2><p title={name}>{name}</p></div>
      <button type="button" className="icon-button" onClick={onClose} aria-label={t('Kapat')}><X aria-hidden="true" /></button>
    </div>
    <dl className="profile-info">
      {profile.joined_at && <div><dt>{t('Kayıt tarihi')}</dt><dd><DateText value={profile.joined_at} /></dd></div>}
      {profile.friends_since && <div><dt>{t('Arkadaş olduğunuz tarih')}</dt><dd><DateText value={profile.friends_since} /></dd></div>}
      <div><dt>{t('Hesap')}</dt><dd>{profile.is_public ? t('Herkese açık') : t('Gizli hesap')}</dd></div>
    </dl>
  </dialog>
}
