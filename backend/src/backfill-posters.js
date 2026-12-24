// Operatör aracı: afişi olmayan film ve dizilere TMDB'den afiş bulur.
// Önce ne değişeceğini listeler; "evet" yazılmadan hiçbir kayda dokunmaz.
// Yalnızca afiş alanı doldurulur: başlık, not, puan, durum ve tarihler aynı kalır.
//  - TMDB kaydı olanlar (source = 'tmdb'): kendi TMDB numarasıyla afiş alınır.
//  - Elle eklenenler: başlıkla aranır; yalnızca tek ve kesin eşleşme (aynı ad, yıl varsa aynı yıl) kabul edilir.
// Kullanım (sunucuda, scripts/posters.ps1 çalıştırır): node src/backfill-posters.js
// Gerekenler: PG* ortam değişkenleri (yönetici bağlantısı) ve TMDB_READ_ACCESS_TOKEN.
import pg from 'pg'
import { createInterface } from 'node:readline/promises'

const POSTER = /^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/
const token = process.env.TMDB_READ_ACCESS_TOKEN
if (!token) { console.error('TMDB anahtarı bulunamadı; işlem yapılmadı.'); process.exit(1) }

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
async function tmdb(path, params = {}) {
  const url = new URL('https://api.themoviedb.org/3/' + path)
  url.searchParams.set('language', 'tr-TR')
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch(url, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }, signal: AbortSignal.timeout(10000) })
    if (response.status === 429) { await sleep(2000 * (attempt + 1)); continue }
    if (response.status === 404) return null
    if (!response.ok) throw new Error('TMDB yanıtı: ' + response.status)
    return response.json()
  }
  throw new Error('TMDB çok fazla istek dedi; biraz sonra tekrar dene.')
}
const valid = path => POSTER.test(path || '') ? path : null
const plain = text => (text || '').toLocaleLowerCase('tr').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '')

async function findPoster(item) {
  const type = item.category === 'dizi' ? 'tv' : 'movie'
  if (item.source === 'tmdb' && item.source_id) {
    const data = await tmdb(`${type}/${item.source_id}`)
    return data ? { poster: valid(data.poster_path), how: 'TMDB kaydından' } : { poster: null, how: 'TMDB kaydı bulunamadı' }
  }
  const data = await tmdb(`search/${type}`, { query: item.title, include_adult: 'false', page: '1' })
  const date = result => type === 'tv' ? result.first_air_date : result.release_date
  const names = result => type === 'tv' ? [result.name, result.original_name] : [result.title, result.original_title]
  const matches = (data?.results || []).filter(result => !result.adult && names(result).some(name => plain(name) === plain(item.title))
    && (!item.year || (date(result) || '').slice(0, 4) === String(item.year)))
  if (matches.length !== 1) return { poster: null, how: matches.length ? 'birden çok eşleşme, emin olunamadı' : 'aynı adla bulunamadı' }
  return { poster: valid(matches[0].poster_path), how: 'başlıkla bulundu' }
}

const client = new pg.Client()
await client.connect()
try {
  const { rows } = await client.query(`SELECT id::text, category, title, year, source, source_id FROM collection.items
    WHERE category IN ('film','dizi') AND (source IS NULL OR source='tmdb')
      AND coalesce(poster_path,'') !~ '^/[a-zA-Z0-9_-]+\\.(jpg|png|webp)$' ORDER BY id`)
  console.log(`Afişi olmayan ${rows.length} film/dizi var. TMDB'de aranıyor…\n`)
  const found = [], missing = []
  for (const item of rows) {
    let result
    try { result = await findPoster(item) } catch (err) { result = { poster: null, how: err.message } }
    const label = `${item.category === 'dizi' ? 'Dizi' : 'Film'}: ${item.title}${item.year ? ' (' + item.year + ')' : ''}`
    if (result.poster) { found.push({ id: item.id, poster: result.poster }); console.log(`  bulundu   ${label} — ${result.how}`) }
    else { missing.push(label); console.log(`  yok       ${label} — ${['başlıkla bulundu', 'TMDB kaydından'].includes(result.how) ? "TMDB'de afişi yok" : result.how}`) }
    await sleep(120)
  }
  console.log(`\nAfişi bulunan: ${found.length}, bulunamayan: ${missing.length}.`)
  if (!found.length) { console.log('Değiştirilecek kayıt yok.'); process.exit(0) }
  const rl = createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question(`${found.length} kaydın afişi eklensin mi? (evet / hayır) `)).trim().toLocaleLowerCase('tr')
  rl.close()
  if (answer !== 'evet') { console.log('Vazgeçildi; hiçbir kayıt değişmedi.'); process.exit(0) }
  await client.query('BEGIN')
  let updated = 0
  for (const { id, poster } of found) {
    // Bu arada biri afiş eklediyse dokunma.
    const result = await client.query(`UPDATE collection.items SET poster_path=$1, revision=revision+1
      WHERE id=$2 AND coalesce(poster_path,'') !~ '^/[a-zA-Z0-9_-]+\\.(jpg|png|webp)$'`, [poster, id])
    updated += result.rowCount
  }
  await client.query('COMMIT')
  console.log(`Tamam: ${updated} kaydın afişi eklendi.` + (missing.length ? ` Bulunamayan ${missing.length} kayda düzenleme penceresinden elle afiş ekleyebilirsin.` : ''))
} catch (err) {
  await client.query('ROLLBACK').catch(() => {})
  console.error('İşlem yarıda kaldı, hiçbir kayıt değişmedi: ' + err.message)
  process.exitCode = 1
} finally { await client.end() }
