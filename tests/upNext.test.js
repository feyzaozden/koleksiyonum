import { test } from 'node:test'
import assert from 'node:assert/strict'
import { daysSince, firstKind, onDate, suggestion, unfinishedItems, waitingItems } from '../src/utils/upNext.js'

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
  assert.notEqual(suggestion(list, 0, now).id, suggestion(list, 1, now).id)
  assert.equal(suggestion(list, 0, now).id, suggestion(list, 2, now).id)
  assert.notEqual(suggestion(list, 0, now).id, suggestion(list, 0, new Date(2026, 11, 29, 1)).id)
  assert.equal(suggestion([], 0, now), null)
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
