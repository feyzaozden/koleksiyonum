// Tarih ve puan her yerde bu iki yardımcıyla yazılır (AGENTS.md: "Biçim ve dil").

const DAY = 24 * 60 * 60 * 1000
const shortDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
const fullDateTime = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const fullDay = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })

// "2026-11-19" yalnızca gündür: yerel gece yarısı olarak okunur, saat dilimi kaymaz.
function parse(value) {
  if (!value) return null
  const dayOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
  const date = dayOnly ? new Date(`${value}T00:00:00`) : new Date(value)
  return Number.isNaN(date.getTime()) ? null : { date, dayOnly }
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** Son 7 gün göreli ("3 gün önce"), daha eskisi "19 Kas 2026". Saniye gösterilmez. */
export function formatDate(value, now = new Date()) {
  const parsed = parse(value)
  if (!parsed) return ''
  const { date, dayOnly } = parsed
  const days = Math.round((startOfDay(now) - startOfDay(date)) / DAY)
  if (days < 0 || days >= 7) return shortDate.format(date)
  if (days === 0) {
    if (dayOnly) return 'Bugün'
    const minutes = Math.floor((now - date) / 60000)
    if (minutes < 1) return 'Az önce'
    if (minutes < 60) return `${minutes} dakika önce`
    return `${Math.floor(minutes / 60)} saat önce`
  }
  if (days === 1) return 'Dün'
  return `${days} gün önce`
}

/** Tam tarih: `title` içinde durur. */
export function formatFullDate(value) {
  const parsed = parse(value)
  if (!parsed) return ''
  return (parsed.dayOnly ? fullDay : fullDateTime).format(parsed.date)
}

/** Puan her yerde "7/10", ondalıksız. */
export function formatRating(value) {
  if (value == null || value === '') return ''
  return `${Math.round(Number(value))}/10`
}
