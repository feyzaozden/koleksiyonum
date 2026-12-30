import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import serverEn from '../src/i18n/server-en.js'
import en from '../src/i18n/en.js'

// Sunucunun kişiye gösterdiği her Türkçe hata mesajının İngilizcesi olmalı.
test('every server error message has an English translation', async () => {
  const known = { ...serverEn, ...en }, missing = new Set()
  const has = text => Object.hasOwn(known, text) || (text.includes(': ') && Object.hasOwn(known, text.slice(0, text.indexOf(': '))))
  const source = new URL('../backend/src/', import.meta.url), migrations = new URL('../backend/migrations/', import.meta.url)
  for (const file of (await readdir(source)).filter(name => name.endsWith('.js') && name !== 'claude.js'))
    for (const match of (await readFile(new URL(file, source), 'utf8')).matchAll(/fail\(\s*\d{3}\s*,\s*'([^']+)'/g)) if (!has(match[1])) missing.add(match[1])
  for (const file of (await readdir(migrations)).filter(name => !name.includes('claude_connection')))
    for (const match of (await readFile(new URL(file, migrations), 'utf8')).matchAll(/MESSAGE\s*=\s*'([^']+)'/g)) if (!has(match[1])) missing.add(match[1])
  assert.deepEqual([...missing], [])
})
