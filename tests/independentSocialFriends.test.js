import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

// Profildeki "Arkadaşları" listesi içeriklerle aynı kurala uyar ve bakan kişinin ilişkisini döndürür.
test('friends list follows profile visibility and reports the viewer relationship', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    // 0: Ada (gizli), 1: Bora (gizli), 2: Cem (açık), 3: Deniz (gizli, kimseyle arkadaş değil), 4: Ece (kapatılmış hesap)
    const names = ['ada', 'bora', 'cem', 'deniz', 'ece'], tokens = names.map((_, i) => String(i + 1).repeat(64)), ids = []
    for (const [i, name] of names.entries()) {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [name + '@example.test'])).rows[0].id
      ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name,is_public) VALUES($1,$2,$3,$4)', [id, name, name[0].toUpperCase() + name.slice(1), i === 2])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(tokens[i]).digest('hex'), id])
      await db.query('INSERT INTO collection.profile_photos(user_id,image) VALUES($1,$2)', [id, Buffer.from('photo')])
    }
    const friends = [[0, 1], [1, 2], [1, 4]]
    for (const [a, b] of friends) await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted',now())", [ids[a], ids[b]])
    await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'pending')", [ids[3], ids[1]])
    await db.query('UPDATE accounts.users SET disabled_at=now() WHERE id=$1', [ids[4]])
    await db.exec('SET ROLE collection_app')
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    const base = `http://127.0.0.1:${app.address().port}/api/collection/social/friends?`
    const call = (target, viewer, extra = {}) => fetch(base + new URLSearchParams({ user_id: ids[target], ...extra }), { headers: { Cookie: `__Host-koleksiyonum_session=${tokens[viewer]}` } })
    const list = async (target, viewer) => { const r = await call(target, viewer); assert.equal(r.status, 200); return r.json() }

    // Gizli hesabın arkadaşlarını yabancı göremez; bekleyen istek de yetmez.
    assert.equal((await call(1, 3)).status, 403)
    assert.equal((await fetch(base + new URLSearchParams({ user_id: ids[1] }))).status, 401)
    assert.equal((await call(1, 0, { limit: 5 })).status, 400)

    // Arkadaş bakınca: kendisi en başta "me", kapatılmış hesap ve bekleyen istek listede yok.
    const fromAda = await list(1, 0)
    assert.equal(fromAda.total, 2)
    assert.deepEqual(fromAda.people.map(p => [p.username, p.relationship]), [['ada', 'me'], ['cem', 'none']])
    assert.deepEqual(fromAda.people.map(p => p.has_photo), [true, true])
    assert.ok(!('email' in fromAda.people[0]) && !('bio' in fromAda.people[0]))

    // Herkese açık hesabın listesini herkes görür; gizli kişinin fotoğrafı yabancıya işaretlenmez.
    const fromDeniz = await list(2, 3)
    assert.deepEqual(fromDeniz.people.map(p => [p.username, p.relationship, p.has_photo]), [['bora', 'outgoing', false]])

    // Kişi kendi listesini görür.
    assert.deepEqual((await list(0, 0)).people.map(p => [p.username, p.relationship]), [['bora', 'accepted']])
  } finally {
    await new Promise(resolve => app ? app.close(resolve) : resolve())
    await db.close()
  }
})
