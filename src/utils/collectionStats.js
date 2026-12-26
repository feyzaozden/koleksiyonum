export function getCompletionStats(items) {
  const total = items.length
  const completed = items.filter((item) => item.status === 'bitti').length
  return {
    total,
    completed,
    percentage: total ? Math.round((completed / total) * 100) : null,
  }
}

export function getCurrentMonth(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

// Sunucudaki yılın özeti ve aylık mektupla aynı kural (item_finished_moment / item_started_moment):
// bitiş tarihi girilmemiş "bitti" içerik, bitti yapıldığı gün (yoksa eklendiği gün) bitmiş sayılır;
// başlangıç tarihi girilmemiş içerik, "devam" yapıldığı gün başlamış sayılır. Günler İstanbul saatine göredir.
const istanbulDay = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit' })
function dayOf(value) {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : istanbulDay.format(date)
}

export function finishedDay(item) {
  if (item.status !== 'bitti') return null
  return item.end_date || dayOf(item.finished_at) || dayOf(item.added_at)
}

export function startedDay(item) {
  if (item.status !== 'devam' && item.status !== 'bitti') return null
  return item.start_date || dayOf(item.started_at)
}

export function getMonthlyCompletionStats(items, month = getCurrentMonth()) {
  const counts = { kitap: 0, film: 0, dizi: 0 }
  const started = items.filter((item) => startedDay(item)?.startsWith(month) && Object.hasOwn(counts, item.category))
  const completed = items.filter((item) => finishedDay(item)?.startsWith(month) && Object.hasOwn(counts, item.category))

  for (const item of completed) {
    counts[item.category] += 1
  }

  return { month, counts, started, completed }
}
