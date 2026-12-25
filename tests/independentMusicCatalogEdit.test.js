import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

test('catalog songs: note and rating can be edited, catalog metadata cannot', async () => {
  const db = new PGlite()
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const id = (await db.query("INSERT INTO accounts.users(email,email_verified_at) VALUES('song@example.test',now()) RETURNING id")).rows[0].id
    await db.query("INSERT INTO collection.profiles(id,username,display_name) VALUES($1,'song','Şarkı')", [id])
    const session = createHash('sha256').update('s'.repeat(64)).digest('hex')
    await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [session, id])
    const write = (item, data) => db.query('SELECT collection.write_own_item($1,$2,$3,$4) AS item', [session, item.id, item.revision, JSON.stringify(data)])
    for (const source of ['youtube', 'musicbrainz']) {
      const item = (await db.query("INSERT INTO collection.items(user_id,category,title,creator,year,status,source) VALUES($1,'muzik','Aldanırım','Yaşar','2001','bekliyor',$2) RETURNING id::text,revision", [id, source])).rows[0]
      // Düzenleme formunun gönderdiği alanların aynısı
      const form = { category: 'muzik', title: 'Aldanırım', creator: 'Yaşar', year: '2001', status: 'bekliyor', note: 'Çok güzel', rating: 8, start_date: null, end_date: null }
      const saved = (await write(item, form)).rows[0].item
      assert.equal(saved.note, 'Çok güzel'); assert.equal(saved.rating, 8); assert.equal(saved.status, 'bekliyor'); assert.equal(saved.revision, item.revision + 1)
      await assert.rejects(write({ id: item.id, revision: saved.revision }, { ...form, title: 'Başka şarkı' }), /Katalog bilgileri değiştirilemez/)
      // Şarkının durumu hep "bekliyor" kalır
      const again = (await write({ id: item.id, revision: saved.revision }, { ...form, status: 'bitti' })).rows[0].item
      assert.equal(again.status, 'bekliyor')
    }
    // Elle eklenen şarkı eskisi gibi her alanıyla düzenlenir
    const manual = (await db.query("INSERT INTO collection.items(user_id,category,title,status) VALUES($1,'muzik','Elle','bekliyor') RETURNING id::text,revision", [id])).rows[0]
    const edited = (await write(manual, { category: 'muzik', title: 'Elle düzeltildi', status: 'bekliyor', rating: 5 })).rows[0].item
    assert.equal(edited.title, 'Elle düzeltildi'); assert.equal(edited.rating, 5)
  } finally { await db.close() }
})
