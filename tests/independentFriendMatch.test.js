import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { pickMatch, startCatalogMatch } from '../backend/src/catalog-match.js'

test('taste match is only for friends, matches the same work under different names and needs three common ratings', async () => {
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
    const add = (user, title, rating, category = 'kitap', extra = {}) => db.query('INSERT INTO collection.items(user_id,category,title,creator,rating,source,source_id,year,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
      [ids[user], category, title, extra.creator ?? '', rating, extra.tmdb ? 'tmdb' : null, extra.tmdb ?? null, extra.year ?? null, extra.status ?? 'bitti'])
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
    assert.equal(first.shared, 5); assert.equal(first.rated, 4); assert.equal(first.percent, 86)
    assert.equal(new Date(first.since).toISOString(), '2026-11-19T10:00:00.000Z')
    // Listede bütün ortak içerikler vardır; puanı eksik olan sonda.
    assert.deepEqual(first.items.map(x => [x.mine, x.theirs]), [[9, 10], [8, 8], [9, 5], [6, 6], [null, 4]])

    // Yeni ortak puanla yüzde güncellenir: farklar 1, 4, 0, 0, 0 → ortalama 1 → 100 - 11,1 = 89. Diğer taraftan da aynı yüzde.
    await db.exec('RESET ROLE'); await add(0, 'Beş', 7); await add(1, 'Beş', 7); await db.exec('SET ROLE collection_app')
    assert.equal((await (await call(0, 1)).json()).percent, 89)
    const other = await (await call(1, 0)).json()
    assert.equal(other.percent, 89); assert.equal(other.items.length, 6); assert.ok(other.items.some(x => x.mine === 5 && x.theirs === 9))

    // Aynı adlı iki ayrı film (yılları uzak) karışmaz; birinde bekleyen içerik ortak sayısına girmez, ayrı işaretlenir.
    await db.exec('RESET ROLE')
    await add(0, 'Örümcek', 1, 'film', { year: '2002' }); await add(1, 'Örümcek', 8, 'film', { year: '2026' })
    await add(0, 'Yeni Gün', null, 'film', { tmdb: 77, status: 'bekliyor' }); await add(1, 'Brand New Day', 8, 'film', { tmdb: 77 })
    await add(0, 'Oyuncak Hikâyesi 5', 7, 'film', { tmdb: 88, year: '2026' }); await add(1, 'Toy Story 5', 6, 'film', { year: '2026' })
    await db.exec('SET ROLE collection_app')
    const before = await (await call(0, 1)).json()
    assert.equal(before.shared, 6); assert.deepEqual(before.items.filter(x => x.waiting).map(x => [x.mine, x.theirs, x.my_status]), [[null, 8, 'bekliyor']])
    // Elle eklenen başlık TMDB'de bulununca farklı dildeki kayıtla eşleşir; ikinci turda yeniden aranmaz.
    const asked = [], fetchImpl = async url => { asked.push(url.searchParams.get('query')); return { ok: true, json: async () => ({ results: url.searchParams.get('query') === 'Toy Story 5' ? [{ id: 88, title: 'Oyuncak Hikâyesi 5', original_title: 'Toy Story 5', release_date: '2026-06-17' }] : [] }) } }
    for (let round = 0; round < 2; round++) { const stop = startCatalogMatch({ query: (...args) => db.query(...args) }, { token: 'x', fetchImpl, pause: 0 }); await stop.first; stop() }
    assert.deepEqual(asked.sort(), ['Toy Story 5', 'Örümcek', 'Örümcek'])
    const after = await (await call(0, 1)).json()
    assert.equal(after.shared, 7); assert.ok(after.items.some(x => x.mine === 7 && x.theirs === 6))
  } finally {
    await new Promise(resolve => app ? app.close(resolve) : resolve())
    await db.close()
  }
})

test('catalog titles are matched only when there is one certain result', () => {
  const film = (id, title, date, original = title) => ({ id, title, original_title: original, release_date: date })
  const both = [film(1, 'Örümcek-Adam', '2002-05-01', 'Spider-Man'), film(2, 'Spider-Man', '1977-09-14')]
  assert.equal(pickMatch({ category: 'film', title: 'Spider-Man', year: '2002' }, both), 1)
  assert.equal(pickMatch({ category: 'film', title: 'spider man', year: null }, both), null)
  assert.equal(pickMatch({ category: 'film', title: 'Spider-Man', year: '2026' }, both), null)
  assert.equal(pickMatch({ category: 'film', title: 'Ironman', year: '2008' }, [film(3, 'Iron Man', '2008-05-02')]), 3)
  assert.equal(pickMatch({ category: 'dizi', title: 'Euphoria', year: '2026' }, [{ id: 4, name: 'Euphoria', original_name: 'Euphoria', first_air_date: '2019-06-16' }]), 4)
})
