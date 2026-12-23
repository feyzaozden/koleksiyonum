// Kitap araması Open Library üzerinden sunucuda yapılır; tarayıcı yalnızca kapak görsellerini covers.openlibrary.org'dan yükler.
export function createBookCatalog({ fetchImpl = fetch, now = () => new Date() } = {}) {
  const cache = new Map()
  const fail = (status, message) => Object.assign(new Error(message), { status })
  const text = value => typeof value === 'string' ? value.replace(/[\p{Cc}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) : ''
  return async q => {
    if (typeof q !== 'string' || q.trim().length < 2 || q.trim().length > 100) throw fail(400, 'Geçerli bir arama yap.')
    const query = q.trim()
    const key = query.toLocaleLowerCase('tr')
    const hit = cache.get(key)
    if (hit?.until > now().getTime()) return hit.value
    const url = new URL('https://openlibrary.org/search.json')
    url.searchParams.set('q', query)
    url.searchParams.set('fields', 'key,title,author_name,first_publish_year,cover_i')
    url.searchParams.set('limit', '20')
    url.searchParams.set('lang', 'tr')
    let response, data
    try {
      response = await fetchImpl(url, { headers: { Accept: 'application/json', 'User-Agent': 'koleksiyonum/1.0' }, signal: AbortSignal.timeout(8000) })
      if (response.ok) data = await response.json()
    } catch { throw fail(503, 'Kitap kataloğuna bağlanılamadı. Biraz sonra tekrar dene.') }
    if (!response.ok) throw fail(response.status === 429 ? 429 : 502, 'Kitap bilgisi alınamadı. Biraz sonra tekrar dene.')
    const thisYear = now().getFullYear()
    const results = (Array.isArray(data?.docs) ? data.docs : []).map(doc => {
      const id = /^\/works\/(OL[1-9]\d{0,11}W)$/.exec(doc?.key || '')?.[1]
      const title = text(doc?.title)
      if (!id || !title) return null
      const year = Number.isInteger(doc.first_publish_year) && doc.first_publish_year >= 1 && doc.first_publish_year <= thisYear ? String(doc.first_publish_year) : ''
      const cover = Number.isInteger(doc.cover_i) && doc.cover_i > 0 && doc.cover_i < 1e12 ? doc.cover_i : null
      const creator = (Array.isArray(doc.author_name) ? doc.author_name : []).map(text).filter(Boolean).slice(0, 3).join(', ').slice(0, 300)
      return { id, title, creator: creator || null, year, cover }
    }).filter(Boolean)
    const value = { results }
    if (cache.size >= 150) cache.delete(cache.keys().next().value)
    cache.set(key, { value, until: now().getTime() + 300000 })
    return value
  }
}
