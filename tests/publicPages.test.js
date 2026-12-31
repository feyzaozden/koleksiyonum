import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createApp } from '../backend/src/app.js'
import { PUBLIC_PATHS } from '../backend/src/public-pages.js'

const origin = 'https://test.example'
const policy = { revision: 2, updated_at: '2026-12-30T10:00:00Z', body: 'Giriş <b>.\n\n## 1. Bir\n\nYaz: a@b.co', title_en: 'P', body_en: 'Intro' }

test('public pages open without signing in, in both languages, and are listed in the sitemap', async () => {
  let down = false
  const app = createApp({ query: async () => { if (down) throw new Error('down'); return { rows: [{ result: { policy } }] } } }, { origin, localRehearsal: true })
  await new Promise(resolve => app.listen(0, '127.0.0.1', resolve))
  const get = async (path, options) => { const r = await fetch(`http://127.0.0.1:${app.address().port}${path}`, options); return [r.status, await r.text(), r.headers] }
  try {
    for (const [path, tr, en] of [['/hakkinda', 'Hakkında', 'About'], ['/sik-sorulan-sorular', 'Sık sorulan sorular', 'Frequently asked questions'], ['/iletisim', 'İletişim', 'Contact'], ['/gizlilik', 'Gizlilik politikası', 'Privacy policy']]) {
      const [status, html, headers] = await get(path)
      assert.equal(status, 200); assert.ok(html.includes(`<h1>${tr}</h1>`)); assert.match(headers.get('content-security-policy'), /default-src 'none'/)
      assert.ok(html.includes(`<link rel="canonical" href="${origin}${path}">`)); assert.ok(!/__[A-Z]+__/.test(html))
      const [, english] = await get(path + '?dil=en')
      assert.ok(english.includes('<html lang="en">') && english.includes(`<h1>${en}</h1>`) && english.includes('href="/hakkinda?dil=en"'))
    }
    const [, faq] = await get('/sik-sorulan-sorular')
    assert.equal(faq.match(/<details class="faq">/g).length, 10); assert.ok(faq.includes('href="/iletisim"') && !faq.includes('#iletisim'))
    const [, text] = await get('/gizlilik')
    assert.ok(text.includes('Giriş &lt;b&gt;.') && text.includes('<h2>1. Bir</h2>') && text.includes('<a href="mailto:a@b.co">a@b.co</a>') && text.includes('30 Aralık 2026'))
    assert.ok((await get('/gizlilik?dil=en'))[1].includes('<p>Intro</p>'))
    const [, map, mapHeaders] = await get('/sitemap.xml')
    assert.match(mapHeaders.get('content-type'), /application\/xml/); assert.equal(map.match(/<loc>/g).length, 9); assert.ok(map.includes(`<loc>${origin}/</loc>`))
    assert.ok((await get('/robots.txt'))[1].includes(`Sitemap: ${origin}/sitemap.xml`))
    const [, landing] = await get('/auth')
    assert.ok(landing.includes('class="site-foot"') && landing.includes('class="sources"') && !/__[A-Z]+__/.test(landing))
    // Uygulama derlenmemişse (yalnızca sunucu testi) sayfa yoktur; derlenmişse önizleme bilgileri olmalı.
    const [appStatus, appPage] = await get('/collection-app/')
    if (appStatus === 200) assert.ok(appPage.includes(`property="og:image" content="${origin}/collection-app/assets/paylasim.png"`) && appPage.includes('property="og:title"') && appPage.includes('id="root"'))
    assert.equal((await get('/hakkinda', { method: 'POST' }))[0], 405)
    assert.equal((await get('/hakkinda', { method: 'HEAD' }))[0], 200)
    // Giriş yapmış kişi üye görünümünü görür; geçersiz çerez ziyaretçi sayılır.
    const member = (await get('/hakkinda', { headers: { cookie: '__Host-koleksiyonum_session=' + 'a'.repeat(64) } }))[1]
    assert.ok(member.includes('Ana sayfaya dön') && member.includes('href="/collection-app/"') && !member.includes('Giriş yap<') && !member.includes('Hesap oluştur'))
    assert.ok((await get('/hakkinda', { headers: { cookie: '__Host-koleksiyonum_session=x' } }))[1].includes('Giriş yap<'))
    down = true
    assert.equal((await get('/gizlilik'))[0], 503); assert.equal((await get('/hakkinda'))[0], 200)
  } finally { await new Promise(resolve => app.close(resolve)) }
})

test('the proxy forwards every public page on both sites', async () => {
  const caddy = await readFile(new URL('../deploy/production/Caddyfile', import.meta.url), 'utf8')
  const lists = caddy.split('\n').filter(line => line.trim().startsWith('path /auth ')).map(line => line.trim().split(/\s+/))
  assert.equal(lists.length, 2)
  for (const list of lists) for (const path of PUBLIC_PATHS) assert.ok(list.includes(path), path)
})
