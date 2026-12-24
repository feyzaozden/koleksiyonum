import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Languages } from 'lucide-react'
import { lang, setLang, t } from '../i18n/index.js'

// Dil adları her dilde kendi yazımıyla görünür; seçim tarayıcıda saklanır ve sayfa yeniden yüklenir.
const OPTIONS = [
  { value: 'tr', title: 'Türkçe' },
  { value: 'en', title: 'English' },
]

// Profilim'de dil satırı: "Hesap gizliliği" ile aynı açılır menü.
export default function LanguageForm({ disabled }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRoot = useRef(null), menuButton = useRef(null), menuId = useId()
  const current = OPTIONS.find(option => option.value === lang)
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
  return <section className="profile-password" aria-label={t('Dil')}>
    <div className="privacy-row">
      <span id="profile-language-label">{t('Dil')}</span>
      <div className="menu-select privacy-menu" ref={menuRoot}>
        <button type="button" ref={menuButton} className="menu-select-button" aria-haspopup="menu" aria-expanded={menuOpen} aria-controls={menuId} aria-describedby="profile-language-label" disabled={disabled}
          onClick={() => setMenuOpen(value => !value)}>
          <Languages aria-hidden="true" className="privacy-menu-icon" /><strong>{current.title}</strong><ChevronDown aria-hidden="true" />
        </button>
        {menuOpen && <div className="menu-select-panel privacy-menu-panel" role="menu" id={menuId} aria-label={t('Dil')}>
          {OPTIONS.map(option => {
            const selected = option.value === current.value
            return <button type="button" role="menuitemradio" key={option.value} lang={option.value} aria-checked={selected}
              onClick={() => { setMenuOpen(false); if (selected) menuButton.current?.focus(); else setLang(option.value) }}>
              <span className="privacy-menu-text"><strong>{option.title}</strong></span>
              {selected && <Check aria-hidden="true" />}
            </button>
          })}
        </div>}
      </div>
    </div>
  </section>
}
