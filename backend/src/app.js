import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { withErrorLog } from './errorLog.js'
import { createAuth } from './auth.js'
import { readFile } from 'node:fs/promises'
import { createItems } from './items.js'
import { createProfilePhoto } from './profile-photo.js'
import { createSocial } from './social.js'
import { createDiscussions } from './discussions.js'
import { createModeration } from './moderation.js'
import { createClaude } from './claude.js'
import { createNotifications } from './notifications.js'
import { createMusic } from './music.js'
import { createPlaylists } from './playlists.js'
import { createFavorites } from './favorites.js'
import { createContent } from './content.js'
import { createActivity } from './activity.js'
import { createAccountControls } from './accountControls.js'
import { createLetters } from './letters.js'
import { createYearSummary, createYearSummaryMusic } from './year-summary.js'

import { createPublicPages, PUBLIC_PATHS, siteFooter } from './public-pages.js'

// Ekran görüntülerinin adı sabittir ve bir hafta saklanır; adrese içeriğin özeti eklenir ki resim değişince yenisi hemen görünsün.
const stampShots = async html => {
  const stamps = new Map()
  for (const [url, name] of html.matchAll(/\/collection-app\/assets\/([a-z-]+\.webp)/g)) {
    if (stamps.has(url)) continue
    const data = await readFile(new URL('../pages/collection-ui/assets/' + name, import.meta.url)).catch(() => null)
    stamps.set(url, data ? url + '?v=' + createHash('sha256').update(data).digest('hex').slice(0, 10) : url)
  }
  return html.replace(/\/collection-app\/assets\/[a-z-]+\.webp/g, url => stamps.get(url))
}
// Paylaşım önizlemesinin tek kaynağı auth.html'dir.
let shareTagLines
async function shareTags(origin) {
  shareTagLines ??= (await readFile(new URL('../pages/auth.html', import.meta.url), 'utf8')).match(/<meta (?:name="description"|property="og:|name="twitter:)[^>]*>/g).join('\n')
  return shareTagLines.replaceAll('__ORIGIN__', origin)
}

export function createApp(pool, options = {}) {
  const auth = options.origin ? createAuth(pool, options) : null
  const items = options.origin ? createItems(pool,options) : null
  const photo = options.origin ? createProfilePhoto(pool, options) : null
  const social = options.origin ? createSocial(pool, options) : null
  const discussions = options.origin ? createDiscussions(pool, options) : null
  const moderation = options.origin ? createModeration(pool, options) : null
  const claude = options.origin ? createClaude(pool, options) : null
  const notifications = options.origin ? createNotifications(pool, options) : null
  const music = options.origin ? createMusic(pool, options) : null
  const playlists = options.origin ? createPlaylists(pool, options) : null
  const favorites = options.origin ? createFavorites(pool, options) : null
  const content = options.origin ? createContent(pool, options) : null
  const activity = options.origin ? createActivity(pool, options) : null
  const accountControls = options.origin ? createAccountControls(pool, options) : null
  const letters = options.origin ? createLetters(pool, options) : null
  const yearSummary = options.origin ? createYearSummary(pool, options) : null
  const publicPages = options.origin ? createPublicPages(pool, options) : null
  const yearSummaryMusic = options.origin ? createYearSummaryMusic(pool, options) : null
  // HSTS: tarayıcı bu adrese 30 gün boyunca yalnızca güvenli (https) bağlanır. Sorunsuz geçerse süre uzatılabilir.
  const secure = options.origin?.startsWith('https:')
  return createServer(withErrorLog(pool, async (req, res, path) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    if (secure) res.setHeader('Strict-Transport-Security', 'max-age=2592000')
    if (path.startsWith('/api/collection/activity/') && activity) return activity(req,res,path)
    if (path.startsWith('/api/collection/accounts/') && accountControls) return accountControls(req,res,path)
    if (path.startsWith('/api/collection/content/') && content) return content(req,res,path)
    if (path.startsWith('/api/collection/letters/') && letters) return letters(req,res,path)
    if (path === '/api/collection/year-summary/music' && yearSummaryMusic) return yearSummaryMusic(req,res)
    if (path.startsWith('/api/collection/year-summary/') && yearSummary) return yearSummary(req,res,path)
    if (path.startsWith('/api/collection/favorites/') && favorites) return favorites(req,res,path)
    if (path.startsWith('/api/collection/playlists/') && playlists) return playlists(req,res,path)
    if (path.startsWith('/api/collection/music/') && music) return music(req,res,path)
    if (path.startsWith('/api/collection/notifications/') && notifications) return notifications(req,res,path)
    if (path.startsWith('/api/collection/discussions/') && discussions) return discussions(req,res,path)
    if (path.startsWith('/api/collection/moderation/') && moderation) return moderation(req,res,path)
    if ((path === '/api/collection/claude' || path.startsWith('/api/collection/claude/')) && claude) return claude(req,res,path)
    if (path.startsWith('/api/collection/social/') && social) return social(req,res,path)
    if (path === '/api/collection/password' && auth) return auth(req,res,'/auth/change-password')
    if (path === '/api/collection/delete-account' && auth) return auth(req,res,'/auth/delete-account')
    // Kayıt formundaki kullanıcı adı kontrolü. /api/collection/* sunucuda (Caddy) zaten açık olduğu için buradan geçer.
    if (path === '/api/collection/username' && auth) return auth(req,res,'/auth/username')
    if (path === '/api/collection/profile/photo' && photo) return photo(req, res)
    if (path === '/collection-app' || path.startsWith('/collection-app/')) {
      if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405); res.end(); return }
      const asset = path.slice('/collection-app/'.length)
      const entry = path === '/collection-app' || path === '/collection-app/'
      if (!entry && !/^assets\/[a-zA-Z0-9_-]+\.(js|css|woff2|webp|png|svg)$/.test(asset)) { res.writeHead(404); res.end(); return }
      try {
        let data = await readFile(new URL('../pages/collection-ui/' + (entry ? 'collection-app.html' : asset), import.meta.url))
        // Uygulama bağlantısı paylaşılınca da giriş sayfasıyla aynı önizleme (başlık, açıklama, resim) çıksın.
        if (entry && options.origin) {
          const tags = await shareTags(options.origin)
          data = data.toString('utf8').replace('</head>', () => tags + '</head>')
        }
        res.setHeader('Content-Type', entry ? 'text/html; charset=utf-8' : asset.endsWith('.css') ? 'text/css; charset=utf-8' : asset.endsWith('.woff2') ? 'font/woff2' : asset.endsWith('.webp') ? 'image/webp' : asset.endsWith('.png') ? 'image/png' : asset.endsWith('.svg') ? 'image/svg+xml' : 'text/javascript; charset=utf-8')
        // Adında özet (hash) olan dosyalar hiç değişmez; yazı tiplerinin ve görsellerin adı sabittir, bir hafta saklanır. Sayfanın kendisi saklanmaz.
        if (!entry) res.setHeader('Cache-Control', /\.(woff2|webp|png|svg)$/.test(asset) ? 'public, max-age=604800' : 'public, max-age=31536000, immutable')
        res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' https://www.youtube.com https://s.ytimg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; connect-src 'self'; img-src 'self' data: https://image.tmdb.org https://i.ytimg.com https://coverartarchive.org https://archive.org https://*.archive.org https://covers.openlibrary.org; frame-src https://www.youtube-nocookie.com; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
        res.end(req.method === 'HEAD' ? undefined : data)
      } catch { res.writeHead(404); res.end() }
      return
    }
    if(path==='/api/collection'||path.startsWith('/api/collection/')) {
      if(items)return items(req,res,path)
      res.writeHead(503);res.end('{"error":"not_configured"}');return
    }
    const authPageAssets = {
      '/auth-test':'../pages/auth-test.html',
      '/auth-test.js':'../pages/auth-test.js',
      '/auth':'../pages/auth.html',
      '/auth.js':'../pages/auth.js',
    }
    if ((options.realMail || options.localRehearsal === true) && publicPages && PUBLIC_PATHS.includes(path)) return publicPages(req, res, path)
    if ((options.realMail || options.localRehearsal === true) && ['GET', 'HEAD'].includes(req.method) && authPageAssets[path]) {
      try {
        const html = path === '/auth-test' || path === '/auth'
        let contents = await readFile(new URL(authPageAssets[path],import.meta.url))
        // Paylaşım önizlemesi tam adres ister; test ve canlı sitenin adresi farklıdır.
        if (path === '/auth') contents = await stampShots(contents.toString('utf8').replaceAll('__ORIGIN__', options.origin || '').replace('__FOOTER__', () => siteFooter()))
        res.setHeader('Content-Type',html ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8')
        res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' https://image.tmdb.org https://covers.openlibrary.org https://coverartarchive.org https://archive.org https://*.archive.org; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
        res.end(req.method === 'HEAD' ? undefined : contents)
      } catch { res.writeHead(503); res.end('{"error":"page_unavailable"}') }
      return
    }
    if (options.allowLocalRegistration && req.method === 'GET' && ['/auth-lab','/auth-lab.js'].includes(path)) {
      try {
        const html = path === '/auth-lab'
        const contents = await readFile(new URL(html ? '../lab/index.html' : '../lab/app.js', import.meta.url))
        res.setHeader('Content-Type',html ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8')
        res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
        res.end(contents)
      } catch { res.writeHead(503); res.end('{"error":"lab_unavailable"}') }
      return
    }
    if (path.startsWith('/auth/')) {
      if (auth) return auth(req,res,path)
      res.writeHead(503); res.end('{"error":"auth_not_configured"}'); return
    }
    if (req.method !== 'GET') { res.writeHead(405, { Allow: 'GET' }); res.end('{"error":"method_not_allowed"}'); return }
    if (path === '/health') { res.end('{"status":"ok","service":"koleksiyonum-backend"}'); return }
    if (path !== '/health/db') { res.writeHead(404); res.end('{"error":"not_found"}'); return }
    try {
      await pool.query('SELECT 1')
      res.end('{"status":"ok","database":"connected"}')
    } catch {
      res.writeHead(503); res.end('{"status":"unavailable","database":"disconnected"}')
    }
  }))
}
