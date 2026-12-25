// Profilim'de "2026 özetim" satırı: yıl boyunca özeti buradan açarsın. 1 Ocak'tan önce ne zaman açılacağı yazar;
// yöneticiye ayrıca yılın şimdiye kadarki hâliyle önizleme düğmesi ve özet müziğini yükleme düğmesi görünür.
import { useEffect, useRef, useState } from 'react'
import { BookOpen, Eye, Music } from 'lucide-react'
import { hasYearSummaryMusic, openYearSummary, readYearSummary, uploadYearSummaryMusic } from './yearSummaryClient.js'
import { t } from '../i18n/index.js'

export default function YearSummaryCard({ disabled }) {
  const [status, setStatus] = useState(null)
  const [music, setMusic] = useState(null), [musicBusy, setMusicBusy] = useState(false), [notice, setNotice] = useState(''), [error, setError] = useState('')
  const fileInput = useRef(null)
  useEffect(() => {
    const controller = new AbortController()
    readYearSummary('status', controller.signal).then(data => {
      if (controller.signal.aborted) return
      setStatus(data)
      if (data.admin) hasYearSummaryMusic(controller.signal).then(found => { if (!controller.signal.aborted) setMusic(found) }).catch(() => {})
    }).catch(() => {})
    return () => controller.abort()
  }, [])
  async function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setMusicBusy(true); setNotice(''); setError('')
    try { await uploadYearSummaryMusic(file); setMusic(true); setNotice(t('Müzik yüklendi. Özet bu sitede artık bu müzikle açılır.')) }
    catch (err) { setError(err.message) }
    finally { setMusicBusy(false) }
  }
  if (!status || (!status.available && !status.admin)) return null
  const label = t('{year} özetim', { year: status.year })
  return <section className="profile-password" aria-label={label}>
    <div className="privacy-row">
      <span>{label}</span>
      {status.available
        ? <button type="button" className="btn-cancel" disabled={disabled} onClick={() => openYearSummary()}><BookOpen aria-hidden="true" />{t('Özetimi aç')}</button>
        : <small className="year-summary-when">{t('1 Ocak {next} 00:00’da açılır', { next: status.year + 1 })}</small>}
    </div>
    {status.admin && <div className="letter-admin">
      {!status.available && <p>{t('Yalnızca yöneticiler görür: yılın özeti şimdiye kadarki verinle. Hiçbir şey kaydedilmez, kimseye gitmez.')}</p>}
      {music !== null && <p>{music
        ? t('Özet müziği bu sitede yüklü.')
        : t('Özet müziği bu sitede henüz yüklenmedi; özet müziksiz açılır. Müzik açık depoya konmaz, test sitesine ve canlı siteye ayrı ayrı buradan yüklenir.')}</p>}
      {notice && <p role="status" className="letter-admin-notice">{notice}</p>}
      {error && <p role="alert" className="auth-error">{error}</p>}
      <div className="letter-admin-actions">
        {!status.available && <button type="button" className="btn-cancel" disabled={disabled} onClick={() => openYearSummary({ preview: true })}><Eye aria-hidden="true" />{t('Yılın özetini önizle')}</button>}
        <button type="button" className="btn-cancel" disabled={disabled || musicBusy} onClick={() => fileInput.current?.click()}>
          <Music aria-hidden="true" />{musicBusy ? t('Müzik yükleniyor…') : music ? t('Müziği değiştir') : t('Müziği yükle')}
        </button>
        <input ref={fileInput} type="file" accept="audio/mpeg,.mp3" hidden onChange={upload} />
      </div>
    </div>}
  </section>
}
