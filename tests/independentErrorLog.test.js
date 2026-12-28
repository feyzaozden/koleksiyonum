import { test } from 'node:test'
import assert from 'node:assert/strict'
import net from 'node:net'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('server errors are recorded without personal data, only admins read them, and bad URLs do not crash the server', async () => {
  const db = new PGlite(); let app
  const original = console.error; console.error = () => {}
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const f of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(f, dir), 'utf8'))
    const ids = [], tokens = ['a', 'b'].map(c => c.repeat(64))
    for (let i = 0; i < 2; i++) {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [`error${i}@example.test`])).rows[0].id; ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, 'error' + i])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(tokens[i]).digest('hex'), id])
    }
    await db.query('INSERT INTO collection.admins(user_id) VALUES($1)', [ids[0]])
    const item = (await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'film','A') RETURNING id::text", [ids[0]])).rows[0].id
    await db.exec('SET ROLE collection_app')
    let broken = false, logged = 0
    const query = async (sql, args) => {
      if (broken && !sql.includes('log_server_error')) throw Object.assign(new Error('Query read timeout'), { code: 'XX000' })
      const result = await db.query(sql, args); if (sql.includes('log_server_error')) logged++; return result
    }
    app = createApp({ query }, { origin: 'https://test.example' })
    await new Promise(r => app.listen(0, '127.0.0.1', r))
    const { port } = app.address(), base = `http://127.0.0.1:${port}`
    const call = async (path, user = 0, body) => {
      const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { Cookie: `__Host-koleksiyonum_session=${tokens[user]}`, Origin: 'https://test.example', 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
      return { status: r.status, ...await r.json() }
    }
    const raw = target => new Promise((resolve, reject) => {
      const socket = net.connect(port, '127.0.0.1'); let text = ''
      socket.on('data', d => { text += d }); socket.on('close', () => resolve(text)); socket.on('error', reject)
      socket.write(`GET ${target} HTTP/1.1\r\nHost: a\r\nConnection: close\r\n\r\n`)
    })
    for (const target of ['//%5B/../api/collection/x', '//']) assert.match(await raw(target), /^HTTP\/1\.1 400/)
    assert.equal((await fetch(base + '/health')).status, 200, 'the server is still up')

    broken = true
    for (let i = 0; i < 2; i++) assert.equal((await call('/api/collection/social/profile?user_id=' + ids[1])).status, 503)
    broken = false
    for (let i = 0; i < 50 && logged < 2; i++) await new Promise(r => setTimeout(r, 10))
    assert.equal((await call('/api/collection/activity/errors', 1)).status, 403)
    assert.equal((await call('/api/collection/activity/errors?x=1')).status, 400)
    const { entries } = await call('/api/collection/activity/errors')
    assert.equal(entries.length, 1, 'expected client errors (4xx) are not recorded')
    assert.equal(entries[0].source, 'GET /api/collection/social/profile'); assert.equal(entries[0].count, 2)
    assert.equal(entries[0].status, 503); assert.equal(entries[0].code, 'XX000'); assert.equal(entries[0].message, 'Query read timeout')
    assert.ok(!JSON.stringify(entries).includes(ids[1])); assert.ok(!JSON.stringify(entries).includes(tokens[0]))
    await assert.rejects(db.query('SELECT * FROM collection.server_errors'), /permission denied/)

    const long = await call('/api/collection/discussions/add', 0, { item_id: item, body: 'ş'.repeat(1001) })
    assert.equal(long.status, 400); assert.match(long.error, /1000/)
    assert.equal((await call('/api/collection/discussions/add', 0, { item_id: item, body: 'ş'.repeat(1000) })).status, 200)
  } finally { console.error = original; if (app) await new Promise(r => app.close(r)); await db.close() }
})
