// Yorumlarım ve Beğendiğim içerikler: aynı arama, filtre ve sayfa düğmeleri.
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { MenuSelect } from '../components/FilterBar'
import { SearchField } from '../components/ui'
import { TABS } from '../constants/tabs'
import { t, tc } from '../i18n/index.js'

const all = { value: '', label: t('Tümü') }
const types = [all, ...Object.entries(TABS).map(([value, tab]) => ({ value, label: tab.label }))]
const placeOptions = [all, { value: 'own', label: t('Kendi içeriklerim') }, { value: 'friends', label: t('Arkadaşlarımın içerikleri') }]
const sorts = [{ value: 'newest', label: t('En yeni') }, { value: 'oldest', label: t('En eski') }, { value: 'az', label: 'A → Z' }]

export default function EngagementBrowser({ list, places = false, searchLabel, empty, noMatch, children }) {
  const { query, change } = list
  const unused = list.total === 0 && !list.filtered && !query.q
  return <>
    {!unused && <div className="engagement-filters">
      <SearchField value={query.q} onChange={q => change({ q })} label={searchLabel} placeholder={searchLabel} inputProps={{ maxLength: 100 }} />
      <MenuSelect label={tc('filtre', 'Tür')} value={query.category} options={types} onChange={category => change({ category })} />
      {places && <MenuSelect label={t('Yer')} value={query.place} options={placeOptions} onChange={place => change({ place })} />}
      <MenuSelect label={t('Sırala')} value={query.sort} options={sorts} onChange={sort => change({ sort })} />
    </div>}
    {list.error && <p role="alert" className="auth-error">{list.error} <button type="button" className="btn-cancel" disabled={list.busy} onClick={list.reload}>{t('Yenile')}</button></p>}
    <p role="status" className="engagement-status">{list.total == null ? (list.busy ? t('Yükleniyor…') : '') : list.total ? t('{n} sonuç', { n: list.total }) : list.filtered ? noMatch : empty}</p>
    {list.total === 0 && list.filtered && <button type="button" className="btn-cancel my-comments-more" onClick={list.clear}>{t('Filtreleri temizle')}</button>}
    {list.entries.length > 0 && children}
    {list.pages > 1 && <nav className="engagement-pages" aria-label={t('Sayfalar')}>
      <button type="button" className="icon-button" aria-label={t('Önceki sayfa')} disabled={list.busy || query.page <= 1} onClick={() => change({ page: query.page - 1 })}><ChevronLeft aria-hidden="true" /></button>
      <span aria-current="page">{query.page} / {list.pages}</span>
      <button type="button" className="icon-button" aria-label={t('Sonraki sayfa')} disabled={list.busy || query.page >= list.pages} onClick={() => change({ page: query.page + 1 })}><ChevronRight aria-hidden="true" /></button>
    </nav>}
  </>
}
