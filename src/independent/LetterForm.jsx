import { useEffect, useId, useRef, useState } from 'react'
import { BellOff, Check, ChevronDown, Eye, Mail, MonitorSmartphone } from 'lucide-react'
import { SendIcon } from '../components/AnimatedIcons'
import { LetterDialog } from './Letter'
import { readLetter, writeLetter } from './letterClient'
import { t } from '../i18n/index.js'

const OPTIONS = [
  { value: 'both', title: t('Sitede ve e-postayla'), text: t('Zarf, zil bildirimi ve e-posta'), Icon: Mail },
  { value: 'site', title: t('Yalnızca sitede'), text: t('Zarf ve zil bildirimi'), Icon: MonitorSmartphone },
  { value: 'off', title: t('Kapalı'), text: t('Mektup hazırlanmaz'), Icon: BellOff },
]

// Profilim'de "Aylık mektup" satırı: "Hesap gizliliği" ile aynı açılır menü. Seçim hemen kaydedilir.
// Yöneticinin örnek mektup düğmeleri Admin › Özetler'dedir (LetterAdmin).
export default function LetterForm({ disabled }) {
  const [mode, setMode] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRoot = useRef(null), menuButton = useRef(null), menuId = useId()
  useEffect(() => {
    const controller = new AbortController()
    readLetter('settings', {}, controller.signal).then(data => { if (!controller.signal.aborted) setMode(data.mode) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message) })
    return () => controller.abort()
  }, [])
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
  async function choose(value) {
    setMenuOpen(false); menuButton.current?.focus()
    if (value === mode) return
    const previous = mode
    setMode(value); setBusy(true); setError('')
    try { setMode((await writeLetter('settings-save', { mode: value })).mode) }
    catch (err) { setMode(previous); setError(err.message) }
    finally { setBusy(false) }
  }
  const current = OPTIONS.find(option => option.value === mode)
  const label = t('Aylık mektup')
  return <section className="profile-password" aria-label={label}>
    <div className="privacy-row">
      <span id="profile-letter-label">{label}</span>
      <div className="menu-select privacy-menu" ref={menuRoot}>
        <button type="button" ref={menuButton} className="menu-select-button" aria-haspopup="menu" aria-expanded={menuOpen} aria-controls={menuOpen ? menuId : undefined} aria-describedby="profile-letter-label" disabled={disabled || busy || !current}
          onClick={() => setMenuOpen(value => !value)}>
          {current ? <><current.Icon aria-hidden="true" className="privacy-menu-icon" /><strong>{current.title}</strong></> : <strong>{t('Yükleniyor…')}</strong>}<ChevronDown aria-hidden="true" />
        </button>
        {menuOpen && <div className="menu-select-panel privacy-menu-panel" role="menu" id={menuId} aria-label={label}>
          {OPTIONS.map(option => {
            const selected = option.value === mode
            return <button type="button" role="menuitemradio" key={option.value} aria-checked={selected} onClick={() => choose(option.value)}>
              <option.Icon aria-hidden="true" className="privacy-menu-icon" />
              <span className="privacy-menu-text"><strong>{option.title}</strong><small>{option.text}</small></span>
              {selected && <Check aria-hidden="true" />}
            </button>
          })}
        </div>}
      </div>
    </div>
    {error && <p role="alert" className="auth-error">{error}</p>}
  </section>
}

// Admin › Özetler › Aylık özet: bu ayın şimdiye kadarki mektubu ve örnek e-posta. Hiçbir şey kaydedilmez.
export function LetterAdmin({ disabled, name, onBusyChange }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [preview, setPreview] = useState(null)
  async function run(action) {
    if (busy) return
    setBusy(true); onBusyChange?.(true); setError(''); setNotice('')
    try { await action() } catch (err) { setError(err.message) } finally { setBusy(false); onBusyChange?.(false) }
  }
  const showPreview = () => run(async () => setPreview((await readLetter('preview')).letter))
  const mailPreview = () => run(async () => setNotice(t('Örnek e-posta {email} adresine gönderildi.', { email: (await writeLetter('preview-mail', {})).email })))
  return <div className="letter-admin">
    <p>{t('Bu ayın şimdiye kadarki mektubu. Hiçbir şey kaydedilmez, kimseye gitmez.')}</p>
    <div className="letter-admin-actions">
      <button type="button" className="btn-cancel" disabled={disabled || busy} onClick={showPreview}><Eye aria-hidden="true" />{t('Örnek mektubu gör')}</button>
      <button type="button" className="btn-cancel" disabled={disabled || busy} onClick={mailPreview}><SendIcon sent={busy} />{t('Bana örnek e-posta gönder')}</button>
    </div>
    {notice && <p role="status" className="letter-admin-notice">{notice}</p>}
    {error && <p role="alert" className="auth-error">{error}</p>}
    {preview && <LetterDialog letter={preview} name={name} onGo={() => { setPreview(null); location.hash = 'koleksiyonum' }} onClose={() => setPreview(null)} />}
  </div>
}
