import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

// İzlenen bölümler gün gün tutulur: ilerleyince eklenir, geri alınca düşülür, düzeltmeler sayılmaz, başkası göremez.
test('watched episodes are counted per day', async () => {
  const db = new PGlite()
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const person = async (name, letter) => {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [name + '@example.test'])).rows[0].id
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$2)', [id, name])
      const hash = createHash('sha256').update(letter.repeat(64)).digest('hex')
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [hash, id])
      return { id, hash }
    }
    const me = await person('izleyen', 'a'), other = await person('baskasi', 'b')
    const add = async (title, status = 'devam', progress = {}) => (await db.query("INSERT INTO collection.items(user_id,category,title,status,progress,added_at) VALUES($1,'dizi',$2,$3,$4,now()-interval '9 days') RETURNING id::text", [me.id, title, status, progress])).rows[0].id
    const write = async (id, data) => {
      const { title, revision } = (await db.query('SELECT title,revision FROM collection.items WHERE id=$1', [id])).rows[0]
      await db.query('SELECT collection.write_own_item($1,$2,$3,$4)', [me.hash, id, revision, JSON.stringify({ category: 'dizi', title, ...data })])
    }
    const log = async hash => (await db.query('SELECT collection.list_watch_log($1) AS r', [hash])).rows[0].r.days
    const count = async id => (await log(me.hash)).filter(row => row.item_id === id).reduce((sum, row) => sum + row.episodes, 0)
    const at = (season, position, more = {}) => ({ status: 'devam', progress: { season, position, ...more } })

    const show = await add('Dizi', 'devam', { season: 1, position: 3 })
    await write(show, { status: 'devam', note: 'Güzel' })
    assert.equal(await count(show), 0)
    await write(show, at(1, 4)); await write(show, at(1, 13))
    assert.equal(await count(show), 10)
    await write(show, at(1, 12))
    assert.equal(await count(show), 9)
    await write(show, at(2, 3, { episodes: { 1: 13 } }))
    assert.equal(await count(show), 13)
    await write(show, at(1, 12, { episodes: { 1: 13 } }))
    assert.equal(await count(show), 9)
    await write(show, at(1, 900))
    assert.equal(await count(show), 9)
    const today = (await db.query("SELECT (now() AT TIME ZONE 'Europe/Istanbul')::date::text AS d")).rows[0].d
    assert.deepEqual((await log(me.hash)).map(row => row.day), [today])

    // Bugün başlayan dizide ilk girilen yer sayılır; yarısında eklenende sayılmaz.
    const waiting = await add('Bekleyen', 'bekliyor'), halfway = await add('Yarısında')
    await write(waiting, at(1, 6))
    assert.equal(await count(waiting), 5)
    await db.query("UPDATE collection.items SET started_at=now()-interval '5 days' WHERE id=$1", [halfway])
    await write(halfway, at(1, 6))
    assert.equal(await count(halfway), 0)

    // Bitirince kalan bölümler bitiş gününe yazılır.
    const last = await add('Biten', 'devam', { season: 2, position: 7, seasons: 2, episodes: { 2: 10 } })
    await write(last, { status: 'bitti', end_date: '2026-12-30' })
    assert.deepEqual((await log(me.hash)).filter(row => row.item_id === last), [{ item_id: last, day: '2026-12-30', episodes: 4 }])

    assert.deepEqual(await log(other.hash), [])
    await db.query('DELETE FROM collection.items WHERE id=$1', [show])
    assert.equal(await count(show), 0)
  } finally {
    await db.close()
  }
})
