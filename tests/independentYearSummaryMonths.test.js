import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

// Ay kutuları: o ay bitirilenler "done", o ay başlananlar "started". Aynı ay başlanıp bitirilen yalnızca "done";
// başlama ve bitiş ayları farklıysa içerik iki ayda da görünür. Önceki yıl başlanan yalnızca bitiş ayında çıkar.
test('year summary month boxes list started and finished items', async () => {
  const db = new PGlite()
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const user = (await db.query("INSERT INTO accounts.users(email,email_verified_at) VALUES('months@example.test',now()) RETURNING id")).rows[0].id
    await db.query("INSERT INTO collection.profiles(id,username,display_name) VALUES($1,'months','Ay')", [user])
    const add = (category, title, status, start, end) => db.query('INSERT INTO collection.items(user_id,category,title,status,start_date,end_date) VALUES($1,$2,$3,$4,$5,$6)', [user, category, title, status, start, end])
    await add('kitap', 'İki ayda', 'bitti', '2026-03-05', '2026-05-10')
    await add('film', 'Aynı ay', 'bitti', '2026-03-20', '2026-03-20')
    await add('dizi', 'Süren dizi', 'devam', '2026-07-01', null)
    await add('kitap', 'Geçen yıldan', 'bitti', '2025-11-01', '2026-02-02')
    await add('kitap', 'Tarihsiz', 'bekliyor', null, null)
    await add('muzik', 'Şarkı', 'bekliyor', null, null)
    const months = (await db.query('SELECT collection.year_summary_data($1,2026) AS d', [user])).rows[0].d.months
    const rows = months.map(list => list.map(x => x.title + ':' + x.kind))
    assert.equal(months.length, 12)
    assert.deepEqual(rows[1], ['Geçen yıldan:done'])
    assert.deepEqual(rows[2], ['İki ayda:started', 'Aynı ay:done'])
    assert.deepEqual(rows[4], ['İki ayda:done'])
    assert.deepEqual(rows[6], ['Süren dizi:started'])
    assert.equal(rows.flat().length, 5)
    assert.ok(!rows.flat().some(row => row.startsWith('Tarihsiz') || row.startsWith('Şarkı')))
  } finally {
    await db.close()
  }
})
