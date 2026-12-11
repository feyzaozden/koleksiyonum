import { test } from 'node:test'
import assert from 'node:assert/strict'
import { progressError, progressPatch, progressText } from '../src/utils/progress.js'

test('optional totals, boundaries and season-specific totals', () => {
  assert.equal(progressError({ position: 128 }, 'kitap'), '')
  assert.equal(progressError({ position: 0, total: 120 }, 'film'), '')
  assert.ok(progressError({ position: 121, total: 120 }, 'film'))
  assert.ok(progressError({ position: -1 }, 'kitap'))
  assert.ok(progressError({ position: 1.5 }, 'kitap'))
  assert.ok(progressError({ season: 1 }, 'dizi'))
  assert.ok(progressError({ season: 1, position: 0 }, 'dizi'))
  const progress = { season: 2, position: 5, seasons: 4, episodes: { 1: 8, 2: 10 } }
  assert.equal(progressError(progress, 'dizi'), '')
  assert.ok(progressError({ ...progress, position: 11 }, 'dizi'))
  assert.ok(progressError({ ...progress, seasons: 1 }, 'dizi'))
  assert.equal(progressText({ category: 'dizi', progress }), 'Sezon 2/4 · Bölüm 5/10 · Bu bölümdeyim')
  assert.deepEqual(progressPatch({ category: 'kitap', status: 'bekliyor' }, { total: 320 }), { progress: { total: 320 } })
  assert.deepEqual(progressPatch({ category: 'kitap', status: 'bekliyor' }, { position: 128 }), { progress: { position: 128 }, status: 'devam' })
})
