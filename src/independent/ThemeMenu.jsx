import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Monitor, Moon, Sun } from 'lucide-react'
import { setTheme, useTheme } from '../utils/theme'
import { t, tc } from '../i18n/index.js'

const OPTIONS = [
  { value: 'light', title: tc('tema', 'Açık'), Icon: Sun },
  { value: 'dark', title: t('Koyu'), Icon: Moon },
  { value: 'system', title: t('Sistem'), text: t('Cihazının ayarına göre'), Icon: Monitor },
]

// Görünüm seçici. compact: üst çubuktaki ikon düğmesi; değilse Profilim'deki "Görünüm" satırı.
export default function ThemeMenu({ compact = false, disabled = false }) {
  const mode = useTheme()
  const [open, setOpen] = useState(false)
  const root = useRef(null), button = useRef(null), menuId = useId()
  const current = OPTIONS.find(option => option.value === mode)
  useEffect(() => {
    if (!open) return
    root.current.querySelector('[aria-checked="true"]')?.focus()
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false) }
    const keys = event => {
      if (event.key === 'Escape') { setOpen(false); button.current?.focus() }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault()
        const list = [...root.current.querySelectorAll('[role="menuitemradio"]')]
        const index = list.indexOf(document.activeElement)
        list[(index + (event.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length]?.focus()
      }
    }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', keys)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', keys) }
  }, [open])
  const menu = open && <div className="menu-select-panel privacy-menu-panel" role="menu" id={menuId} aria-label={t('Görünüm')}>
    {OPTIONS.map(option => {
      const selected = option.value === mode
      return <button type="button" role="menuitemradio" key={option.value} aria-checked={selected}
        onClick={() => { setOpen(false); setTheme(option.value); button.current?.focus() }}>
        <option.Icon aria-hidden="true" className="privacy-menu-icon" />
        <span className="privacy-menu-text"><strong>{option.title}</strong>{option.text && <small>{option.text}</small>}</span>
        {selected && <Check aria-hidden="true" />}
      </button>
    })}
  </div>
  if (compact) return <div className="menu-select privacy-menu" ref={root}>
    <button type="button" ref={button} className="top-button top-icon-button" aria-label={t('Görünüm: {mode}', { mode: current.title })} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} onClick={() => setOpen(value => !value)}>
      <current.Icon aria-hidden="true" className="workspace-nav-icon" />
    </button>
    {menu}
  </div>
  return <section className="profile-password" aria-label={t('Görünüm')}>
    <div className="privacy-row">
      <span id="profile-theme-label">{t('Görünüm')}</span>
      <div className="menu-select privacy-menu" ref={root}>
        <button type="button" ref={button} className="menu-select-button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? menuId : undefined} aria-describedby="profile-theme-label" disabled={disabled}
          onClick={() => setOpen(value => !value)}>
          <current.Icon aria-hidden="true" className="privacy-menu-icon" /><strong>{current.title}</strong><ChevronDown aria-hidden="true" />
        </button>
        {menu}
      </div>
    </div>
  </section>
}
