import { test } from 'node:test'
import assert from 'node:assert/strict'
import { daysSince, firstKind, onDate, pausedItems, suggestions, suggestionsFor, unfinishedItems, waitingItems } from '../src/utils/upNext.js'

const now = new Date(2026, 11, 28, 15)
const items = [
  { id: '1', category: 'dizi', status: 'bekliyor', added_at: '2026-10-12T10:00:00+03:00' },
  { id: '2', category: 'dizi', status: 'bekliyor', added_at: '2026-09-01T10:00:00+03:00' },
  { id: '3', category: 'muzik', status: 'bekliyor', added_at: '2026-01-01T10:00:00+03:00' },
  { id: '4', category: 'film', status: 'devam', start_date: '2026-12-20', added_at: '2026-01-01T10:00:00+03:00' },
  { id: '5', category: 'kitap', status: 'devam', started_at: '2026-12-01T10:00:00+03:00', added_at: '2026-12-01T10:00:00+03:00' },
]
test('suggestions rotate through waiting items, longest waiting first', () => {
  const list = waitingItems(items, 'dizi')
  assert.deepEqual(list.map(item => item.id), ['2', '1'])
  assert.equal(firstKind(items), 'dizi')
  const today = suggestions(list, [], now)
  assert.deepEqual(today.map(item => item.id).sort(), ['1', '2'])
  assert.notEqual(today[0].id, suggestions(list, [], new Date(2026, 11, 29, 1))[0].id)
  assert.deepEqual(suggestions([], [], now), [])
})
test('items left alone for 30 days or more are suggested too', () => {
  const started = { category: 'dizi', status: 'devam', start_date: '2026-09-01', added_at: '2026-09-01T10:00:00+03:00' }
  const list = [
    { ...started, id: 'a' },
    { ...started, id: 'b', progress_at: '2026-11-28T12:00:00+03:00' },
    { ...started, id: 'c', progress_at: '2026-11-29T12:00:00+03:00' },
    { ...started, id: 'd', start_date: null, added_at: '2026-08-01T10:00:00+03:00' },
    { ...started, id: 'e', status: 'bitti' },
  ]
  assert.deepEqual(pausedItems(list, 'dizi', now).map(item => item.id), ['d', 'a', 'b'])
  assert.equal(firstKind(list, now), 'dizi')
  const waiting = Array.from({ length: 9 }, (_, n) => ({ id: 'w' + n, status: 'bekliyor' })), paused = pausedItems(list, 'dizi', now)
  const first = [0, 1, 2, 3, 4, 5].map(n => suggestions(waiting, paused, new Date(2026, 11, 20 + n, 12)))
  for (const order of first) { assert.equal(new Set(order).size, 12); assert.notEqual(order[0].status, order[1].status) }
  assert.equal(new Set(first.map(order => order[0].id)).size, 6)
})
test('items in progress are suggested when nothing waits in that category', () => {
  const book = { id: 'k', category: 'kitap', status: 'devam', added_at: '2026-09-24T10:00:00+03:00', progress_at: '2026-12-20T10:00:00+03:00' }
  const done = { ...book, id: 'b', status: 'bitti' }
  assert.deepEqual(suggestionsFor([book, done], 'kitap', now).map(item => item.id), ['k'])
  assert.equal(firstKind([book], now), 'kitap')
  assert.deepEqual(suggestionsFor([book, { ...book, id: 'w', status: 'bekliyor' }], 'kitap', now).map(item => item.id), ['w'])
  assert.deepEqual(suggestionsFor([done], 'kitap', now), [])
})
test('unfinished items come oldest start first, without music', () => {
  assert.deepEqual(unfinishedItems(items).map(item => item.id), ['5', '4'])
})
test('waiting dates read naturally', () => {
  assert.equal(daysSince('2026-10-12T10:00:00', now), 77)
  assert.equal(onDate('2026-10-12', 'tr', now), "12 Ekim'de")
  assert.equal(onDate('2026-08-02', 'tr', now), "2 Ağustos'ta")
  assert.equal(onDate('2025-10-12', 'tr', now), '12 Ekim 2025 tarihinde')
  assert.equal(onDate('2026-10-12', 'en', now), '12 October')
})
