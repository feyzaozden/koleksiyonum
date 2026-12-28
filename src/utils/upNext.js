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
export const firstKind = items => KINDS.find(kind => waitingItems(items, kind).length) || 'film'

/** Her gün başka bir içerikle başlar; "Başka öner" sıradakine geçer. */
export function suggestion(list, turn = 0, now = new Date()) {
  if (!list.length) return null
  const day = Math.floor((midnight(now).getTime() - now.getTimezoneOffset() * 60000) / DAY)
  return list[(day + turn) % list.length]
}

export const startedOn = item => item.start_date || item.started_at || null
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
