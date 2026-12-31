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

export function sortOptionsFor(category) {
  const list = category === 'muzik' ? MUSIC_SORTS : ITEM_SORTS
  return list.map(([value, label]) => ({ value, label }))
}

export function resolveSortFor(category, sort) {
  if (category === 'muzik' && sort === 'newest') return 'added_newest'
  if (category === 'muzik' && sort === 'oldest') return 'added_oldest'
  return sort
}

function compareAdded(a, b) {
  const difference = new Date(a.added_at || 0) - new Date(b.added_at || 0)
  if (difference) return difference
  return String(a.id ?? '').localeCompare(String(b.id ?? ''), undefined, { numeric: true })
}

function compareDates(a, b, direction) {
  const aDate = a.end_date || a.start_date
  const bDate = b.end_date || b.start_date
  // Dated entries always precede undated entries, in either direction.
  if (Boolean(aDate) !== Boolean(bDate)) return aDate ? -1 : 1
  const dateDifference = aDate ? aDate.localeCompare(bDate) : 0
  return direction * (dateDifference || compareAdded(a, b))
}

export function filterAndSortItems(items, { category, statusFilter, search, sort }) {
  let arr = items.filter((i) => i.category === category)
  if (category !== 'muzik' && statusFilter !== 'tumu') arr = arr.filter((i) => i.status === statusFilter)
  const q = search.trim().toLowerCase()
  if (q) {
    arr = arr.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        (i.creator && i.creator.toLowerCase().includes(q)) ||
        (i.album && i.album.toLowerCase().includes(q)) ||
        (i.note && i.note.toLowerCase().includes(q)),
    )
  }
  const copy = [...arr]
  if (sort === 'newest') copy.sort((a, b) => compareDates(a, b, -1))
  else if (sort === 'oldest') copy.sort((a, b) => compareDates(a, b, 1))
  else if (sort === 'added_newest') copy.sort((a, b) => -compareAdded(a, b))
  else if (sort === 'added_oldest') copy.sort((a, b) => compareAdded(a, b))
  else if (sort === 'az') copy.sort((a, b) => a.title.localeCompare(b.title, 'tr'))
  else if (sort === 'za') copy.sort((a, b) => b.title.localeCompare(a.title, 'tr'))
  else if (sort === 'rating_high') copy.sort((a, b) => (b.rating || 0) - (a.rating || 0))
  else if (sort === 'rating_low') copy.sort((a, b) => (a.rating || 0) - (b.rating || 0))
  return copy
}
