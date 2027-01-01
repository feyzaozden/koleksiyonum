import { useMemo, useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'
import { finishedDay, getCompletionStats, getCurrentMonth, getMonthlyCompletionStats, startedDay } from '../utils/collectionStats'
import { TABS } from '../constants/tabs'
import { DateText, ItemCover, Rating } from './ui'
import { lang, locale, t, tn } from '../i18n/index.js'

// İngilizcede aylık sayımlar tekil/çoğul yazılır: "1 book", "2 books".
const EN_UNITS = { kitap: ['book', 'books'], film: ['film', 'films'], dizi: ['series', 'series'], muzik: ['song', 'songs'] }


export default function StatsBar({ items, collectionItems = items, labels, loading = false, error = false }) {
  const counts = {
    tumu: items.length,
    bekliyor: items.filter((i) => i.status === 'bekliyor').length,
    devam: items.filter((i) => i.status === 'devam').length,
    bitti: items.filter((i) => i.status === 'bitti').length,
  }
  const completion = getCompletionStats(collectionItems)
  const completionLabel = loading ? t('Yükleniyor…')
    : error ? t('Veriler alınamadı')
      : completion.total === 0 ? t('Henüz içerik yok')
        : t('{completed} / {total} içerik tamamlandı', { completed: completion.completed, total: completion.total })
  return (
    <>
      <details className="collection-overview">
        <summary>
          <span className="collection-overview-counts">
            {[['tumu', t('Toplam')], ['bekliyor', labels.bekliyor], ['devam', labels.devam], ['bitti', labels.bitti]].map(([key, label]) => <span key={key}><span>{label}</span> <strong>{loading || error ? '—' : counts[key]}</strong></span>)}
          </span>
          <span className="collection-overview-toggle"><span>{t('Ayrıntılar')}</span><span className="collection-overview-icon" aria-hidden="true" /></span>
        </summary>
      <section className="collection-completion" aria-label={t('Genel koleksiyon tamamlanma oranı')}>
        <div className="collection-completion-heading">
          <div>
            <h2>{t('Genel koleksiyon')}</h2>
            <p>{completionLabel}</p>
          </div>
          <strong>{completion.percentage == null || loading || error ? '—' : t('%{n}', { n: completion.percentage })}</strong>
        </div>
        <div
          className="collection-completion-track"
          role="progressbar"
          aria-label={t('Tamamlanma oranı')}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={completion.percentage ?? 0}
          aria-valuetext={completion.percentage == null ? completionLabel : `${t('%{n}', { n: completion.percentage })}, ${completionLabel}`}
        >
          <span style={{ width: `${completion.percentage ?? 0}%` }} />
        </div>
        <MonthlyActivity collectionItems={collectionItems} loading={loading} error={error} />
      </section>
      </details>
    </>
  )
}

const MONTHS = [t('Oca'), t('Şub'), 'Mar', t('Nis'), 'May', t('Haz'), t('Tem'), t('Ağu'), t('Eyl'), t('Eki'), t('Kas'), t('Ara')]
const WEEKDAYS = [t('Pt'), t('Sa'), t('Ça'), t('Pe'), t('Cu'), t('Ct'), t('Pz')]

/** Aylık etkinlik: ay/yıl seçimi, küçük takvim ve o ay başlanan, bitirilen ya da bölüm izlenen içeriklerin tarihli listesi. */
export function MonthlyActivity({ collectionItems, watchLog = [], loading = false, error = false }) {
  const currentMonth = useMemo(() => getCurrentMonth(), [])
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [day, setDay] = useState(null)
  const [picker, setPicker] = useState(false)
  const [pickerYear, setPickerYear] = useState(() => Number(currentMonth.slice(0, 4)))
  const [expanded, setExpanded] = useState(false)
  const monthly = getMonthlyCompletionStats(collectionItems, selectedMonth)
  const [year, month] = selectedMonth.split('-').map(Number)
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 15))
  const datedMonths = collectionItems.flatMap((item) => [startedDay(item), finishedDay(item)]).concat(watchLog.map((entry) => entry.day)).filter(Boolean).map((date) => date.slice(0, 7))
  const earliestMonth = datedMonths.length ? datedMonths.reduce((earliest, value) => value < earliest ? value : earliest) : currentMonth
  const byId = new Map(collectionItems.map((item) => [String(item.id), item]))
  const watched = watchLog.filter((entry) => entry.day.startsWith(selectedMonth) && byId.has(entry.item_id)).map((entry) => ({ ...entry, item: byId.get(entry.item_id) }))
  const episodes = watched.reduce((sum, entry) => sum + entry.episodes, 0)
  const events = [
    ...watched.map((entry) => ({ item: entry.item, date: entry.day, label: tn(entry.episodes, '{n} bölüm', { n: entry.episodes }), started: true })),
    ...monthly.started.map((item) => ({ item, date: startedDay(item), label: t('Başladı'), started: true })),
    ...monthly.completed.map((item) => ({ item, date: finishedDay(item), label: TABS[item.category]?.statusLabels?.bitti || t('Bitti') })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  const activeDays = new Set(events.map((event) => Number(event.date.slice(8, 10))))
  const shown = day ? events.filter((event) => Number(event.date.slice(8, 10)) === day) : expanded ? events : events.slice(0, 4)
  const today = new Date()
  const isCurrent = selectedMonth === currentMonth
  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7
  const dayCount = new Date(year, month, 0).getDate()
  const counts = Object.entries(monthly.counts).filter(([, value]) => value).map(([key, value]) => value + ' ' + (lang === 'en' ? (value === 1 ? EN_UNITS[key][0] : EN_UNITS[key][1]) : TABS[key].label.toLocaleLowerCase(locale)))

  function go(next) { setSelectedMonth(next); setDay(null); setExpanded(false); setPicker(false) }
  function shift(offset) { go(getCurrentMonth(new Date(year, month - 1 + offset, 1))) }

  return <section className="home-tile monthly-tile" aria-labelledby="monthly-title">
    <div className="home-tile-head">
      <h2 id="monthly-title">{t('Aylık etkinlik')}</h2>
      <div className="monthly-controls">
        <button type="button" className="icon-button" aria-label={t('Önceki ay')} disabled={selectedMonth <= earliestMonth} onClick={() => shift(-1)}><ChevronLeft aria-hidden="true" /></button>
        <button type="button" className="monthly-month" aria-expanded={picker} aria-controls="monthly-picker" onClick={() => { setPickerYear(year); setPicker((value) => !value) }}>{monthLabel}<ChevronDown aria-hidden="true" /></button>
        <button type="button" className="icon-button" aria-label={t('Sonraki ay')} disabled={selectedMonth >= currentMonth} onClick={() => shift(1)}><ChevronRight aria-hidden="true" /></button>
      </div>
      {picker && <div id="monthly-picker" className="monthly-picker" role="dialog" aria-label={t('Ay ve yıl seç')}>
        <div className="monthly-picker-year">
          <button type="button" className="icon-button" aria-label={t('Önceki yıl')} disabled={pickerYear <= Number(earliestMonth.slice(0, 4))} onClick={() => setPickerYear((value) => value - 1)}><ChevronLeft aria-hidden="true" /></button>
          <strong>{pickerYear}</strong>
          <button type="button" className="icon-button" aria-label={t('Sonraki yıl')} disabled={pickerYear >= Number(currentMonth.slice(0, 4))} onClick={() => setPickerYear((value) => value + 1)}><ChevronRight aria-hidden="true" /></button>
        </div>
        <div className="monthly-picker-months">{MONTHS.map((name, position) => {
          const value = pickerYear + '-' + String(position + 1).padStart(2, '0')
          return <button type="button" key={name} aria-pressed={value === selectedMonth} disabled={value > currentMonth || value < earliestMonth} onClick={() => go(value)}>{name}</button>
        })}</div>
      </div>}
    </div>
    <p className="monthly-summary">{loading || error ? '—' : [monthly.started.length + t(' başladı'), monthly.completed.length + t(' bitirdi'), ...counts, ...(episodes ? [tn(episodes, '{n} bölüm', { n: episodes })] : [])].join(' · ')}</p>
    <div className="monthly-body">
      <div className="monthly-calendar" role="group" aria-label={monthLabel + t(' takvimi')}>
        {WEEKDAYS.map((name) => <span key={name} className="monthly-weekday" aria-hidden="true">{name}</span>)}
        {Array.from({ length: firstWeekday }, (_, index) => <span key={'blank' + index} />)}
        {Array.from({ length: dayCount }, (_, index) => {
          const value = index + 1
          const has = activeDays.has(value)
          const isToday = isCurrent && value === today.getDate()
          return <button type="button" key={value} className={'monthly-day' + (has ? ' has-activity' : '') + (isToday ? ' is-today' : '')} aria-pressed={day === value} disabled={!has}
            aria-label={value + ' ' + monthLabel + (has ? t(', etkinlik var') : '')} onClick={() => setDay((current) => current === value ? null : value)}>{value}</button>
        })}
      </div>
      <div className="monthly-list">
        <div className="monthly-list-head"><strong>{day ? day + ' ' + monthLabel.split(' ')[0] : t('Son hareketler')}</strong>{day && <button type="button" className="home-link-button" onClick={() => setDay(null)}>{t('Tüm ay')}</button>}</div>
        {loading || error ? <p className="home-tile-empty">{error ? t('Veriler alınamadı.') : t('Yükleniyor…')}</p>
          : !events.length ? <p className="home-tile-empty">{t('Bu ay başladığın ya da bitirdiğin içerik yok. Tarih girilmemiş içerikler burada görünmez.')}</p>
          : <ul>{shown.map((event) => <li key={event.label + event.item.id + event.date}>
            <ItemCover item={event.item} className="monthly-cover" />
            <span className="monthly-item"><strong>{event.item.title}</strong><small><DateText value={event.date} /> · {TABS[event.item.category]?.label}</small></span>
            <span className={'monthly-tag' + (event.started ? '' : ' is-done')}>{event.label}{!event.started && event.item.rating != null && <> · <Rating value={event.item.rating} /></>}</span>
          </li>)}</ul>}
        {!day && events.length > 4 && <button type="button" className="home-link-button" onClick={() => setExpanded((value) => !value)}>{expanded ? t('Daha az göster') : t('Tümünü göster ({n})', { n: events.length })}</button>}
      </div>
    </div>
  </section>
}
