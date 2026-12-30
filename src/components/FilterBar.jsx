// Koleksiyonum araç çubuğu: solda tür sekmeleri ve hemen altında arama; sağda "Durum" ve "Sırala",
// altlarında "Yeni ekle". Müzikte Durum yok; onun yerinde "Yeni liste" (çalma listesi) durur.
import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Plus } from 'lucide-react'
import { TABS } from '../constants/tabs'
import { SearchField } from './ui'
import { t } from '../i18n/index.js'

const ITEM_SORTS = [
  ['added_newest', t('Son eklenen')],
  ['added_oldest', t('İlk eklenen')],
  ['newest', t('En yeni tarih')],
  ['oldest', t('En eski tarih')],
  ['az', 'A → Z'],
  ['za', 'Z → A'],
  ['rating_high', t('Yüksek puan')],
  ['rating_low', t('Düşük puan')],
]

const MUSIC_SORTS = [
  ['added_newest', t('Son eklenen')],
  ['added_oldest', t('İlk eklenen')],
  ['az', 'A → Z'],
  ['za', 'Z → A'],
  ['rating_high', t('Yüksek puan')],
  ['rating_low', t('Düşük puan')],
]

const SEARCH_LABELS = { kitap: t('Kitaplarında ara'), film: t('Filmlerinde ara'), dizi: t('Dizilerinde ara'), muzik: t('Müziklerinde ara') }

/** "Durum: Tümü ⌄" biçiminde açılır seçim; seçenekler menüde, yanında sayı. */
export function MenuSelect({ label, value, options, onChange, className = '' }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null), button = useRef(null), id = useId()
  const current = options.find(option => option.value === value) || options[0]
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
  return <div className={'menu-select' + (className ? ' ' + className : '')} ref={root}>
    <button type="button" ref={button} className="menu-select-button" aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}>
      <span className="menu-select-label">{label}:</span><strong>{current.label}</strong><ChevronDown aria-hidden="true" />
    </button>
    {open && <div className="menu-select-panel" role="menu" id={id} aria-label={label}>
      {options.map(option => <button type="button" role="menuitemradio" key={option.value} aria-checked={option.value === value}
        onClick={() => { onChange(option.value); setOpen(false); button.current?.focus() }}>
        <span>{option.label}</span>
        {option.count != null ? <span className="menu-select-count">{option.count}</span> : option.value === value && <Check aria-hidden="true" />}
      </button>)}
    </div>}
  </div>
}

export function sortOptionsFor(category) {
  const list = category === 'muzik' ? MUSIC_SORTS : ITEM_SORTS
  return list.map(([value, label]) => ({ value, label }))
}

export function resolveSortFor(category, sort) {
  if (category === 'muzik' && sort === 'newest') return 'added_newest'
  if (category === 'muzik' && sort === 'oldest') return 'added_oldest'
  return sort
}

export default function FilterBar({ tabs, search, onSearchChange, statusFilter, onStatusFilterChange, sort, onSortChange, category, counts, onNew, onNewList }) {
  const music = category === 'muzik'
  const statuses = [['tumu', t('Tümü')], ...Object.entries(TABS[category].statusLabels)].map(([value, label]) => ({ value, label, count: counts?.[value] }))
  return <div className={'library-toolbar' + (music ? ' is-music' : '')} role="group" aria-label={t('Koleksiyon arama ve filtreleri')}>
    {tabs}
    <SearchField className="library-search" value={search} onChange={onSearchChange} label={SEARCH_LABELS[category]} placeholder={SEARCH_LABELS[category]} />
    <div className="library-controls">
      {music && <button type="button" className="menu-select-button library-new-list" disabled={!onNewList} onClick={onNewList}><Plus aria-hidden="true" />{t('Yeni liste')}</button>}
      {!music && <MenuSelect label={t('Durum')} value={statusFilter} options={statuses} onChange={onStatusFilterChange} />}
      <MenuSelect label={t('Sırala')} value={resolveSortFor(category, sort)} options={sortOptionsFor(category)} onChange={onSortChange} />
    </div>
    {onNew && <button type="button" className="btn-add library-add" onClick={onNew}><Plus aria-hidden="true" /><span>{t('Yeni ekle')}</span></button>}
  </div>
}
