import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { createApp } from '../backend/src/app.js'

test('the Claude connection is admin-only, read-only, anonymous and revocable', async () => {
  const db = new PGlite(); let app
  try {
    await db.exec('CREATE ROLE collection_app')
    const dir = new URL('../backend/migrations/', import.meta.url)
    for (const file of (await readdir(dir)).filter(f => f.endsWith('.sql')).sort()) await db.exec(await readFile(new URL(file, dir), 'utf8'))
    const sha = value => createHash('sha256').update(value).digest('hex')
    // 0 yönetici, 1 açık hesap, 2 arkadaş, 3 ve 4 gizli yabancı
    const tokens = ['a', 'b', 'c', 'd', 'e'].map(c => c.repeat(64)), ids = []
    for (let n = 0; n < 5; n++) {
      const id = (await db.query('INSERT INTO accounts.users(email,email_verified_at) VALUES($1,now()) RETURNING id', [`gizliposta${n}@example.test`])).rows[0].id; ids.push(id)
      await db.query('INSERT INTO collection.profiles(id,username,display_name,is_public) VALUES($1,$2,$3,$4)', [id, `kullanici${n}`, `Görünen Ad ${n}`, n === 1])
      await db.query('INSERT INTO accounts.sessions(token_hash,user_id) VALUES($1,$2)', [sha(tokens[n]), id])
    }
    await db.query('INSERT INTO collection.admins(user_id) VALUES($1)', [ids[0]])
    await db.query("INSERT INTO collection.friendships(requester_id,recipient_id,status,accepted_at) VALUES($1,$2,'accepted',now())", [ids[2], ids[0]])
    const add = (user, category, title, status, rating, end) => db.query("INSERT INTO collection.items(user_id,category,title,creator,status,rating,end_date,note) VALUES($1,$2,$3,'Yönetmen',$4,$5,$6,'GİZLİNOT')", [ids[user], category, title, status, rating, end])
    for (const [user, rating] of [[0, 9], [1, 8], [2, 3], [3, 10]]) await add(user, 'film', 'Aftersun', 'bitti', rating, '2026-12-05')
    for (const [user, rating] of [[0, 7], [1, 7]]) await add(user, 'film', 'Past Lives', 'bitti', rating, '2026-11-10')
    await add(1, 'kitap', 'Işık Bahçesi', 'bekliyor', null, null)
    await add(3, 'film', 'Tek Gizlide', 'bitti', 5, '2026-12-01')
    for (const user of [3, 4]) await add(user, 'dizi', 'İki Gizlide', 'bitti', 6, '2026-12-02')
    const before = JSON.stringify((await db.query('SELECT * FROM collection.items ORDER BY id')).rows)
    await db.exec('SET ROLE collection_app')
    app = createApp({ query: (...args) => db.query(...args) }, { origin: 'https://test.example' })
    await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
    const base = `http://127.0.0.1:${app.address().port}/api/collection/claude`
    const manage = async (op, user, origin = 'https://test.example') => {
      const res = await fetch(`${base}/${op}`, { method: op === 'status' ? 'GET' : 'POST', headers: { Cookie: `__Host-koleksiyonum_session=${tokens[user]}`, Origin: origin } })
      return { status: res.status, ...await res.json() }
    }
    for (const op of ['status', 'create', 'revoke']) assert.equal((await manage(op, 1)).status, 403, op)
    assert.equal((await manage('create', 0, 'https://evil.test')).status, 403)
    assert.equal((await manage('status', 0)).connected, false)
    const made = await manage('create', 0)
    assert.match(made.key, /^kol_[a-f0-9]{64}$/); assert.equal(made.url, 'https://test.example/api/collection/claude')
    assert.deepEqual(made.people.map(person => person.username).sort(), ['kullanici0', 'kullanici1', 'kullanici2'], 'strangers with private accounts are not named')
    const status = await manage('status', 0); assert.equal(status.key, undefined); assert.equal(status.last_used_at, null)

    const post = async (body, headers = {}) => {
      const res = await fetch(base, { method: 'POST', headers: { Authorization: 'Bearer ' + made.key, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })
      const raw = await res.text(); return { status: res.status, headers: res.headers, raw, ...(raw ? JSON.parse(raw) : {}) }
    }
    const rpc = (method, params, headers) => post({ jsonrpc: '2.0', id: 1, method, params }, headers)
    // Yetki
    const list = { jsonrpc: '2.0', id: 1, method: 'tools/list' }
    for (const Authorization of ['', 'Bearer x', 'Bearer kol_' + '0'.repeat(64), 'Bearer ' + tokens[0]]) {
      const res = await post(list, { Authorization }); assert.equal(res.status, 401, Authorization); assert.equal(res.headers.get('www-authenticate'), 'Bearer')
    }
    assert.equal((await post(list, { Authorization: '', Cookie: `__Host-koleksiyonum_session=${tokens[0]}` })).status, 401, 'the site session does not open the connector')
    assert.equal((await post(list, { Origin: 'https://evil.test' })).status, 403); assert.equal((await post(list, { Origin: 'https://claude.ai' })).status, 200)
    assert.equal((await fetch(base, { headers: { Authorization: 'Bearer ' + made.key } })).status, 405)
    // Eski el sıkışma
    const hello = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'x', version: '1' } })
    assert.equal(hello.result.protocolVersion, '2025-06-18'); assert.deepEqual(hello.result.capabilities, { tools: {} })
    assert.equal((await rpc('initialize', { protocolVersion: '1999-01-01' })).result.protocolVersion, '2025-11-25')
    const accepted = await post({ jsonrpc: '2.0', method: 'notifications/initialized' }); assert.deepEqual([accepted.status, accepted.raw], [202, ''])
    assert.deepEqual((await rpc('ping')).result, {}); assert.equal((await rpc('resources/list')).error.code, -32601)
    assert.equal((await rpc('tools/list', {}, { 'MCP-Protocol-Version': '1900-01-01' })).error.code, -32022)
    assert.equal((await post('{')).error.code, -32700); assert.equal((await post([list])).status, 400)
    const { tools } = (await post(list)).result
    assert.equal(tools.length, 5); assert.ok(tools.every(tool => tool.annotations.readOnlyHint === true && tool.inputSchema.additionalProperties === false))
    // Yeni, el sıkışmasız sürüm
    const meta = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientInfo': { name: 'x', version: '1' }, 'io.modelcontextprotocol/clientCapabilities': {} }
    const modern = (method, params = {}, headers = {}) => rpc(method, { ...params, _meta: meta }, { 'MCP-Protocol-Version': '2026-07-28', 'Mcp-Method': method, ...headers })
    const found = await modern('server/discover'); assert.equal(found.result.resultType, 'complete'); assert.deepEqual(found.result.supportedVersions, ['2026-07-28'])
    const listed = (await modern('tools/list')).result; assert.deepEqual(listed.tools, tools); assert.equal(listed.cacheScope, 'private')
    assert.equal((await modern('tools/call', { name: 'genel_bakis' }, { 'Mcp-Name': 'genel_bakis' })).result.isError, false)
    const mismatch = await modern('tools/call', { name: 'genel_bakis' }, { 'Mcp-Name': 'kisiler' }); assert.deepEqual([mismatch.status, mismatch.error.code], [400, -32020])
    assert.equal((await modern('tools/list', {}, { 'MCP-Protocol-Version': '2025-11-25' })).error.code, -32020)
    const missing = await modern('ping'); assert.deepEqual([missing.status, missing.error.code], [404, -32601])

    // Araçlar
    let seen = ''
    const call = async (name, args) => { const res = await rpc('tools/call', { name, arguments: args }); const value = res.result.content[0].text; seen += value; return res.result.isError ? { isError: true, value } : JSON.parse(value) }
    const overview = await call('genel_bakis'); assert.equal(overview.icerigi_olan_kisi, 5)
    assert.deepEqual(overview.turler.find(entry => entry.tur === 'film'), { tur: 'film', toplam: 7, bekleyen: 0, devam_eden: 0, biten: 7, puanlanan: 7, ortalama_puan: 7 })
    const works = await call('icerikler', { tur: 'film' })
    assert.deepEqual(works.icerikler.map(entry => [entry.ad, entry.kisi, entry.ortalama_puan]), [['Aftersun', 4, 7.5], ['Past Lives', 2, 7]], 'a title held only by one private stranger is not listed')
    assert.equal((await call('icerikler', { tur: 'dizi' })).icerikler[0].kisi, 2)
    assert.equal((await call('icerikler', { ara: 'IŞIK' })).toplam, 1); assert.equal((await call('icerikler', { bitirme_baslangic: '2026-12-01', bitirme_bitis: '2026-12-31', tur: 'film' })).toplam, 1)
    assert.deepEqual((await call('icerikler', { siralama: 'puan', adet: 1, atla: 1, tur: 'film' })).icerikler.map(entry => entry.ad), ['Past Lives'])
    for (const args of [{ tur: 'oyun' }, { adet: 5000 }, { adet: '5' }, { sql: 'x' }, { bitirme_bitis: '2026-02-31' }, { ara: ' ' }]) assert.equal((await call('icerikler', args)).isError, true, JSON.stringify(args))
    const people = await call('kisiler'); assert.equal(people.kisiler.length, 3); assert.equal(people.gizli_hesap, 2)
    const number = user => made.people.find(person => person.username === `kullanici${user}`).number
    assert.equal(people.kisiler.find(person => person.baglanti_sahibi).numara, number(0))
    const person = await call('kisi_icerikleri', { numara: number(1) }); assert.equal(person.toplam, 3); assert.equal(person.icerikler[0].bitirme, '2026-12-05')
    assert.equal((await call('kisi_icerikleri', { numara: 999 })).isError, true); assert.equal((await call('kisi_icerikleri', {})).isError, true)
    const taste = await call('zevk_uyumu'); assert.equal(taste.ikililer.length, 1)
    assert.deepEqual([taste.ikililer[0].ortak_biten, taste.ikililer[0].ortalama_puan_farki], [2, 0.5])
    assert.deepEqual(taste.ikililer[0].kisiler, [number(0), number(1)].sort((a, b) => a - b).map(n => 'Kişi ' + n))
    assert.equal((await rpc('tools/call', { name: 'sil' })).error.code, -32602)
    for (const secret of ['kullanici', 'gizliposta', 'Görünen', 'GİZLİNOT', 'Tek Gizlide', ...ids]) assert.ok(!seen.includes(secret), secret)

    await db.exec('RESET ROLE'); assert.equal(JSON.stringify((await db.query('SELECT * FROM collection.items ORDER BY id')).rows), before, 'nothing was changed')
    const stored = JSON.stringify((await db.query('SELECT * FROM collection.claude_connections')).rows); assert.ok(!stored.includes(made.key) && stored.includes(sha(made.key)))
    // Yöneticilik kalkınca, anahtar yenilenince ve bağlantı kesilince eski anahtar çalışmaz.
    await db.query('DELETE FROM collection.admins'); assert.equal((await post(list)).status, 401)
    await db.query('INSERT INTO collection.admins(user_id) VALUES($1)', [ids[0]]); assert.equal((await post(list)).status, 200)
    await db.query('UPDATE accounts.users SET disabled_at=now() WHERE id=$1', [ids[0]]); assert.equal((await post(list)).status, 401)
    await db.query('UPDATE accounts.users SET disabled_at=NULL WHERE id=$1', [ids[0]])
    await db.exec('SET ROLE collection_app')
    for (const table of ['claude_connections', 'claude_people']) await assert.rejects(db.query('SELECT * FROM collection.' + table), /permission denied/)
    await assert.rejects(db.query('SELECT * FROM collection.claude_items($1)', [ids[0]]), /permission denied/)
    const second = await manage('create', 0); assert.equal((await post(list)).status, 401)
    assert.deepEqual(second.people, made.people, 'numbers stay the same')
    assert.equal((await post(list, { Authorization: 'Bearer ' + second.key })).status, 200)
    assert.equal((await manage('revoke', 0)).connected, false); assert.equal((await post(list, { Authorization: 'Bearer ' + second.key })).status, 401)
  } finally { if (app) await new Promise(resolve => app.close(resolve)); await db.close() }
})
