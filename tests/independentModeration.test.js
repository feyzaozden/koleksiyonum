import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('comments with blocked words are refused; reports reach admins only and can be resolved', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const tokens = ['a', 'b', 'c', 'd'].map(c => c.repeat(64)), ids = []
    for (let n = 0; n < 4; n++) {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [`mod${n}@example.test`])).rows[0].id; ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, `mod${n}`])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(tokens[n]).digest('hex'), id])
    }
    // 0 yönetici, 1 içerik sahibi, 2 arkadaşı, 3 yabancı
    await db.query('INSERT INTO collection.admins(user_id) VALUES($1)', [ids[0]])
    await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted',now())", [ids[1], ids[2]])
    const item = (await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'film','Aftersun') RETURNING id::text", [ids[1]])).rows[0].id
    await db.exec('SET ROLE collection_app')
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    const call = async (path, user, body, origin = 'https://test.example') => {
      const res = await fetch(`http://127.0.0.1:${app.address().port}/api/collection/${path}`, { method: body ? 'POST' : 'GET', headers: { Cookie: `__Host-koleksiyonum_session=${tokens[user]}`, Origin: origin, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
      return { status: res.status, ...await res.json() }
    }
    const list = await call('moderation/words', 0); assert.ok(list.words.length > 20)
    for (const [path, body] of [['moderation/words'], ['moderation/reports'], ['moderation/words-save', { words: [] }], ['moderation/resolve', { comment_id: '1', remove: true }]]) assert.equal((await call(path, 1, body)).status, 403, path)
    assert.equal((await call('moderation/words-save', 0, { words: ['x'] }, 'https://evil.test')).status, 403)
    const invalid = await call('moderation/words-save', 0, { words: ['iki kelime'] }); assert.equal(invalid.status, 400); assert.match(invalid.error, /iki kelime/)
    assert.deepEqual((await call('moderation/words-save', 0, { words: ['Kötükelime*', '', 'kötükelime*', 'bot'] })).words, ['bot', 'kötükelime*'])
    const refused = await call('discussions/add', 2, { item_id: item, body: 'Bu ne KÖTÜKELİMELER' }); assert.equal(refused.status, 400); assert.match(refused.error, /uygun olmayan/)
    const comment = (await call('discussions/add', 2, { item_id: item, body: 'Botanik güzeldi', anonymous: true })).entry.id
    const report = (user, extra = {}) => call('moderation/report', user, { comment_id: comment, reason: 'insult', ...extra })
    assert.equal((await report(2)).status, 400, 'own comment'); assert.equal((await report(3)).status, 403, 'strangers cannot see the comment')
    assert.equal((await report(1, { reason: 'x' })).status, 400); assert.equal((await report(1, { comment_id: '999' })).status, 404)
    assert.equal((await report(1)).status, 200); assert.equal((await report(1)).status, 200, 'repeating is harmless')
    const { entries } = await call('moderation/reports', 0)
    assert.deepEqual([entries.length, entries[0].total, entries[0].title, entries[0].reasons], [1, 1, 'Aftersun', ['insult']])
    assert.equal(entries[0].username, null); assert.ok(!JSON.stringify(entries).includes('mod2'), 'anonymous author stays hidden')
    const bell = await call('notifications/list', 0); assert.deepEqual([bell.unread, bell.entries[0].kind, bell.entries[0].username], [1, 'report', null])
    assert.equal((await call('notifications/target?id=' + bell.entries[0].id, 0)).kind, 'report')
    assert.ok(!(await call('notifications/list', 2)).entries.some(entry => entry.kind === 'report'))
    assert.equal((await call('moderation/resolve', 0, { comment_id: comment, remove: false })).status, 200)
    assert.equal((await call('moderation/reports', 0)).entries.length, 0); assert.equal((await call('notifications/count', 0)).unread, 0)
    assert.equal((await call('moderation/resolve', 0, { comment_id: comment, remove: true })).status, 404, 'admins cannot delete comments nobody reported')
    const second = (await call('discussions/add', 1, { item_id: item, body: 'İkinci yorum' })).entry.id
    assert.equal((await report(2, { comment_id: second, reason: 'spoiler' })).status, 200)
    assert.equal((await call('moderation/resolve', 0, { comment_id: second, remove: true })).status, 200)
    assert.deepEqual((await call('discussions/list?item_id=' + item, 1)).entries.map(entry => entry.body), ['Botanik güzeldi'])
  } finally { if (app) await new Promise(resolve => app.close(resolve)); await db.close() }
})
