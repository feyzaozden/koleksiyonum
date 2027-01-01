import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

// Not "spoiler içeriyor" diye işaretlenir, arkadaşa işaretiyle gider, not silinince işaret kalkar.
test('a note can be marked as a spoiler for every kind of item', async () => {
  const db = new PGlite(), origin = 'http://localhost'
  let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const person = async (name, token) => {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [name + '@example.test'])).rows[0].id
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, name])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(token).digest('hex'), id])
      return id
    }
    const mine = 'a'.repeat(64), theirs = 'b'.repeat(64), me = await person('deniz', mine), friend = await person('mert', theirs)
    await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted')", [me, friend])
    app = createApp({ query: (q, v) => db.query(q, v) }, { origin })
    await new Promise(resolve => app.listen(0, resolve))
    const call = async (path, token, method = 'GET', body) => {
      const response = await fetch('http://localhost:' + app.address().port + path, { method, headers: { cookie: 'koleksiyonum_dev_session=' + token, origin, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body && JSON.stringify(body) })
      return { status: response.status, ...(await response.json()) }
    }
    const book = { category: 'kitap', title: 'Kitap', note: 'Sonunda ölüyor', note_spoiler: true }
    let { item, status } = await call('/api/collection', mine, 'POST', book)
    assert.equal(status, 201); assert.equal(item.note_spoiler, true)
    assert.equal((await call('/api/collection', mine, 'POST', { ...book, title: 'Başka', note_spoiler: 'true' })).status, 400)
    assert.equal((await call('/api/collection', mine, 'POST', { category: 'kitap', title: 'İşaretsiz', note: 'Güzel' })).item.note_spoiler, false)

    const change = async data => { const result = await call('/api/collection/' + item.id, mine, 'PATCH', { revision: item.revision, ...data }); assert.equal(result.status, 200, result.error); item = result.item }
    await change({ rating: 8 }); assert.equal(item.note_spoiler, true)
    const shown = JSON.stringify((await db.query('SELECT collection.social($1,$2,$3) AS r', [createHash('sha256').update(theirs).digest('hex'), 'items', JSON.stringify({ user_id: me })])).rows[0].r)
    assert.match(shown, /"note_spoiler":true/)
    await db.query('SELECT collection.favorites($1,$2,$3)', [createHash('sha256').update(mine).digest('hex'), 'add', JSON.stringify({ item_id: item.id })])
    const favorites = (await call('/api/collection/favorites/list?user_id=' + me, theirs)).items
    assert.equal(favorites[0].note_spoiler, true)
    item.revision += 1
    await change({ note: null }); assert.equal(item.note_spoiler, false)
    await change({ note: 'Yeni not' }); assert.equal(item.note_spoiler, false)

    for (const source of ["source='tmdb',source_id=5,category='film'", "source='youtube',source_id=NULL,youtube_source_id='abcdefghijk',youtube_id='abcdefghijk',category='muzik',status='bekliyor'"]) {
      const row = (await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'kitap','Katalog '||gen_random_uuid()) RETURNING id::text,revision", [me])).rows[0]
      await db.query('UPDATE collection.items SET ' + source + ' WHERE id=$1', [row.id])
      item = row; await change({ note: 'Gizli', note_spoiler: true }); assert.equal(item.note_spoiler, true)
      if (source.includes('youtube')) {
        const edited = await call('/api/collection/music/edit', mine, 'POST', { item_id: item.id, revision: item.revision, note: 'Açık', note_spoiler: false, rating: 7 })
        assert.equal(edited.status, 200, edited.error); assert.equal(edited.item.note_spoiler, false)
      }
    }
    const made = (await db.query('SELECT collection.create_catalog_item($1,$2,$3) AS r', [createHash('sha256').update(mine).digest('hex'), JSON.stringify({ note: 'x', note_spoiler: true }), JSON.stringify({ category: 'dizi', id: '77', title: 'Dizi' })])).rows[0].r
    assert.equal(made.note_spoiler, true)
  } finally { app?.close(); await db.close() }
})
