import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'

// Son ilerleme anı yalnızca gerçekten ilerleyince değişir; eski kayıtlar aktivite kayıtlarından doldurulur.
test('the last progress moment follows progress, not other edits', async () => {
  const db = new PGlite()
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    const files = (await readdir(dir)).filter(f => f.endsWith('.sql')).sort(), at = files.findIndex(f => f.startsWith('054_'))
    const run = async list => { for (const file of list) await db.exec(await readFile(new URL(file, dir), 'utf8')) }
    await run(files.slice(0, at))
    const user = (await db.query("INSERT INTO accounts.users(email,email_verified_at) VALUES('progress@example.test',now()) RETURNING id")).rows[0].id
    await db.query("INSERT INTO collection.profiles(id,username,display_name) VALUES($1,'ilerle','İlerle')", [user])
    const hash = createHash('sha256').update('f'.repeat(64)).digest('hex')
    await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [hash, user])
    const add = async (title, status) => (await db.query("INSERT INTO collection.items(user_id,category,title,status,added_at) VALUES($1,'dizi',$2,$3,now()-interval '80 days') RETURNING id::text", [user, title, status])).rows[0].id
    const days = async id => (await db.query('SELECT round(extract(epoch FROM now()-progress_at)/86400)::int AS d FROM collection.items WHERE id=$1', [id])).rows[0].d
    const write = async (id, data) => {
      const { title, revision } = (await db.query('SELECT title,revision FROM collection.items WHERE id=$1', [id])).rows[0]
      return (await db.query('SELECT collection.write_own_item($1,$2,$3,$4) AS item', [hash, id, revision, JSON.stringify({ category: 'dizi', title, ...data })])).rows[0].item
    }
    const old = await add('Kaydı olan', 'devam'), silent = await add('Kaydı olmayan', 'devam'), done = await add('Biten', 'bitti')
    for (const [id, ago] of [[old, 60], [old, 40], [done, 40]])
      await db.query("INSERT INTO collection.access_activity(actor_id,action,origin,details,occurred_at) VALUES($1,'item_updated','server',jsonb_build_object('item_id',$2::text),now()-make_interval(days=>$3))", [user, id, ago])
    await run(files.slice(at))
    assert.equal(await days(old), 40)
    assert.equal(await days(silent), null)
    assert.equal(await days(done), null)

    await write(old, { status: 'devam', rating: 8, note: 'Güzel' })
    assert.equal(await days(old), 40)
    const moved = await write(old, { status: 'devam', progress: { season: 1, position: 4 } })
    assert.ok(moved.progress_at)
    assert.equal(await days(old), 0)
    await write(old, { status: 'bitti' })
    assert.equal(await days(old), null)

    const waiting = await add('Bekleyen', 'bekliyor')
    assert.equal(await days(waiting), null)
    await write(waiting, { status: 'devam' })
    assert.equal(await days(waiting), 0)
  } finally {
    await db.close()
  }
})
