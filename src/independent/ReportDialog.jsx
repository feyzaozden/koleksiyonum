import { useEffect, useRef, useState } from 'react'
import { Flag } from 'lucide-react'
import { request } from './client'
import { t } from '../i18n/index.js'

const reasons = [['insult', t('Küfür veya hakaret')], ['spoiler', t('Sürprizbozan')], ['spam', t('Reklam veya spam')], ['other', t('Diğer')]]

/** Yorumu şikâyet et: neden seçilir, yöneticiye düşer. */
export default function ReportDialog({ comment, onClose }) {
  const dialog = useRef(null), locked = useRef(false)
  const [reason, setReason] = useState('insult'), [busy, setBusy] = useState(false), [error, setError] = useState(''), [done, setDone] = useState(false)
  useEffect(() => {
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  async function send(event) {
    event.preventDefault()
    if (locked.current) return
    locked.current = true; setBusy(true); setError('')
    try {
      await request('/api/collection/moderation/report', undefined, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ comment_id: comment.id, reason }) })
      setDone(true)
    } catch (err) { setError(err.message) } finally { locked.current = false; setBusy(false) }
  }
  const id = 'report-title-' + comment.id
  return <dialog ref={dialog} className="delete-dialog report-dialog" aria-labelledby={id} onKeyDown={event => { if (event.key === 'Escape') event.stopPropagation() }}
    onClick={event => { if (event.target === event.currentTarget && !busy) onClose() }} onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
    <h2 id={id}>{done ? t('Şikâyetin iletildi') : t('Bu yorumu şikâyet et')}</h2>
    {done ? <>
      <p role="status">{t('Yönetici yorumu inceleyecek.')}</p>
      <div className="modal-actions"><button type="button" className="btn-cancel" autoFocus onClick={onClose}>{t('Kapat')}</button></div>
    </> : <form onSubmit={send}>
      <p>{t('Yönetici yorumu görecek. Yorumu yazan kişiye senin şikâyet ettiğin söylenmez.')}</p>
      <fieldset className="report-reasons" disabled={busy}><legend className="sr-only">{t('Neden')}</legend>
        {reasons.map(([value, label]) => <label key={value}><input type="radio" name={id} value={value} checked={reason === value} onChange={() => setReason(value)} /><span>{label}</span></label>)}
      </fieldset>
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="modal-actions"><button type="button" className="btn-cancel" disabled={busy} onClick={onClose}>{t('Vazgeç')}</button><button type="submit" className="btn-save" disabled={busy}><Flag aria-hidden="true" />{busy ? t('Gönderiliyor…') : t('Şikâyet et')}</button></div>
    </form>}
  </dialog>
}
