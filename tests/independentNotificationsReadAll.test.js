import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

// "Hepsini gördüm": yalnızca kişinin kendi bildirimlerini okundu yapar; tek tek "Okudum" de çalışmaya devam eder.
test('read_all marks only the caller notifications as read', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const tokens = ['a', 'b', 'c'].map(c => c.repeat(64)), ids = []
    for (let n = 0; n < 3; n++) {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [`readall${n}@example.test`])).rows[0].id; ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, `readall${n}`])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(tokens[n]).digest('hex'), id])
    }
    for (const n of [1, 2]) await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted')", [ids[0], ids[n]])
    await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted')", [ids[1], ids[2]])
    await db.exec('DELETE FROM collection.notifications')
    await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'kitap','Birinci'),($1,'film','İkinci')", [ids[0]])
    await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'kitap','Başkasının')", [ids[1]])
    await db.exec('SET ROLE collection_app')
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    const base = `http://127.0.0.1:${app.address().port}/api/collection/`
    const call = async (path, user, data, method = 'POST', origin = 'https://test.example') => {
      const response = await fetch(base + path + (method === 'GET' ? '?' + new URLSearchParams(data || {}) : ''), { method, headers: { Cookie: `__Host-koleksiyonum_session=${tokens[user]}`, Origin: origin, 'Content-Type': 'application/json' }, body: method === 'GET' ? undefined : JSON.stringify(data || {}) })
      return { status: response.status, ...await response.json() }
    }
    const unread = async user => (await call('notifications/count', user, {}, 'GET')).unread
    // 0'ın iki içeriğine 1 ve 2 tepki verir: 0'ın 3 bildirimi olur. 1'in içeriğine 2 tepki verir: 1'in 1 bildirimi olur.
    await call('discussions/item_vote', 1, { item_id: '1', reaction: 1 })
    await call('discussions/item_vote', 2, { item_id: '1', reaction: -1 })
    await call('discussions/item_vote', 2, { item_id: '2', reaction: 1 })
    await call('discussions/item_vote', 2, { item_id: '3', reaction: 1 })
    assert.equal(await unread(0), 3); assert.equal(await unread(1), 1)

    // Tek tek okudum.
    const first = (await call('notifications/list', 0, {}, 'GET')).entries[0]
    assert.equal((await call('notifications/read', 0, { id: first.id })).status, 200)
    assert.equal(await unread(0), 2)

    // Hepsini gördüm: yalnızca POST, aynı kaynaktan, fazladan alan olmadan.
    assert.equal((await call('notifications/read_all', 0, {}, 'GET')).status, 405)
    assert.equal((await call('notifications/read_all', 0, {}, 'POST', 'https://evil.test')).status, 403)
    assert.equal((await call('notifications/read_all', 0, { id: first.id })).status, 400)
    const done = await call('notifications/read_all', 0)
    assert.equal(done.status, 200); assert.equal(done.marked, 2)
    assert.equal(await unread(0), 0)
    assert.ok((await call('notifications/list', 0, {}, 'GET')).entries.every(entry => entry.read_at))
    // Başkasının bildirimine dokunmaz.
    assert.equal(await unread(1), 1)
    assert.equal((await call('notifications/read_all', 0)).marked, 0)
  } finally {
    await new Promise(resolve => app ? app.close(resolve) : resolve())
    await db.close()
  }
})
