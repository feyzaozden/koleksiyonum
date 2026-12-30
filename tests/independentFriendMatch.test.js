import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('taste match is only for friends, matches items like the shared list and needs five common ratings', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const tokens = ['a', 'b', 'c'].map(c => c.repeat(64)), ids = []
    for (const [i, name] of ['ada', 'bora', 'cem'].entries()) {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [name + '@example.test'])).rows[0].id
      ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name,is_public) VALUES($1,$2,$2,$3)', [id, name, i === 1])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(tokens[i]).digest('hex'), id])
    }
    const add = (user, title, rating, category = 'kitap', extra = {}) => db.query('INSERT INTO collection.items(user_id,category,title,creator,rating,source,source_id) VALUES($1,$2,$3,$4,$5,$6,$7)',
      [ids[user], category, title, extra.creator ?? '', rating, extra.tmdb ? 'tmdb' : null, extra.tmdb ?? null])
    await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted','2026-11-19T10:00:00Z')", [ids[1], ids[0]])
    await add(0, 'Bir', 9); await add(1, 'bir', 10)
    await add(0, 'Film', 9, 'film', { tmdb: 5 }); await add(1, 'Film adı', 5, 'film', { tmdb: 5 })
    await add(0, 'Üç', 8); await add(1, 'Üç', 8)
    await add(0, 'Dört', 6); await add(1, 'Dört', 6)
    await add(0, 'Şarkı', 7, 'muzik', { creator: 'A' }); await add(1, 'Şarkı', 7, 'muzik', { creator: 'B' })
    await add(0, 'Puansız', null); await add(1, 'Puansız', 4)
    await db.exec('SET ROLE collection_app')
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    const call = (viewer, target) => fetch(`http://127.0.0.1:${app.address().port}/api/collection/social/match?user_id=${ids[target]}`, { headers: { Cookie: `__Host-koleksiyonum_session=${tokens[viewer]}` } })

    // Arkadaş olmayan, hesap herkese açık olsa da göremez; kişi kendisiyle karşılaştırılmaz.
    assert.equal((await call(2, 1)).status, 403)
    assert.equal((await call(0, 0)).status, 403)

    const first = await (await call(0, 1)).json()
    assert.equal(first.shared, 5); assert.equal(first.rated, 4); assert.equal(first.percent, null)
    assert.equal(new Date(first.since).toISOString(), '2026-11-19T10:00:00.000Z')
    // Listede bütün ortak içerikler vardır; puanı eksik olan sonda.
    assert.deepEqual(first.items.map(x => [x.mine, x.theirs]), [[9, 10], [8, 8], [9, 5], [6, 6], [null, 4]])

    // Beşinci ortak puanla yüzde çıkar: farklar 1, 4, 0, 0, 0 → ortalama 1 → 100 - 11,1 = 89. Diğer taraftan da aynı yüzde.
    await db.exec('RESET ROLE'); await add(0, 'Beş', 7); await add(1, 'Beş', 7); await db.exec('SET ROLE collection_app')
    assert.equal((await (await call(0, 1)).json()).percent, 89)
    const other = await (await call(1, 0)).json()
    assert.equal(other.percent, 89); assert.equal(other.items.length, 6); assert.ok(other.items.some(x => x.mine === 5 && x.theirs === 9))
  } finally {
    await new Promise(resolve => app ? app.close(resolve) : resolve())
    await db.close()
  }
})
