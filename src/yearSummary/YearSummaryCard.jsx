// Profilim'de "2026 özetim" satırı: yıl boyunca özeti buradan açarsın; 1 Ocak'tan önce ne zaman açılacağı yazar.
// Yöneticinin önizleme ve müzik düğmeleri Admin › Özetler'dedir (YearSummaryAdmin).
import { useEffect, useRef, useState } from 'react'
import { BookOpen, Eye, Music } from 'lucide-react'
import { hasYearSummaryMusic, openYearSummary, readYearSummary, uploadYearSummaryMusic } from './yearSummaryClient.js'
import { t } from '../i18n/index.js'

function useYearStatus() {
  const [status, setStatus] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    readYearSummary('status', controller.signal).then(data => { if (!controller.signal.aborted) setStatus(data) }).catch(() => {})
    return () => controller.abort()
  }, [])
  return status
}

export default function YearSummaryCard({ disabled }) {
  const status = useYearStatus()
  if (!status || (!status.available && !status.admin)) return null
  const label = t('{year} özetim', { year: status.year })
  return <section className="profile-password" aria-label={label}>
    <div className="privacy-row">
      <span>{label}</span>
      {status.available
        ? <button type="button" className="btn-cancel" disabled={disabled} onClick={() => openYearSummary()}><BookOpen aria-hidden="true" />{t('Özetimi aç')}</button>
        : <small className="year-summary-when">{t('1 Ocak {next} 00:00’da açılır', { next: status.year + 1 })}</small>}
    </div>
  </section>
}

// Admin › Özetler › Yıllık özet: 1 Ocak'tan önce yılın şimdiye kadarki hâliyle önizleme ve özet müziği.
// Müzik açık depoya konmaz; her site (test, canlı) kendi veritabanında tutar.
export function YearSummaryAdmin({ disabled }) {
  const status = useYearStatus()
  const [music, setMusic] = useState(null), [busy, setBusy] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState('')
  const fileInput = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    hasYearSummaryMusic(controller.signal).then(found => { if (!controller.signal.aborted) setMusic(found) }).catch(() => {})
    return () => controller.abort()
  }, [])
  async function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy(true); setNotice(''); setError('')
    try { await uploadYearSummaryMusic(file); setMusic(true); setNotice(t('Müzik yüklendi. Özet bu sitede artık bu müzikle açılır.')) }
    catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  if (!status) return null
  return <div className="letter-admin">
    <p>{status.available
      ? t('{year} özeti herkese açıldı; Profilim’deki “{year} özetim” satırından açılır.', { year: status.year })
      : t('Yılın özeti şimdiye kadarki verinle. Hiçbir şey kaydedilmez, kimseye gitmez. 1 Ocak {next} 00:00’da herkese açılır.', { next: status.year + 1 })}</p>
    {music !== null && <p>{music
      ? t('Özet müziği bu sitede yüklü.')
      : t('Özet müziği bu sitede henüz yüklenmedi; özet müziksiz açılır. Müzik açık depoya konmaz, test sitesine ve canlı siteye ayrı ayrı buradan yüklenir.')}</p>}
    {notice && <p role="status" className="letter-admin-notice">{notice}</p>}
    {error && <p role="alert" className="auth-error">{error}</p>}
    <div className="letter-admin-actions">
      {!status.available && <button type="button" className="btn-cancel" disabled={disabled} onClick={() => openYearSummary({ preview: true })}><Eye aria-hidden="true" />{t('Yılın özetini önizle')}</button>}
      <button type="button" className="btn-cancel" disabled={disabled || busy} onClick={() => fileInput.current?.click()}>
        <Music aria-hidden="true" />{busy ? t('Müzik yükleniyor…') : music ? t('Müziği değiştir') : t('Müziği yükle')}
      </button>
      <input ref={fileInput} type="file" accept="audio/mpeg,.mp3" hidden onChange={upload} />
    </div>
  </div>
}
