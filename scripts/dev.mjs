// Yerel geliştirme: `npm run dev` → http://localhost:5173 (karşılama sayfası; uygulama /collection-app)
// - Veritabanı: PGlite (Node içinde çalışan PostgreSQL), %LOCALAPPDATA%\koleksiyonum\dev-db klasöründe kalıcı.
//   Docker gerekmez. Açılamazsa (bozulduysa) kendiliğinden örnek verilerle yeniden kurulur.
// - Backend: backend/src/app.js, canlıdakiyle aynı kod ve aynı migration'lar.
// - Arayüz: Vite; CSS/JSX değişiklikleri sayfa yenilenmeden görünür.
// - İlk açılışta örnek kullanıcılar ve içerikler yüklenir. Sıfırdan başlamak için: npm run dev:reset
import { createServer } from 'node:http'
import { readFile, readdir, rm, mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { createServer as createVite, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { seed, DEMO } from './dev-seed.mjs'

const PORT = 5173
const origin = `http://localhost:${PORT}`
const rootDir = fileURLToPath(new URL('..', import.meta.url))
// Veritabanı OneDrive dışında durur: OneDrive'ın çok sayıda küçük dosyayı yazılırken eşitlemesi onu bozabilir.
const dataDir = process.env.LOCALAPPDATA
  ? path.join(process.env.LOCALAPPDATA, 'koleksiyonum', 'dev-db')
  : fileURLToPath(new URL('../.local-dev/db', import.meta.url))

// TMDB / YouTube aramaları için .env.local'deki anahtarlar (yoksa arama çalışmaz, gerisi çalışır).
const env = loadEnv('development', rootDir, '')
for (const key of ['TMDB_READ_ACCESS_TOKEN', 'YOUTUBE_API_KEY']) if (env[key] && !process.env[key]) process.env[key] = env[key]
const { createApp } = await import('../backend/src/app.js')
const { startLetterSchedule } = await import('../backend/src/letters.js')

async function openDatabase() {
  await mkdir(dataDir, { recursive: true })
  const database = new PGlite(dataDir)
  await database.query('SELECT 1')
  return database
}
if (process.argv.includes('--reset')) await rm(dataDir, { recursive: true, force: true })
let db
try {
  db = await openDatabase()
} catch {
  // Bir önceki oturum düzgün kapanmadıysa (terminal penceresi kapatıldı, bilgisayar kapandı) veritabanı
  // dosyaları bozulabilir. Yerel veriler yalnızca örnek veri olduğu için sıfırdan kurulur.
  console.log('Yerel veritabanı açılamadı (bir önceki oturum düzgün kapanmamış). Örnek verilerle yeniden kuruluyor.')
  await rm(dataDir, { recursive: true, force: true })
  db = await openDatabase()
}

// Sunucudaki backend/db/init.sh ve backend/src/migrate.js ile aynı adımlar.
await db.exec(`DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='collection_app') THEN CREATE ROLE collection_app; END IF;
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO collection_app;
CREATE SCHEMA IF NOT EXISTS backend_meta;
REVOKE ALL ON SCHEMA backend_meta FROM PUBLIC;
CREATE TABLE IF NOT EXISTS backend_meta.migrations(name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now());`)
const migrationsDir = new URL('../backend/migrations/', import.meta.url)
const files = (await readdir(migrationsDir)).filter(name => /^\d+_[a-z0-9_]+\.sql$/.test(name)).sort()
let applied = 0
for (const name of files) {
  const sql = await readFile(new URL(name, migrationsDir), 'utf8')
  const checksum = createHash('sha256').update(sql).digest('hex')
  const existing = await db.query('SELECT checksum FROM backend_meta.migrations WHERE name=$1', [name])
  if (existing.rows.length) {
    if (existing.rows[0].checksum !== checksum) throw new Error(`${name} değişmiş. Yeni bir migration oluştur ya da npm run dev:reset çalıştır.`)
    continue
  }
  await db.exec('BEGIN')
  try {
    await db.exec(sql)
    await db.query('INSERT INTO backend_meta.migrations(name,checksum) VALUES($1,$2)', [name, checksum])
    await db.exec('COMMIT')
    applied++
  } catch (error) { await db.exec('ROLLBACK'); throw new Error(`${name} uygulanamadı: ${error.message}`) }
}
const fresh = (await db.query('SELECT count(*)::int AS n FROM accounts.users')).rows[0].n === 0

// Backend canlıdaki gibi yalnız collection_app yetkileriyle çalışır.
await db.exec('SET ROLE collection_app')
const pool = { query: async (...args) => { const result = await db.query(...args); return { ...result, rowCount: result.rows.length || result.affectedRows || 0 } } }
const backend = createApp(pool, { origin, allowLocalRegistration: true, requireEmailVerification: false, localRehearsal: true })
const handleBackend = backend.listeners('request')[0]
// Aylık mektup: canlıdaki gibi dakikada bir zamanı gelen mektuplara bakar.
startLetterSchedule(pool)

const server = createServer()
const vite = await createVite({
  configFile: false,
  root: rootDir,
  base: '/collection-app/',
  plugins: [react()],
  appType: 'custom',
  server: { middlewareMode: true, hmr: { server } },
})
const VITE_PREFIXES = ['/collection-app/', '/@vite/', '/@react-refresh', '/@id/', '/@fs/', '/src/', '/node_modules/', '/public/']
server.on('request', async (req, res) => {
  const path = new URL(req.url, origin).pathname
  try {
    // Canlıdaki gibi: kök adres karşılama sayfasını açar; giriş yapmış kişiyi o sayfa uygulamaya geçirir.
    if (path === '/') { res.writeHead(302, { Location: '/auth' }); res.end(); return }
    if (path === '/collection-app' || path === '/collection-app/') {
      const html = await vite.transformIndexHtml(req.url, await readFile(new URL('../collection-app.html', import.meta.url), 'utf8'))
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      res.end(html)
      return
    }
    // Karşılama ve giriş sayfası (backend/pages/auth.html) Onest Variable yazı tipini derlenmiş
    // /collection-app/assets/onest-*.woff2 yolundan ister; yerelde doğrudan paketten sunulur.
    const fontMatch = ['GET', 'HEAD'].includes(req.method) && /^\/collection-app\/assets\/(onest-[a-z-]+\.woff2)$/.exec(path)
    if (fontMatch) {
      try {
        const font = await readFile(new URL('../node_modules/@fontsource-variable/onest/files/' + fontMatch[1], import.meta.url))
        res.writeHead(200, { 'Content-Type': 'font/woff2', 'Cache-Control': 'public, max-age=3600', 'X-Content-Type-Options': 'nosniff' })
        res.end(req.method === 'HEAD' ? undefined : font)
      } catch {
        res.writeHead(404); res.end()
      }
      return
    }
    if (VITE_PREFIXES.some(prefix => path.startsWith(prefix))) {
      vite.middlewares(req, res, () => { res.writeHead(404); res.end() })
      return
    }
    handleBackend(req, res)
  } catch (error) {
    vite.ssrFixStacktrace?.(error)
    console.error(error)
    res.writeHead(500); res.end(String(error.message))
  }
})

await new Promise((resolve, reject) => { server.once('error', reject); server.listen(PORT, '127.0.0.1', resolve) })
if (fresh) {
  process.stdout.write('Örnek veriler yükleniyor... ')
  // Örnek hesapların e-postası doğrulanmış sayılır (yerelde gerçek e-posta yok).
  await seed(origin, async () => {
    await db.exec('RESET ROLE')
    await db.exec('UPDATE accounts.users SET email_verified_at=now() WHERE email_verified_at IS NULL')
    await db.exec('SET ROLE collection_app')
  })
  console.log('tamam')
}
console.log(`
  Koleksiyonum yerelde çalışıyor (${applied ? applied + ' migration uygulandı' : 'veritabanı güncel'})

  Aç:     ${origin}
  Giriş:  ${DEMO.email}  /  ${DEMO.password}
  Diğer örnek hesaplar: ece@koleksiyonum.test, mert@koleksiyonum.test (aynı şifre)

  Durdurmak için: Ctrl+C    Örnek verileri sıfırlamak için: npm run dev:reset
`)

let closing = false
// SIGHUP: Windows'ta terminal penceresi kapatılınca gelir; veritabanını düzgün kapatmak için birkaç saniye verir.
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(signal, async () => {
  if (closing) return
  closing = true
  await vite.close()
  server.close()
  await db.close()
  process.exit(0)
})
