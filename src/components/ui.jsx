// Ortak arayüz parçaları: tüm sayfalar aynı çip, rozet, arama, seçim kutusu ve kapak görünümünü kullanır.
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, CircleAlert, CircleCheck, Search, X } from 'lucide-react'
import { TABS } from '../constants/tabs'
import { HeartIcon, RatingStar, SuccessIcon } from './AnimatedIcons'
import { formatDate, formatFullDate, formatRating } from '../utils/format'
import { coverTone } from '../utils/cover'
import { posterUrl } from '../utils/poster'
import { t } from '../i18n/index.js'

/** Tek boyutlu çip: --pill-h, --radius-pill; seçili = --accent zemin. */
export function Chip({ selected = false, count, icon: Icon, className = '', children, ...props }) {
  return <button type="button" className={'chip' + (className ? ' ' + className : '')} aria-pressed={selected} {...props}>
    {Icon && <Icon aria-hidden="true" className="chip-icon" />}
    <span>{children}</span>
    {count != null && <span className="chip-count">{count}</span>}
  </button>
}

/** Durum biçimle gösterilir: bekleyen = çerçeve, devam eden = nokta + açık zemin, biten = onay ikonu. */
export function StatusBadge({ category, status }) {
  const label = TABS[category]?.statusLabels?.[status]
  if (!label) return null
  return <span className={'status-badge is-' + status}>
    {status === 'devam' && <span className="status-dot" aria-hidden="true" />}
    {status === 'bitti' && <CircleCheck aria-hidden="true" className="status-icon" />}
    {label}
  </span>
}

/** Tek arama bileşeni: soldaki ikon lucide Search, yazı varken temizleme butonu. */
export function SearchField({ value, onChange, label, placeholder, className = '', onClear, inputProps = {} }) {
  return <div className={'search-field' + (className ? ' ' + className : '')} role="search">
    <Search aria-hidden="true" className="search-field-icon" />
    <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} {...inputProps} />
    {value && <button type="button" className="search-field-clear" aria-label={t('Aramayı temizle')} onClick={event => {
      onClear ? onClear() : onChange('')
      event.currentTarget.parentElement.querySelector('input')?.focus()
    }}><X aria-hidden="true" /></button>}
  </div>
}

/** Native görünümü olmayan seçim kutusu; ok lucide ChevronDown. */
export function Select({ className = '', children, ...props }) {
  return <span className={'select-field' + (className ? ' ' + className : '')}>
    <select {...props}>{children}</select>
    <ChevronDown aria-hidden="true" className="select-field-icon" />
  </span>
}

/** Puan: --star renkli yıldız + "7/10". */
export function Rating({ value, className = '' }) {
  if (value == null || value === '') return null
  return <span className={'rating' + (className ? ' ' + className : '')}>
    <RatingStar />
    {formatRating(value)}
  </span>
}

/** Tarih: görünen metin formatDate, tam tarih title içinde. */
export function DateText({ value, prefix = '' }) {
  if (!value) return null
  return <time dateTime={value} title={formatFullDate(value)}>{prefix}{formatDate(value)}</time>
}


/** Kapak görseli; yoksa içeriğin adının ve yaratıcısının yazılı olduğu renkli yer tutucu. Boyut CSS'te sınıfla verilir. */
export function ItemCover({ item, className = '', alt = '', large = false }) {
  const [failed, setFailed] = useState(false)
  const tab = TABS[item.category]
  const src = posterUrl(item, large), poster = !failed && Boolean(src)
  return <span className={'item-cover' + (poster ? '' : ' is-placeholder') + (className ? ' ' + className : '')} data-type={tab?.type} style={{ '--type': coverTone(item) }}>
    {poster
      ? <img src={src} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      : <span className="item-cover-text" aria-hidden="true"><strong>{item.title}</strong>{item.creator && <small>{item.creator}</small>}</span>}
  </span>
}

/** Kısa bildirim: bulunduğun ekranın altında çıkar, birkaç saniye sonra kendiliğinden kapanır. notice: { text, error, heart }. */
export function Toast({ notice, onClose }) {
  const close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => close.current(), notice.error ? 6000 : 3500)
    return () => clearTimeout(timer)
  }, [notice])
  if (!notice) return null
  return <div className="toast" role={notice.error ? 'alert' : 'status'}>
    {notice.error ? <CircleAlert aria-hidden="true" /> : notice.heart ? <HeartIcon filled /> : <SuccessIcon />}
    <span>{notice.text}</span>
    <button type="button" className="toast-close" aria-label={t('Bildirimi kapat')} onClick={onClose}><X aria-hidden="true" /></button>
  </div>
}

/** Fotoğraf yoksa baş harfli daire. */
export function Avatar({ name, src, className = '' }) {
  const [failed, setFailed] = useState(false)
  return <span className={'avatar' + (className ? ' ' + className : '')} aria-hidden="true">
    {(name || '?').slice(0, 1).toLocaleUpperCase('tr')}
    {src && !failed && <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} />}
  </span>
}

/** Kademeli kart yükleyici: aşağı kaydırılınca sıradaki grubu açar, ayrıca tıklanabilir buton sunar. */
export function LoadMore({ hasMore, count, onMore }) {
  const ref = useRef(null), callback = useRef(onMore)
  callback.current = onMore
  useEffect(() => {
    if (!hasMore || typeof IntersectionObserver !== 'function') return
    const element = ref.current
    const observer = new IntersectionObserver(entries => {
      if (entries[0]?.isIntersecting) callback.current()
    }, { rootMargin: '240px' })
    observer.observe(element)
    return () => observer.disconnect()
  }, [hasMore, count])
  if (!hasMore) return null
  return <div ref={ref} className="friend-more-row">
    <button type="button" className="btn-cancel" onClick={onMore}>{t('Daha fazla göster')}</button>
  </div>
}
