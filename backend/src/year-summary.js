import { createHash, randomBytes } from 'node:crypto'
import { noteError, recordError } from './errorLog.js'

const sha = value => createHash('sha256').update(value).digest('hex')
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
// Renkler aylık mektup e-postasıyla aynı (tokens.css açık tema); e-posta programları CSS değişkeni desteklemez.
const C = { bg: '#f2f3f5', surface: '#ffffff', line: '#eeeff2', accent: '#18181b', onAccent: '#ffffff', text: '#111318', muted: '#4f535c' }

/** "Özetin hazır" e-postası: { subject, html, text } */
export function buildYearSummaryEmail({ name, year, lang, openUrl, unsubscribeUrl }) {
  const en = lang === 'en'
  const subject = en ? `Your ${year} summary is ready` : `${year} özetin hazır`
  const greeting = en ? `Dear ${name},` : `Sevgili ${name},`
  const lines = en
    ? [`${year} is over, and your planner for the year is waiting on your desk: everything you watched, read and listened to, page by page.`, 'You can open it any time this year from the bell or from your profile.']
    : [`${year} bitti, yılın ajandası masanda seni bekliyor: izlediğin, okuduğun ve dinlediğin her şey sayfa sayfa.`, 'Yıl boyunca zilden ya da profilinden istediğin zaman açabilirsin.']
  const button = en ? 'Open my summary' : 'Özetimi aç'
  const why = en ? 'You are receiving this because you have a Koleksiyonum account. You can change e-mails under My profile › Monthly letter, or' : 'Bu e-postayı Koleksiyonum hesabın olduğu için aldın. E-postaları Profilim › Aylık mektup bölümünden değiştirebilir ya da'
  const stop = en ? 'unsubscribe with one click' : 'tek tıkla bu e-postalardan çıkabilirsin'
  const html = `<!doctype html>
<html lang="${en ? 'en' : 'tr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;">${escape(lines[0])}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.surface};border-radius:22px;">
<tr><td style="padding:32px 32px 8px;font-family:Onest,Segoe UI,Helvetica,Arial,sans-serif;color:${C.text};">
<div style="font-size:19px;font-weight:700;letter-spacing:-0.03em;">koleksiyonum.</div>
<h1 style="margin:28px 0 0;font-size:26px;line-height:1.25;font-weight:600;letter-spacing:-0.02em;">${escape(greeting)}</h1>
${lines.map(line => `<p style="margin:16px 0 0;font-size:16px;line-height:1.6;">${escape(line)}</p>`).join('\n')}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;"><tr><td style="border-radius:14px;background:${C.accent};">
<a href="${escape(openUrl)}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:${C.onAccent};text-decoration:none;border-radius:14px;">${escape(button)}</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:16px 32px 28px;font-family:Onest,Segoe UI,Helvetica,Arial,sans-serif;">
<p style="margin:16px 0 0;padding-top:16px;border-top:1px solid ${C.line};font-size:12px;line-height:1.6;color:${C.muted};">${escape(why)} <a href="${escape(unsubscribeUrl)}" style="color:${C.muted};text-decoration:underline;">${escape(stop)}</a>.</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`
  const text = [greeting, '', ...lines, '', `${button}: ${openUrl}`, '', `${why} ${stop}.`, unsubscribeUrl].join('\n')
  return { subject, html, text }
}

// Kuyruktaki "özetin hazır" e-postalarını gönderir; aylık mektubun abonelikten çıkma bağlantısını kullanır.
export async function sendYearSummaryEmails(pool, mail, origin, log = console) {
  const result = await pool.query('SELECT * FROM collection.claim_year_summary_emails()')
  let sent = 0
  for (const row of result.rows) {
    try {
      const token = randomBytes(32).toString('hex')
      await pool.query('SELECT collection.add_letter_unsubscribe_token($1,$2)', [row.user_id, sha(token)])
      const unsubscribeUrl = `${origin}/api/collection/letters/unsubscribe?token=${token}${row.lang === 'en' ? '&lang=en' : ''}`
      const message = buildYearSummaryEmail({ name: row.name, year: row.year, lang: row.lang, openUrl: `${origin}/collection-app/#yilin-ozeti`, unsubscribeUrl })
      await mail.sendMessage({ to: row.email, ...message, idempotencyKey: `year-summary/${row.summary_id}`,
        headers: { 'List-Unsubscribe': `<${unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } })
      await pool.query('SELECT collection.mark_year_summary_emailed($1)', [row.summary_id])
      sent++
    } catch (error) { await recordError(pool, { source: 'Yıl özeti e-postası', error, log }) }
  }
  return sent
}

// /api/collection/year-summary/{status,get,open,intro-seen,preview}
export function createYearSummary(pool, { origin }) {
  const cookieName = new URL(origin).protocol === 'https:' ? '__Host-koleksiyonum_session' : 'koleksiyonum_dev_session'
  const fail = (status, message) => Object.assign(new Error(message), { status })
  const ops = { status: 'GET', get: 'GET', preview: 'GET', open: 'POST', 'intro-seen': 'POST' }
  return async (req, res, path) => {
    try {
      const op = path.slice('/api/collection/year-summary/'.length), method = ops[op]
      if (!method) throw fail(404, 'İşlem bulunamadı.')
      if (req.method !== method) { res.setHeader('Allow', method); throw fail(405, 'Bu yöntem desteklenmiyor.') }
      if (method === 'POST' && (req.headers.origin !== origin || req.headers['sec-fetch-site'] === 'cross-site')) throw fail(403, 'İstek kaynağına izin verilmiyor.')
      const cookies = (req.headers.cookie || '').split(';').map(s => s.trim()).filter(s => s.startsWith(cookieName + '='))
      const token = cookies.length === 1 ? cookies[0].slice(cookieName.length + 1) : ''
      if (!/^[a-f0-9]{64}$/.test(token)) throw fail(401, 'Lütfen giriş yap.')
      const result = (await pool.query('SELECT collection.year_summary($1,$2,$3) AS result', [sha(token), op, '{}'])).rows[0].result
      res.end(JSON.stringify(result))
    } catch (error) { noteError(error)
      res.statusCode = error.status || ({ P0400: 400, P0401: 401, P0403: 403, P0404: 404 })[error.code] || 503
      res.end(JSON.stringify({ error: res.statusCode === 503 && !error.status ? 'Yılın özeti yüklenemedi. Tekrar dene.' : error.message }))
    }
  }
}

// /api/collection/year-summary/music: GET/HEAD giriş yapmış herkes dinler; PUT/DELETE yalnızca yönetici (MP3, en fazla 8 MB).
const MUSIC_MAX = 8 * 1024 * 1024
const isMp3 = b => b.length > 3 && ((b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0))
export function createYearSummaryMusic(pool, { origin }) {
  const cookieName = new URL(origin).protocol === 'https:' ? '__Host-koleksiyonum_session' : 'koleksiyonum_dev_session'
  const fail = (status, message) => Object.assign(new Error(message), { status })
  return async (req, res) => {
    try {
      if (!['GET', 'HEAD', 'PUT', 'DELETE'].includes(req.method)) { res.setHeader('Allow', 'GET, HEAD, PUT, DELETE'); throw fail(405, 'Bu yöntem desteklenmiyor.') }
      const write = req.method === 'PUT' || req.method === 'DELETE'
      if (write && (req.headers.origin !== origin || req.headers['sec-fetch-site'] === 'cross-site')) throw fail(403, 'İstek kaynağına izin verilmiyor.')
      const cookies = (req.headers.cookie || '').split(';').map(s => s.trim()).filter(s => s.startsWith(cookieName + '='))
      const token = cookies.length === 1 ? cookies[0].slice(cookieName.length + 1) : ''
      if (!/^[a-f0-9]{64}$/.test(token)) throw fail(401, 'Lütfen giriş yap.')
      const hash = sha(token)
      if (!write) {
        const row = (await pool.query('SELECT audio, updated_at FROM collection.year_summary_music_get($1)', [hash])).rows[0]
        if (!row) throw fail(404, 'Yılın özeti müziği yüklenmemiş.')
        const audio = Buffer.from(row.audio), etag = `"${new Date(row.updated_at).getTime()}"`
        res.setHeader('Cache-Control', 'private, no-cache'); res.setHeader('ETag', etag)
        if (req.headers['if-none-match'] === etag) { res.statusCode = 304; res.end(); return }
        res.setHeader('Content-Type', 'audio/mpeg'); res.setHeader('Content-Length', audio.length)
        res.end(req.method === 'HEAD' ? undefined : audio); return
      }
      let audio = null
      if (req.method === 'PUT') {
        // Yükleme okunmadan önce kimlik ve yetki denetlenir.
        const status = (await pool.query("SELECT collection.year_summary($1,'status','{}') AS result", [hash])).rows[0].result
        if (!status.admin) throw fail(403, 'Bu işlem için yetkin yok.')
        if (Number(req.headers['content-length']) > MUSIC_MAX) throw fail(413, 'Müzik dosyası en fazla 8 MB olabilir.')
        if (req.headers['content-type'] !== 'audio/mpeg') throw fail(415, 'MP3 dosyası seç.')
        const chunks = []; let size = 0
        for await (const chunk of req) { size += chunk.length; if (size > MUSIC_MAX) throw fail(413, 'Müzik dosyası en fazla 8 MB olabilir.'); chunks.push(chunk) }
        audio = Buffer.concat(chunks)
        if (!isMp3(audio)) throw fail(415, 'Bu dosya MP3 değil. MP3 dosyası seç.')
      }
      const result = (await pool.query('SELECT collection.year_summary_music_set($1,$2) AS result', [hash, audio])).rows[0].result
      res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(result))
    } catch (error) { noteError(error)
      res.statusCode = error.status || ({ P0401: 401, P0403: 403 })[error.code] || 503
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(req.method === 'HEAD' ? undefined : JSON.stringify({ error: res.statusCode === 503 && !error.status ? 'Müzik kaydedilemedi. Tekrar dene.' : error.message }))
    }
  }
}

// Dakikada bir: zamanı gelen özetleri hazırlar (1 Ocak 00:00, İstanbul) ve e-postalarını gönderir.
export function startYearSummarySchedule(pool, { every = 60000, mail = null, origin = '', log = console } = {}) {
  let running = false
  const tick = async () => {
    if (running) return
    running = true
    try {
      const made = (await pool.query('SELECT collection.deliver_due_year_summaries() AS made')).rows[0]?.made
      if (made) log.log(`Year summaries prepared: ${made}`)
      if (mail) { const sent = await sendYearSummaryEmails(pool, mail, origin, log); if (sent) log.log(`Year summary e-mails sent: ${sent}`) }
    } catch (error) { await recordError(pool, { source: 'Yıl özeti hazırlama', error, log }) }
    finally { running = false }
  }
  tick()
  const timer = setInterval(tick, every)
  timer.unref?.()
  return () => clearInterval(timer)
}
