import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('activity log lists new accounts, including earlier ones at their real date, and pages by date', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url), files = (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()
    const run = async list => { for (const f of list) await db.exec(await readFile(new URL(f, dir), 'utf8')) }
    const at = files.findIndex(f => f.startsWith('053_')), token = 'a'.repeat(64), ids = []
    await run(files.slice(0, at))
    for (const [name, days] of [['yonetici', 100], ['eski', 60], ['yeni', 2]]) {
      const id = (await db.query("INSERT INTO accounts.users(email,email_verified_at,password_hash,created_at) VALUES($1,now(),$2,now()-$3*interval '1 day') RETURNING id", [name + '@example.test', 'scrypt$131072$8$1$' + 'a'.repeat(32) + '$' + 'b'.repeat(128), days])).rows[0].id
      ids.push(id); await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, name])
    }
    await db.query('INSERT INTO collection.admins(user_id) VALUES($1)', [ids[0]])
    await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(token).digest('hex'), ids[0]])
    for (let i = 0; i < 55; i++) await db.query("INSERT INTO collection.access_activity(actor_id,action,origin,occurred_at) VALUES($1,'auth_login','server',now()-interval '10 days'+$2*interval '1 minute')", [ids[1], i])
    await run(files.slice(at))
    await db.exec('SET ROLE collection_app')
    await db.query('SELECT accounts.register_user($1,$2,$3,$4)', ['taze@example.test', 'scrypt$131072$8$1$' + 'a'.repeat(32) + '$' + 'b'.repeat(128), 'taze', 'Taze'])
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    const list = async filters => (await (await fetch(`http://127.0.0.1:${app.address().port}/api/collection/activity/list?` + new URLSearchParams(filters), { headers: { Cookie: '__Host-koleksiyonum_session=' + token } })).json()).entries
    const created = await list({ action: 'account_created' })
    assert.deepEqual(created.map(e => e.username), ['taze', 'yeni', 'eski'])
    assert.ok(created.every(e => e.origin === 'server')); assert.ok(Date.now() - new Date(created[2].occurred_at) > 59 * 864e5)
    assert.deepEqual((await list({ action: 'account_created', username: 'yeni' })).map(e => e.username), ['yeni'])
    const first = await list({}), rest = await list({ before_id: first.at(-1).id })
    assert.equal(first.length, 50); assert.equal(rest.length, 8)
    assert.equal(first[0].username, 'taze'); assert.equal(rest.at(-1).action, 'account_created'); assert.equal(rest.at(-1).username, 'eski')
    assert.equal(new Set([...first, ...rest].map(e => e.id)).size, 58)
  } finally { if (app) { app.closeAllConnections(); await new Promise(resolve => app.close(resolve)) } await db.close() }
})
