import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'

export function createSocial(pool, { origin }) {
  const cookieName = new URL(origin).protocol === 'https:' ? '__Host-koleksiyonum_session' : 'koleksiyonum_dev_session'
  const fail = (status, message) => Object.assign(new Error(message), { status })
  return async (req, res, path) => {
    try {
      const operation = path.slice('/api/collection/social/'.length)
      const reads = ['search','connections','profile','items','photo','friends','match']
      if (![...reads,'privacy','request','accept','remove'].includes(operation)) throw fail(404,'İşlem bulunamadı.')
      const method = reads.includes(operation) ? 'GET' : 'POST'
      if (req.method !== method) { res.setHeader('Allow',method); throw fail(405,'Bu yöntem desteklenmiyor.') }
      if (method === 'POST' && (req.headers.origin !== origin || req.headers['sec-fetch-site'] === 'cross-site')) throw fail(403,'İstek kaynağına izin verilmiyor.')
      const cookies = (req.headers.cookie || '').split(';').map(s => s.trim()).filter(s => s.startsWith(cookieName + '='))
      const token = cookies.length === 1 ? cookies[0].slice(cookieName.length + 1) : ''
      if (!/^[a-f0-9]{64}$/.test(token)) throw fail(401,'Lütfen giriş yap.')
      const hash = createHash('sha256').update(token).digest('hex')
      const actor = (await pool.query('SELECT collection.require_actor($1) AS id',[hash])).rows[0].id
      let data = Object.fromEntries(new URL(req.url,origin).searchParams)
      if (method === 'POST') {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw fail(415,'JSON gerekli.')
        const chunks = []; let size = 0
        for await (const chunk of req) { size += chunk.length; if (size > 2048) throw fail(413,'İstek çok büyük.'); chunks.push(chunk) }
        try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw fail(400,'Geçersiz JSON.') }
      }
      const keys = { search:['q','offset'],connections:['offset'],profile:['user_id'],items:['user_id','offset','limit'],friends:['user_id','offset'],match:['user_id'],photo:['user_id'],privacy:['revision','is_public'],request:['user_id'],accept:['user_id'],remove:['user_id'] }[operation]
      if (!data || Array.isArray(data) || typeof data !== 'object' || Object.keys(data).some(k => !keys.includes(k))) throw fail(400,'Geçersiz alan.')
      if (keys.includes('user_id') && (typeof data.user_id !== 'string' || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.user_id))) throw fail(400,'Geçersiz kullanıcı.')
      for (const key of ['offset','limit']) if (data[key] !== undefined && !/^\d{1,6}$/.test(String(data[key]))) throw fail(400,'Geçersiz sayfa.')
      if (operation === 'search' && typeof data.q !== 'string') throw fail(400,'Kullanıcı adı yaz.')
      if (operation === 'request') {
        const limit = await pool.query('SELECT accounts.consume_auth_limit($1,$2) AS allowed',['friend-request:'+actor,50])
        if (!limit.rows[0].allowed) { res.setHeader('Retry-After','900'); throw fail(429,'Çok fazla arkadaşlık isteği gönderdin. Biraz sonra tekrar dene.') }
      }
      if (operation === 'photo') {
        const { rows } = await pool.query('SELECT collection.social_photo($1,$2) AS image',[hash,data.user_id])
        if (!rows[0].image) throw fail(404,'Fotoğraf bulunamadı.')
        res.setHeader('Content-Type','image/webp'); res.end(Buffer.from(rows[0].image)); return
      }
      if (operation === 'match') {
        const { rows } = await pool.query('SELECT collection.friend_match($1,$2) AS result',[hash,data.user_id])
        res.end(JSON.stringify(rows[0].result)); return
      }
      const { rows } = await pool.query('SELECT collection.social($1,$2,$3) AS result',[hash,operation,JSON.stringify(data)])
      res.end(JSON.stringify(rows[0].result))
    } catch (error) { noteError(error)
      res.statusCode = error.status || ({ P0400:400,P0401:401,P0403:403,P0404:404,P0409:409,P0429:429 })[error.code] || (error.code?.startsWith('22') ? 400 : 503)
      res.end(JSON.stringify({ error: res.statusCode === 503 ? 'İşlem tamamlanamadı. Tekrar dene.' : res.statusCode === 400 && !error.status && !error.code?.startsWith('P') ? 'Geçersiz bilgi.' : error.message }))
    }
  }
}
