import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { hashPassword } from '../backend/src/password.js'

const sha = value => createHash('sha256').update(value).digest('hex')
async function setup(count) {
  const db = new PGlite()
  await db.exec('CREATE ROLE collection_app')
  const dir = new URL('../backend/migrations/', import.meta.url)
  for (const f of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(f, dir), 'utf8'))
  const ids = [], tokens = Array.from({ length: count }, (_, i) => 'abcdef'[i].repeat(64)), hash = await hashPassword('Deneme2026!x')
  for (let i = 0; i < count; i++) {
    const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at,password_hash) VALUES($1,now(),$2) RETURNING id', [`self${i}@example.test`, hash])).rows[0].id; ids.push(id)
    await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, 'self' + i])
    await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [sha(tokens[i]), id])
  }
  await db.query('INSERT INTO collection.admins(user_id) VALUES($1)', [ids[0]])
  const app = createApp({ query: (...a) => db.query(...a) }, { origin: 'https://test.example', requirePasswordSymbol: true })
  await new Promise(r => app.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${app.address().port}/api/collection/`
  const call = async (path, user, body, origin = 'https://test.example') => {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { Cookie: `__Host-koleksiyonum_session=${tokens[user]}`, Origin: origin, 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) })
    return { status: r.status, cookie: r.headers.get('set-cookie'), ...await r.json() }
  }
  return { db, ids, app, call, base, close: async () => { await new Promise(r => app.close(r)); await db.close() } }
}

test('people delete their own account with their password; admins cannot', async () => {
  const { db, ids, call, base, close } = await setup(3)
  try {
    await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'film','A'),($2,'film','B')", [ids[1], ids[2]])
    await db.exec('SET ROLE collection_app')
    const right = { password: 'Deneme2026!x' }
    assert.equal((await fetch(base + 'delete-account')).status, 405)
    assert.equal((await fetch(base + 'delete-account', { method: 'POST', headers: { Origin: 'https://test.example', 'Content-Type': 'application/json' }, body: JSON.stringify(right) })).status, 401)
    assert.equal((await call('delete-account', 1, right, 'https://evil.test')).status, 403)
    assert.equal((await call('delete-account', 1, { ...right, user_id: ids[2] })).status, 400)
    const wrong = await call('delete-account', 1, { password: 'Yanlis2026!x' }); assert.equal(wrong.status, 400); assert.match(wrong.error, /yanlış/)
    assert.equal((await call('delete-account', 0, right)).status, 403)
    const done = await call('delete-account', 1, right)
    assert.equal(done.status, 200); assert.match(done.cookie, /Max-Age=0/)
    assert.equal((await call('profile', 1)).status, 401)
    await db.exec('RESET ROLE')
    assert.deepEqual((await db.query('SELECT username FROM collection.profiles ORDER BY username')).rows.map(r => r.username), ['self0', 'self2'])
    assert.deepEqual((await db.query('SELECT title FROM collection.items')).rows.map(r => r.title), ['B'])
  } finally { await close() }
})

test('only old, empty, unverified sign-ups are removed', async () => {
  const { db, close } = await setup(1)
  try {
    const add = async (name, age, extra = '') => {
      const id = (await db.query(`INSERT INTO accounts.users(email,created_at${extra ? ',disabled_at' : ''}) VALUES($1,now()-$2::interval${extra ? ',now()' : ''}) RETURNING id`, [name + '@example.test', age])).rows[0].id
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, name]); return id
    }
    await add('eski', '8 days'); await add('yeni', '6 days'); await add('durdurulmus', '30 days', 'x')
    const full = await add('dolu', '30 days'), pending = await add('bekleyen', '30 days')
    await db.query("INSERT INTO collection.items(user_id,category,title) VALUES($1,'film','A')", [full])
    await db.query("INSERT INTO accounts.action_tokens VALUES($1,$2,'verify',now()+interval '1 hour')", ['a'.repeat(64), pending])
    await db.exec('SET ROLE collection_app')
    assert.equal((await db.query('SELECT accounts.purge_unverified() AS n')).rows[0].n, 1)
    assert.equal((await db.query("SELECT accounts.username_available('eski') AS ok")).rows[0].ok, true)
    await db.exec('RESET ROLE')
    assert.deepEqual((await db.query('SELECT username FROM collection.profiles ORDER BY username')).rows.map(r => r.username), ['bekleyen', 'dolu', 'durdurulmus', 'self0', 'yeni'])
  } finally { await close() }
})

test('shared items match catalog records and titles, count people once and hide private accounts', async () => {
  const { db, ids, call, close } = await setup(4)
  try {
    await db.query('UPDATE collection.profiles SET is_public=true WHERE id=ANY($1)', [[ids[1], ids[3]]])
    const add = (user, category, title, source = null, status = 'bitti', rating = null) => db.query('INSERT INTO collection.items(user_id,category,title,source,source_id,status,rating) VALUES($1,$2,$3,$4,$5,$6,$7)', [ids[user], category, title, source && 'tmdb', source, status, rating])
    await add(0, 'film', 'Aftersun', 10, 'bitti', 9); await add(1, 'film', '  AFTERSUN', null, 'bitti', 8); await add(2, 'film', 'Aftersun', 10)
    await add(1, 'film', 'Dune', 1); await add(3, 'film', 'Dune', 2)
    await add(1, 'kitap', 'İnce Memed'); await add(3, 'kitap', 'ince memed')
    await add(1, 'dizi', 'Dark', 5); await add(3, 'dizi', 'Dark', 5, 'devam')
    await db.exec('SET ROLE collection_app')
    assert.equal((await call('activity/shared', 1)).status, 403)
    const { entries } = await call('activity/shared', 0)
    assert.deepEqual(entries.map(e => [e.category, e.total, e.hidden, e.people.map(p => [p.username, p.rating])]), [
      ['film', 3, 1, [['self0', 9], ['self1', 8]]],
      ['kitap', 2, 0, [['self1', null], ['self3', null]]],
    ], 'different films with the same title and unfinished items are not shared')
    assert.ok(!JSON.stringify(entries).includes('self2'))
  } finally { await close() }
})
