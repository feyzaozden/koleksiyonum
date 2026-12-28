import { createHash } from 'node:crypto'
import { noteError } from './errorLog.js'
import { parseWord } from './word-filter.js'

const reasons = ['insult', 'spoiler', 'spam', 'other']
// report herkese açıktır; reports, resolve, words ve words-save yalnızca yöneticinindir (yetki veritabanında denetlenir).
const operations = { report: ['comment_id', 'reason'], reports: [], resolve: ['comment_id', 'remove'], words: [], 'words-save': ['words'] }
export function createModeration(pool, { origin }) {
  const cookieName = new URL(origin).protocol === 'https:' ? '__Host-koleksiyonum_session' : 'koleksiyonum_dev_session'
  const fail = (status, message) => Object.assign(new Error(message), { status })
  return async (req, res, path) => {
    try {
      const op = path.slice('/api/collection/moderation/'.length), fields = Object.hasOwn(operations, op) ? operations[op] : null
      if (!fields) throw fail(404, 'İşlem bulunamadı.')
      const read = op === 'reports' || op === 'words'
      if (req.method !== (read ? 'GET' : 'POST')) { res.setHeader('Allow', read ? 'GET' : 'POST'); throw fail(405, 'Bu yöntem desteklenmiyor.') }
      if (!read && (req.headers.origin !== origin || req.headers['sec-fetch-site'] === 'cross-site')) throw fail(403, 'İstek kaynağına izin verilmiyor.')
      const cookies = (req.headers.cookie || '').split(';').map(s => s.trim()).filter(s => s.startsWith(cookieName + '='))
      const token = cookies.length === 1 ? cookies[0].slice(cookieName.length + 1) : ''
      if (!/^[a-f0-9]{64}$/.test(token)) throw fail(401, 'Lütfen giriş yap.')
      const hash = createHash('sha256').update(token).digest('hex')
      let data = {}
      if (!read) {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') throw fail(415, 'JSON gerekli.')
        const chunks = []; let size = 0
        for await (const chunk of req) { size += chunk.length; if (size > 65536) throw fail(413, 'İstek çok büyük.'); chunks.push(chunk) }
        try { data = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw fail(400, 'Geçersiz JSON.') }
      }
      if (!data || Array.isArray(data) || typeof data !== 'object' || Object.keys(data).some(key => !fields.includes(key))) throw fail(400, 'Geçersiz alan.')
      if (fields.includes('comment_id') && (typeof data.comment_id !== 'string' || !/^[1-9]\d{0,17}$/.test(data.comment_id))) throw fail(400, 'Geçersiz kayıt.')
      const query = async (sql, params) => (await pool.query(sql, params)).rows[0].result
      let result
      if (op === 'report') {
        if (!reasons.includes(data.reason)) throw fail(400, 'Bir neden seç.')
        const actor = await query('SELECT collection.require_actor($1) AS result', [hash])
        const allowed = await query('SELECT accounts.consume_auth_limit($1,$2) AS result', ['report:' + actor, 20])
        if (!allowed) { res.setHeader('Retry-After', '900'); throw fail(429, 'Çok sık işlem yaptın. Biraz sonra tekrar dene.') }
        result = await query('SELECT collection.report_comment($1,$2,$3) AS result', [hash, data.comment_id, data.reason])
      } else if (op === 'reports') result = await query('SELECT collection.comment_reports($1) AS result', [hash])
      else if (op === 'resolve') {
        if (typeof data.remove !== 'boolean') throw fail(400, 'Geçersiz işlem.')
        result = await query('SELECT collection.resolve_reports($1,$2,$3) AS result', [hash, data.comment_id, data.remove])
      } else if (op === 'words') result = await query('SELECT collection.manage_blocked_words($1,NULL) AS result', [hash])
      else {
        if (!Array.isArray(data.words) || data.words.length > 500 || data.words.some(word => typeof word !== 'string')) throw fail(400, 'En fazla 500 sözcük yazılabilir.')
        const written = data.words.filter(word => word.trim()), wrong = written.find(word => !parseWord(word))
        if (wrong !== undefined) throw fail(400, 'Bu satır tek bir sözcük olmalı: ' + wrong.slice(0, 40))
        result = await query('SELECT collection.manage_blocked_words($1,$2) AS result', [hash, [...new Set(written.map(parseWord))]])
      }
      res.end(JSON.stringify(result))
    } catch (error) {
      noteError(error)
      res.statusCode = error.status || ({ P0400: 400, P0401: 401, P0403: 403, P0404: 404 })[error.code] || 503
      res.end(JSON.stringify({ error: res.statusCode === 503 ? 'İşlem tamamlanamadı. Tekrar dene.' : error.message }))
    }
  }
}
