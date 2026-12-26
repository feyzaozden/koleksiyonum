import { test } from 'node:test'
import assert from 'node:assert/strict'
import { getCompletionStats, getMonthlyCompletionStats } from '../src/utils/collectionStats.js'

test('overall completion stats include all categories and round the percentage', () => {
  const items = [
    { category: 'kitap', status: 'bitti' },
    { category: 'film', status: 'bitti' },
    { category: 'dizi', status: 'devam' },
  ]
  assert.deepEqual(getCompletionStats(items), { total: 3, completed: 2, percentage: 67 })
})

test('empty collections have no completion percentage', () => {
  assert.deepEqual(getCompletionStats([]), { total: 0, completed: 0, percentage: null })
})

test('monthly activity separates started items from completed items and keeps their dates distinct', () => {
  const items = [
    { id: 1, category: 'kitap', status: 'bitti', start_date: '2026-11-01', end_date: '2026-11-09', rating: 8 },
    { id: 2, category: 'film', status: 'bitti', start_date: null, end_date: '2026-11-30' },
    { id: 3, category: 'film', status: 'devam', start_date: '2026-11-09', end_date: null },
    { id: 4, category: 'dizi', status: 'bitti', start_date: null, end_date: null },
    { id: 5, category: 'dizi', status: 'bitti', start_date: '2026-10-31', end_date: '2026-10-31' },
    { id: 6, category: 'other', status: 'bitti', start_date: '2026-11-09', end_date: '2026-11-09' },
  ]
  const result = getMonthlyCompletionStats(items, '2026-11')
  assert.deepEqual(result, {
    month: '2026-11',
    counts: { kitap: 1, film: 1, dizi: 0 },
    started: [items[0], items[2]],
    completed: [items[0], items[1]],
  })
})

test('monthly activity counts undated items the same way as the year summary', () => {
  const items = [
    // Bitiş tarihi yok: bitti yapıldığı gün sayılır (İstanbul saatiyle 21 Kasım 01:30).
    { id: 1, category: 'film', status: 'bitti', end_date: null, finished_at: '2026-11-20T22:30:00Z', added_at: '2026-10-01T10:00:00Z' },
    // Eski kayıt: bitti anı da yok, eklendiği gün sayılır.
    { id: 2, category: 'kitap', status: 'bitti', end_date: null, finished_at: null, added_at: '2026-11-03T10:00:00Z' },
    // Girilmiş bitiş tarihi bitti yapıldığı andan önceliklidir.
    { id: 3, category: 'dizi', status: 'bitti', end_date: '2026-10-15', finished_at: '2026-11-05T10:00:00Z' },
    // Başlangıç tarihi yok: devam yapıldığı gün başlamış sayılır.
    { id: 4, category: 'dizi', status: 'devam', start_date: null, started_at: '2026-11-12T08:00:00Z' },
    { id: 5, category: 'kitap', status: 'bekliyor', start_date: null, started_at: null, added_at: '2026-11-04T10:00:00Z' },
  ]
  const result = getMonthlyCompletionStats(items, '2026-11')
  assert.deepEqual(result.completed.map(item => item.id), [1, 2])
  assert.deepEqual(result.started.map(item => item.id), [4])
  assert.deepEqual(result.counts, { kitap: 1, film: 1, dizi: 0 })
})
