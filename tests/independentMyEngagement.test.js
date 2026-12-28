import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('own comments and liked items can be searched, filtered and paged without leaking others', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const tokens = ['a', 'b', 'c'].map(c => c.repeat(64)), ids = []
    for (const [n, name] of ['Ben', 'İrem Şen', 'Can'].entries()) {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [`eng${n}@example.test`])).rows[0].id; ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$3)', [id, `engage${n}`, name])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(tokens[n]).digest('hex'), id])
    }
    for (const n of [1, 2]) await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted',now())", [ids[0], ids[n]])
    const add = async (user, category, title) => (await db.query('INSERT INTO collection.items(user_id,category,title) VALUES($1,$2,$3) RETURNING id::text', [ids[user], category, title])).rows[0].id
    const mine = await add(0, 'kitap', 'Huzur'), hers = await add(1, 'film', 'IŞIK'), his = await add(2, 'dizi', 'Dark')
    await db.exec('SET ROLE collection_app')
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    const call = async (op, data = {}, user = 0) => {
      const read = ['mine', 'liked'].includes(op)
      const res = await fetch(`http://127.0.0.1:${app.address().port}/api/collection/discussions/${op}${read ? '?' + new URLSearchParams(data) : ''}`, { method: read ? 'GET' : 'POST', headers: { Cookie: `__Host-koleksiyonum_session=${tokens[user]}`, Origin: 'https://test.example', 'Content-Type': 'application/json' }, body: read ? undefined : JSON.stringify(data) })
      return { status: res.status, ...await res.json() }
    }
    for (let n = 1; n <= 11; n++) assert.equal((await call('add', { item_id: mine, body: 'Not ' + n })).status, 200)
    await call('add', { item_id: hers, body: 'Çok GÜZEL, 100% katılıyorum' }); await call('add', { item_id: hers, body: 'Başkasının yorumu' }, 1)
    const first = await call('mine')
    assert.deepEqual([first.total, first.pages, first.entries.length, first.entries[0].title], [12, 2, 10, 'IŞIK'])
    assert.equal(first.entries[0].owner_name, 'İrem Şen'); assert.equal(first.entries[1].owner_name, null)
    const second = await call('mine', { page: 2 })
    assert.equal(second.entries.length, 2); assert.equal(new Set([...first.entries, ...second.entries].map(e => e.id)).size, 12)
    assert.equal((await call('mine', { q: 'ışık' })).total, 1, 'title search ignores Turkish letter case')
    assert.equal((await call('mine', { q: 'çok güzel' })).total, 1)
    assert.equal((await call('mine', { q: '100%' })).total, 1, 'percent sign is not a wildcard')
    assert.equal((await call('mine', { q: 'başkasının' })).total, 0, 'other people\'s comments are not found')
    assert.equal((await call('mine', { place: 'own' })).total, 11); assert.equal((await call('mine', { place: 'friends' })).total, 1)
    assert.equal((await call('mine', { category: 'film' })).total, 1)
    assert.equal((await call('mine', { sort: 'oldest' })).entries[0].body, 'Not 1'); assert.equal((await call('mine', { sort: 'az' })).entries[0].title, 'Huzur')
    for (const bad of [{ page: '0' }, { page: 'x' }, { category: 'oyun' }, { place: 'x' }, { sort: 'x' }, { q: 'a'.repeat(101) }, { user_id: ids[1] }]) assert.equal((await call('mine', bad)).status, 400, JSON.stringify(bad))
    assert.equal((await call('liked', { place: 'own' })).status, 400)

    for (const id of [hers, his]) assert.equal((await call('item_vote', { item_id: id, reaction: 1 })).status, 200)
    let liked = await call('liked')
    assert.deepEqual(liked.entries.map(e => e.title), ['Dark', 'IŞIK']); assert.ok(liked.entries[0].liked_at)
    assert.equal((await call('liked', { q: 'irem' })).entries[0].title, 'IŞIK', 'owner name is searchable')
    assert.equal((await call('liked', { category: 'dizi' })).total, 1)
    assert.equal((await call('liked', {}, 1)).total, 0)
    await call('item_vote', { item_id: his, reaction: -1 })
    assert.equal((await call('liked')).total, 1, 'dislikes are not listed')
    await db.exec('RESET ROLE'); await db.query('DELETE FROM collection.friendships WHERE recipient_id=$1', [ids[1]])
    assert.equal((await call('liked')).total, 0, 'items of private strangers disappear')
    await db.query('UPDATE collection.profiles SET is_public=true WHERE id=$1', [ids[1]])
    assert.equal((await call('liked')).total, 1)
  } finally { if (app) await new Promise(resolve => app.close(resolve)); await db.close() }
})
