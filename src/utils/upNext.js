// Ana sayfadaki "Bugün ne izlesem?" ve "Yarım kalanlar" için seçim ve metinler.
const KINDS = ['film', 'dizi', 'kitap']
const DAY = 24 * 60 * 60 * 1000
const at = value => new Date(value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value + 'T00:00:00' : value || 0)
const midnight = date => new Date(date.getFullYear(), date.getMonth(), date.getDate())
export const daysSince = (value, now = new Date()) => Math.max(0, Math.round((midnight(now) - midnight(at(value))) / DAY))

/** Türe göre bekleyenler, en uzun süredir bekleyen önce. */
export function waitingItems(items, kind) {
  return items.filter(item => item.category === kind && item.status === 'bekliyor').sort((a, b) => at(a.added_at) - at(b.added_at) || String(a.id).localeCompare(String(b.id), undefined, { numeric: true }))
}

export const startedOn = item => item.start_date || item.started_at || null
/** İçerikte en son ne zaman ilerlendi: ilerleme anı ile başlama tarihinin yenisi, ikisi de yoksa eklenme tarihi. */
export function lastProgress(item) {
  const dates = [item.progress_at, startedOn(item)].filter(Boolean).sort((a, b) => at(b) - at(a))
  return dates[0] || item.added_at
}
export const PAUSED_DAYS = 30
/** Başlanıp en az 30 gündür ilerlenmeyenler, en uzun süredir ara verilen önce. */
export function pausedItems(items, kind, now = new Date()) {
  return items.filter(item => item.category === kind && item.status === 'devam' && daysSince(lastProgress(item), now) >= PAUSED_DAYS).sort((a, b) => at(lastProgress(a)) - at(lastProgress(b)))
}
/** Türün önerileri. Bekleyen ya da ara verilen yoksa devam edilenler önerilir; böylece okunan kitap varken bölüm boş kalmaz. */
export function suggestionsFor(items, kind, now = new Date()) {
  const list = suggestions(waitingItems(items, kind), pausedItems(items, kind, now), now)
  return list.length ? list : suggestions(unfinishedItems(items).filter(item => item.category === kind), [], now)
}
export const firstKind = (items, now = new Date()) => KINDS.find(kind => waitingItems(items, kind).length || pausedItems(items, kind, now).length)
  || KINDS.find(kind => suggestionsFor(items, kind, now).length) || 'film'

/**
 * Öneri sırası: bekleyenler ile ara verilenler birer birer karışır, böylece uzun bekleyen listesinde ara verilenler kaybolmaz.
 * Her gün başka bir içerikle (ve sırayla öbür gruptan) başlar; "Başka öner" sıradakine geçer.
 */
export function suggestions(waiting, paused, now = new Date()) {
  const day = Math.floor((midnight(now).getTime() - now.getTimezoneOffset() * 60000) / DAY)
  const both = waiting.length && paused.length, step = both ? Math.floor(day / 2) : day
  const turned = list => list.map((_, index) => list[(step + index) % list.length])
  const [first, second] = both && day % 2 ? [turned(paused), turned(waiting)] : [turned(waiting), turned(paused)]
  return Array.from({ length: Math.max(first.length, second.length) }, (_, index) => [first[index], second[index]]).flat().filter(Boolean)
}

/** Yarım kalanlar: en eski başlanan önce. */
export function unfinishedItems(items) {
  const key = item => at(startedOn(item) || item.added_at)
  return items.filter(item => KINDS.includes(item.category) && item.status === 'devam').sort((a, b) => key(a) - key(b))
}

const TR_MONTHS = ["Ocak'ta", "Şubat'ta", "Mart'ta", "Nisan'da", "Mayıs'ta", "Haziran'da", "Temmuz'da", "Ağustos'ta", "Eylül'de", "Ekim'de", "Kasım'da", "Aralık'ta"]
/** "12 Ekim'de"; başka yıldaysa "12 Ekim 2025 tarihinde". */
export function onDate(value, lang = 'tr', now = new Date()) {
  const date = at(value), sameYear = date.getFullYear() === now.getFullYear()
  if (lang === 'en') return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) }).format(date)
  return sameYear ? date.getDate() + ' ' + TR_MONTHS[date.getMonth()]
    : new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date) + ' tarihinde'
}
