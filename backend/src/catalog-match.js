import { recordError } from './errorLog.js'

// Elle eklenen film ve dizilerin TMDB numarasını bulur; böylece aynı film iki dilde yazılmış olsa da ortak sayılır.
// TMDB'ye yalnızca başlık gider. Kişinin kaydı değişmez; emin olunamayan başlık boş bırakılır.
const plain = text => (text || '').toLocaleLowerCase('tr').replaceAll('ı', 'i').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, '')

export function pickMatch({ category, title, year }, results) {
  const tv = category === 'dizi', wanted = plain(title)
  const yearOf = result => Number((tv ? result.first_air_date : result.release_date)?.slice(0, 4)) || null
  const same = (results || []).filter(result => !result.adult && wanted && (tv ? [result.name, result.original_name] : [result.title, result.original_title]).some(name => plain(name) === wanted))
  const near = year ? same.filter(result => yearOf(result) && Math.abs(yearOf(result) - Number(year)) <= 1) : []
  // Dizilerde yıl çoğu zaman son sezonun yılıdır; aynı adda tek dizi varsa yıl aranmaz.
  const list = near.length ? near : !year || tv ? same : []
  if (list.length === 1) return list[0].id
  const exact = list.filter(result => yearOf(result) === Number(year))
  return exact.length === 1 ? exact[0].id : null
}

export function startCatalogMatch(pool, { every = 600000, pause = 150, token = process.env.TMDB_READ_ACCESS_TOKEN, fetchImpl = fetch, log = console } = {}) {
  if (!token) return () => {}
  let running = false, stopped = false
  const search = async item => {
    const url = new URL('https://api.themoviedb.org/3/search/' + (item.category === 'dizi' ? 'tv' : 'movie'))
    for (const [key, value] of Object.entries({ language: 'tr-TR', include_adult: 'false', page: '1', query: item.title.slice(0, 200) })) url.searchParams.set(key, value)
    const response = await fetchImpl(url, { headers: { Authorization: 'Bearer ' + token, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error('TMDB ' + response.status)
    return (await response.json()).results
  }
  const tick = async () => {
    if (running) return
    running = true
    try {
      const queue = (await pool.query('SELECT collection.catalog_match_queue(200) AS items')).rows[0]?.items || []
      for (const item of queue) {
        if (stopped) return
        let results
        // TMDB'ye ulaşılamazsa kalanlar bir sonraki tura bırakılır.
        try { results = await search(item) } catch (error) { log.log('Catalog match paused: ' + error.message); return }
        await pool.query('SELECT collection.save_catalog_match($1,$2,$3,$4,$5)', [item.id, item.category, item.title, item.year, pickMatch(item, results)])
        await new Promise(resolve => setTimeout(resolve, pause))
      }
    } catch (error) { await recordError(pool, { source: 'Film ve dizi eşleştirme', error, log }) }
    finally { running = false }
  }
  const first = tick()
  const timer = setInterval(tick, every)
  timer.unref?.()
  return Object.assign(() => { stopped = true; clearInterval(timer) }, { first })
}
