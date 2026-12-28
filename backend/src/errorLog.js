import { AsyncLocalStorage } from 'node:async_hooks'

// Sunucu hataları (5xx) kaydedilir: sorgu parametresi, çerez, e-posta veya istek içeriği hiçbir zaman yazılmaz.
const store = new AsyncLocalStorage()
export const noteError = error => { const context = store.getStore(); if (context) context.error = error }
const clean = value => String(value ?? '').replace(/[\p{Cc}]/gu, ' ').trim().slice(0, 300)
const route = path => path.replace(/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, ':id').replace(/\/\d+(?=\/|$)/g, '/:id').replace(/[^\w:/.-]/g, '').slice(0, 120)

export async function recordError(pool, { source, status = 0, error, log = console }) {
  const code = clean(error?.code).slice(0, 40), message = clean(error?.message) || 'Ayrıntı yok'
  log.error(`Server error: ${JSON.stringify({ source, status, code, message })}`)
  try { await pool.query('SELECT collection.log_server_error($1,$2,$3,$4)', [source, status, code, message]) } catch { /* Veritabanı kapalıysa kayıt yalnızca sunucu günlüğünde kalır. */ }
}

// Her isteği sarar: beklenmeyen hata sunucuyu düşürmez, 5xx yanıtlar kaydedilir.
export function withErrorLog(pool, handler) {
  return (req, res) => store.run({ error: null }, async () => {
    const context = store.getStore()
    let path
    try { path = new URL(req.url, 'http://localhost').pathname } catch {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end('{"error":"bad_request"}'); return
    }
    res.once('finish', () => {
      if (res.statusCode >= 500 && !path.startsWith('/health')) recordError(pool, { source: `${req.method} ${route(path)}`, status: res.statusCode, error: context.error })
    })
    try { await handler(req, res, path) } catch (error) {
      context.error = error
      if (res.headersSent) { res.destroy(); recordError(pool, { source: `${req.method} ${route(path)}`, status: 500, error }); return }
      res.statusCode = 500; res.end('{"error":"İşlem tamamlanamadı. Biraz sonra tekrar dene."}')
    }
  })
}
