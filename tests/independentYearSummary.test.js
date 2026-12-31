import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'
import { buildYearSummaryEmail, sendYearSummaryEmails } from '../backend/src/year-summary.js'

test('year summary: 1 January delivery, counts, league, empty accounts, bell, e-mail and API', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const tokens = ['a', 'b', 'c', 'd'].map(c => c.repeat(64)), ids = []
    for (let n = 0; n < 4; n++) {
      const id = (await db.query("INSERT INTO accounts.users(email,email_verified_at,created_at) VALUES($1,now(),'2025-06-01') RETURNING id", [`year${n}@example.test`])).rows[0].id; ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name) VALUES($1,$2,$3)', [id, `year${n}`, `Kişi ${n}`])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [createHash('sha256').update(tokens[n]).digest('hex'), id])
    }
    const [a, b, c, d] = ids
    await db.query("UPDATE collection.profiles SET letter_mode='site' WHERE id=$1", [c])
    for (const friend of [b, c]) await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status) VALUES($1,$2,'accepted')", [a, friend])
    const add = async (user, category, title, status, extra = {}) => {
      const cols = ['user_id', 'category', 'title', 'status', ...Object.keys(extra)], vals = [user, category, title, status, ...Object.values(extra)]
      return (await db.query(`INSERT INTO collection.items(${cols.join(',')}) VALUES(${cols.map((_, i) => '$' + (i + 1)).join(',')}) RETURNING id`, vals)).rows[0]
    }
    const old = { added_at: '2025-12-01T10:00:00+03:00' }
    await add(a, 'film', 'Ocak filmi', 'bitti', { ...old, end_date: '2026-01-03', rating: 10 })
    await add(a, 'film', 'Ağustos 1', 'bitti', { ...old, end_date: '2026-08-14', rating: 8 })
    await add(a, 'dizi', 'Ağustos 2', 'bitti', { ...old, end_date: '2026-08-14', rating: 10 })
    await add(a, 'kitap', 'Hızlı kitap', 'bitti', { ...old, start_date: '2026-08-15', end_date: '2026-08-16', rating: 6 })
    await add(a, 'kitap', 'Yavaş kitap', 'bitti', { ...old, start_date: '2026-02-01', end_date: '2026-03-01' })
    await add(a, 'film', 'Son film', 'bitti', { ...old, end_date: '2026-12-24', rating: 9 })
    await add(a, 'film', 'Geçen yıl', 'bitti', { ...old, end_date: '2025-12-31', rating: 10 })
    await add(a, 'muzik', 'Şarkı', 'bekliyor', { added_at: '2026-05-01T10:00:00+03:00', rating: 10 })
    await add(a, 'dizi', 'Yarım dizi', 'devam', { added_at: '2026-04-01T10:00:00+03:00', start_date: '2026-04-02' })
    for (const n of [1, 2, 3, 4]) await add(b, 'kitap', `B kitap ${n}`, 'bitti', { ...old, end_date: `2026-0${n}-10` })
    // d'nin hiç içeriği yok.

    const deliver = async at => (await db.query('SELECT collection.deliver_year_summaries_at($1) AS n', [at])).rows[0].n
    assert.equal(await deliver('2026-12-31T23:59:00+03:00'), 0)
    assert.equal(await deliver('2027-01-01T00:00:00+03:00'), 4)
    assert.equal(await deliver('2027-01-01T00:01:00+03:00'), 0)
    const rows = (await db.query('SELECT user_id,year,data FROM collection.year_summaries')).rows
    assert.equal(rows.length, 4)
    const data = rows.find(r => r.user_id === a).data
    assert.equal(data.year, 2026); assert.equal(data.name, 'Kişi 0')
    assert.deepEqual(data.counts, { film: 3, dizi: 1, kitap: 2, muzik: 1 })
    assert.equal(data.total, 7)
    assert.equal(data.added, 2)
    assert.deepEqual(data.busiest, { month: 8, count: 3 })
    assert.equal(data.avg_rating, 9) // (10+8+10+6+9)/5 = 8.6
    assert.equal(data.tens_total, 3); assert.equal(data.tens.length, 3)
    assert.equal(data.first.title, 'Ocak filmi'); assert.equal(data.first.date, '2026-01-03')
    assert.equal(data.last.title, 'Son film')
    assert.equal(data.months.length, 12); assert.equal(data.months[7].length, 3)
    // Nisan'da yalnızca başlanan dizi var; Şubat'ta başlanıp Mart'ta biten kitap iki ayda da görünür.
    assert.deepEqual(data.months[3].map(x => x.title + ':' + x.kind), ['Yarım dizi:started'])
    assert.deepEqual([data.months[1], data.months[2]].map(list => list.map(x => x.title + ':' + x.kind)), [['Yavaş kitap:started'], ['Yavaş kitap:done']])
    assert.equal(data.awards.film.title, 'Ocak filmi'); assert.equal(data.awards.muzik.title, 'Şarkı')
    assert.equal(data.records.fastest_book.title, 'Hızlı kitap'); assert.equal(data.records.fastest_book.days, 2)
    assert.equal(data.records.streak, 1) // 3 Oca, 1 Mar, 14 Ağu, 16 Ağu, 24 Ara: art arda iki gün yok
    assert.deepEqual(data.records.best_day, { date: '2026-08-14', count: 2 })
    assert.deepEqual(data.league.map(p => [p.username, p.total, p.place, p.me]), [['year0', 7, 1, true], ['year1', 4, 2, false], ['year2', 0, 3, false]])
    assert.equal(data.league_place, 1); assert.equal(data.league_size, 3)
    assert.deepEqual(data.book_champ, { name: 'Kişi 1', me: false, count: 4 })
    assert.deepEqual(data.film_champ, { name: null, me: true, count: 3 })
    assert.equal(data.carry_total, 1); assert.equal(data.carry[0].title, 'Yarım dizi')
    const empty = rows.find(r => r.user_id === d).data
    assert.equal(empty.total, 0); assert.equal(empty.busiest, null); assert.equal(empty.avg_rating, null); assert.deepEqual(empty.league.map(p => p.me), [true])

    // Zil: herkese bir bildirim, listede yılı görünür, hedefi özettir.
    await db.exec('SET ROLE collection_app')
    await assert.rejects(db.query('SELECT collection.deliver_year_summaries_at(now())'), /permission denied/)
    await assert.rejects(db.query('SELECT collection.year_summary_data($1,2026)', [a]), /permission denied/)
    const list = (await db.query("SELECT collection.notifications($1,'list','{}') AS r", [createHash('sha256').update(tokens[0]).digest('hex')])).rows[0].r
    const bell = list.entries.find(e => e.kind === 'year_summary')
    assert.equal(bell.summary_year, 2026); assert.equal(bell.read_at, null)
    const target = (await db.query("SELECT collection.notifications($1,'target',$2) AS r", [createHash('sha256').update(tokens[0]).digest('hex'), JSON.stringify({ id: bell.id })])).rows[0].r
    assert.deepEqual(target, { kind: 'year_summary', year: 2026 })
    await db.exec('RESET ROLE')

    // E-posta: aylık mektup e-postası açık olanlara (c 'site' seçmiş), bir kez.
    // E-posta yalnızca özet açıldıktan sonraki 3 gün gider; test yılın hangi günü çalışırsa çalışsın o günlerdeymiş gibi olsun.
    await db.exec("CREATE OR REPLACE FUNCTION collection.year_summary_due(p_year integer) RETURNS timestamptz LANGUAGE sql STABLE SET search_path='' AS $$ SELECT greatest(collection.year_start(p_year+1),now()-interval '1 hour') $$")
    const sent = []
    const mail = { sendMessage: async message => { sent.push(message); return true } }
    assert.equal(await sendYearSummaryEmails(db, mail, 'https://test.example', { error() {} }), 3)
    assert.equal(await sendYearSummaryEmails(db, mail, 'https://test.example', { error() {} }), 0)
    assert.deepEqual(sent.map(m => m.to).sort(), ['year0@example.test', 'year1@example.test', 'year3@example.test'])
    assert.equal(sent[0].subject, '2026 özetin hazır')
    assert.match(sent[0].html, /collection-app\/#yilin-ozeti/)
    assert.match(sent[0].headers['List-Unsubscribe'], /letters\/unsubscribe\?token=/)
    assert.equal(buildYearSummaryEmail({ name: 'Ada', year: 2026, lang: 'en', openUrl: 'x', unsubscribeUrl: 'y' }).subject, 'Your 2026 summary is ready')

    // API: özetin saati sunucu saatine göre; testte 2027 öncesindeysek "henüz hazır değil", yönetici önizleyebilir.
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, resolve))
    const base = `http://127.0.0.1:${app.address().port}/api/collection/year-summary/`
    const call = (op, n, init = {}) => fetch(base + op, { ...init, headers: { cookie: `__Host-koleksiyonum_session=${tokens[n]}`, ...(init.headers || {}) } })
    assert.equal((await fetch(base + 'status')).status, 401)
    const status = await (await call('status', 0)).json()
    assert.equal(status.year, 2026); assert.equal(status.admin, false)
    assert.equal((await call('preview', 0)).status, 403)
    await db.query('INSERT INTO collection.admins(user_id) VALUES($1)', [a])
    const preview = await (await call('preview', 0)).json()
    assert.equal(preview.summary.preview, true); assert.equal(preview.summary.data.year, 2026)
    assert.equal((await call('open', 0, { method: 'POST', headers: { origin: 'https://evil.example' } })).status, 403)
    assert.equal((await call('nope', 0)).status, 404)

    // Özet müziği: açık depoda durmaz, yönetici siteden yükler; giriş yapmış herkes dinler.
    const mp3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(2048, 7)])
    const put = (n, body, headers = {}) => call('music', n, { method: 'PUT', body, headers: { origin: 'https://test.example', 'content-type': 'audio/mpeg', ...headers } })
    assert.equal((await fetch(base + 'music')).status, 401)
    assert.equal((await call('music', 1)).status, 404)
    assert.equal((await put(1, mp3)).status, 403)
    assert.equal((await put(0, mp3, { origin: 'https://evil.example' })).status, 403)
    assert.equal((await put(0, Buffer.from('<html>not music</html>'))).status, 415)
    assert.equal((await put(0, mp3, { 'content-type': 'text/plain' })).status, 415)
    assert.equal((await put(0, Buffer.alloc(8 * 1024 * 1024 + 1, 0xff))).status, 413)
    assert.deepEqual(await (await put(0, mp3)).json(), { music: true })
    const heard = await call('music', 1)
    assert.equal(heard.status, 200); assert.equal(heard.headers.get('content-type'), 'audio/mpeg')
    assert.deepEqual(Buffer.from(await heard.arrayBuffer()), mp3)
    assert.equal((await call('music', 1, { headers: { 'if-none-match': heard.headers.get('etag') } })).status, 304)
    assert.equal((await call('music', 1, { method: 'HEAD' })).status, 200)
    if (status.available) {
      const opened = await (await call('open', 0, { method: 'POST', headers: { origin: 'https://test.example' } })).json()
      assert.equal(opened.summary.opened, true)
    } else assert.equal((await call('get', 0)).status, 404)
  } finally { app?.close(); await db.close() }
})

test('year summary: someone who opens after the delivery window still gets theirs', async () => {
  const db = new PGlite()
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const id = (await db.query("INSERT INTO accounts.users(email,email_verified_at) VALUES('late@example.test',now()) RETURNING id")).rows[0].id
    await db.query("INSERT INTO collection.profiles(id,username,display_name) VALUES($1,'late','Geç')", [id])
    // Penceresi geçmiş bir yıl için ilk açılışta hazırlanır, bildirimi bir kez düşer.
    const y = (await db.query('SELECT (collection.ensure_year_summary($1,2026,$2)).*', [id, '2027-02-01'])).rows[0]
    assert.equal(y.year, 2026); assert.equal(y.data.total, 0)
    const again = (await db.query('SELECT (collection.ensure_year_summary($1,2026,$2)).id', [id, '2027-02-01'])).rows[0]
    assert.equal(String(again.id), String(y.id))
    assert.equal((await db.query("SELECT count(*)::int AS n FROM collection.notifications WHERE kind='year_summary'")).rows[0].n, 1)
  } finally { await db.close() }
})
