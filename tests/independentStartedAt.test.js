import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

// Puan ya da not düzenlemek başlama anını değiştirmez; eski kayıtlara yanlış yazılmış başlama anları temizlenir.
test('editing an item does not stamp a start moment; wrong stamps are cleared', async () => {
  const db = new PGlite()
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    const files = (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()
    for (const file of files) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const user = (await db.query("INSERT INTO accounts.users(email,email_verified_at) VALUES('start@example.test',now()) RETURNING id")).rows[0].id
    await db.query("INSERT INTO collection.profiles(id,username,display_name) VALUES($1,'start','Başla')", [user])
    const token = 'e'.repeat(64)
    await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(token).digest('hex'), user])
    const item = async (title, status) => (await db.query("INSERT INTO collection.items(user_id,category,title,status,added_at) VALUES($1,'dizi',$2,$3,'2026-09-01') RETURNING id,revision", [user, title, status])).rows[0]
    const started = async id => (await db.query('SELECT started_at FROM collection.items WHERE id=$1', [id])).rows[0].started_at
    const write = async (row, data) => (await db.query('SELECT collection.write_own_item($1,$2,$3,$4) AS item', [createHash('sha256').update(token).digest('hex'), row.id, row.revision, JSON.stringify(data)])).rows[0].item

    // Başlama anı tutulmadan önceden kalma "devam" dizi: başlama anı boş.
    const legacy = await item('Eski dizi', 'devam')
    await db.query('UPDATE collection.items SET started_at=NULL WHERE id=$1', [legacy.id])
    const edited = await write(legacy, { category: 'dizi', title: 'Eski dizi', status: 'devam', rating: 8 })
    assert.equal(edited.rating, 8)
    assert.equal(await started(legacy.id), null)
    const months = (await db.query('SELECT collection.year_summary_data($1,2026) AS d', [user])).rows[0].d.months
    assert.equal(months.flat().length, 0)

    // Gerçek başlangıç hâlâ yazılır: "bekliyor"dan "devam"a geçiş.
    const waiting = await item('Yeni dizi', 'bekliyor')
    assert.equal(await started(waiting.id), null)
    await write(waiting, { category: 'dizi', title: 'Yeni dizi', status: 'devam' })
    assert.ok(await started(waiting.id))

    // Onarım: başlama anı tutulmaya başladıktan sonra eski bir kayda yazılmış an temizlenir, gerçek olanlar kalır.
    await db.exec("CREATE SCHEMA backend_meta; CREATE TABLE backend_meta.migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now())")
    await db.query("INSERT INTO backend_meta.migrations(name,checksum,applied_at) VALUES('027_letter_started_preview_mail.sql','x','2026-12-10')")
    const stamped = await item('Puanı güncellenen', 'devam')
    await db.query("UPDATE collection.items SET started_at='2026-12-20' WHERE id=$1", [stamped.id])
    const dated = await item('Tarihli', 'devam')
    await db.query("UPDATE collection.items SET started_at='2026-12-20',start_date='2026-12-20' WHERE id=$1", [dated.id])
    const recent = (await db.query("INSERT INTO collection.items(user_id,category,title,status,added_at) VALUES($1,'dizi','Yeni eklenen','devam','2026-12-15') RETURNING id", [user])).rows[0]
    await db.exec(await readFile(new URL(files.find(f => f.startsWith('037_')), dir), 'utf8'))
    assert.equal(await started(stamped.id), null)
    assert.ok(await started(dated.id))
    assert.ok(await started(recent.id))
  } finally {
    await db.close()
  }
})
