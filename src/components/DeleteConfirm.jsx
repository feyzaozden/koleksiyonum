import { useEffect, useRef, useState } from 'react'
import { lang, t } from '../i18n/index.js'

export default function DeleteConfirm({ item, onCancel, onConfirm, playlist = false }) {
  const dialog = useRef(null)
  const cancelButton = useRef(null)
  const inFlight = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const element = dialog.current
    const previousFocus = document.activeElement
    element.showModal()
    cancelButton.current.focus()
    return () => {
      element.close()
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  async function confirm() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    try {
      await onConfirm(item.id)
      onCancel()
    } catch (err) {
      setError(t('Silinemedi. ') + (err.message || t('Lütfen tekrar dene.')))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <dialog ref={dialog} className="delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-description"
      onCancel={(event) => { event.preventDefault(); if (!inFlight.current) onCancel() }}>
      <div className="delete-dialog-symbol" aria-hidden="true">−</div>
      <p className="eyebrow">{playlist ? t('Çalma listesini sil') : t('Koleksiyondan kaldır')}</p>
      <h2 id="delete-title">{playlist ? t('Bu çalma listesini silmek istiyor musun?') : t('Bu öğeyi silmek istiyor musun?')}</h2>
      <p id="delete-description">{playlist ? lang === 'en' ? <>The <strong>{item.name}</strong> playlist will be deleted. Your songs stay in “My songs” and in your other playlists. This cannot be undone.</> : <><strong>{item.name}</strong> çalma listesi silinecek. Şarkıların “Eklediğim şarkılar” bölümünde ve diğer çalma listelerinde kalacak. Bu işlem geri alınamaz.</> : <><strong>{item.title}</strong>{' '}{t('koleksiyonundan, puanı ve notlarıyla birlikte silinecek. Bu işlem geri alınamaz.')}</>}</p>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <div className="modal-actions">
        <button ref={cancelButton} className="btn-cancel" disabled={busy} onClick={onCancel}>{t('Vazgeç')}</button>
        <button className="btn-danger" disabled={busy} onClick={confirm}>{busy ? t('Siliniyor…') : t('Evet, sil')}</button>
      </div>
    </dialog>
  )
}
