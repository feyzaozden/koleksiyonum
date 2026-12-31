// Giriş yapmadan açılan sayfalar: Hakkında, Sık sorulan sorular, İletişim, Gizlilik; ayrıca site haritası ve robots.txt.
// Sorular üzerine basınca açılır (<details>); cevaplar kapalıyken de sayfanın içindedir.
// Metinler sayfayla birlikte sunucudan gelir (arama motorları okuyabilsin). İngilizcesi aynı adreste ?dil=en ile açılır.
// Giriş yapmış kişi aynı metni üye görünümüyle görür: üstte "Ana sayfaya dön", altta ana sayfadaki sade alt bilgi.
// Alt bilgi (footer) karşılama sayfasında da kullanılır: auth.html içindeki __FOOTER__ yerine konur.
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { noteError } from './errorLog.js'

const CONTACT = 'koleksiyonum.destek@gmail.com'
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const icon = path => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`
const mail = `<a href="mailto:${CONTACT}">${CONTACT}</a>`

const FOOT = {
  tr: { about: 'Kitaplarını, filmlerini, dizilerini ve müziklerini kaydettiğin, puanladığın ve arkadaşlarınla paylaştığın ücretsiz koleksiyon sitesi.',
    site: 'Koleksiyonum', features: 'Neler yapabilirsin?', join: 'Hesap oluştur', login: 'Giriş yap', back: 'Ana sayfaya dön', help: 'Yardım', aboutLink: 'Hakkında', faq: 'Sık sorulan sorular',
    contact: 'İletişim', legal: 'Yasal', privacy: 'Gizlilik politikası', sources: 'Kaynaklar', tmdb: 'Film ve dizi bilgileri TMDB’den sağlanır.', music: 'Müzik bilgileri:', covers: 'Kapaklar:', video: 'Video araması ve oynatma: YouTube.' },
  en: { about: 'A free site where you save and rate your books, films, series and music, and share them with friends.',
    site: 'Koleksiyonum', features: 'What can you do?', join: 'Create account', login: 'Sign in', back: 'Back to home', help: 'Help', aboutLink: 'About', faq: 'Frequently asked questions',
    contact: 'Contact', legal: 'Legal', privacy: 'Privacy policy', sources: 'Sources', tmdb: 'Film and series information comes from TMDB.', music: 'Music information:', covers: 'Covers:', video: 'Video search and playback: YouTube.' },
}

const sourcesBox = x => `<details class="sources"><summary>${x.sources}${icon('<path d="m6 9 6 6 6-6"/>')}</summary><div class="sources-panel"><a href="https://www.themoviedb.org" target="_blank" rel="noreferrer"><img src="/collection-app/assets/tmdb.svg" alt="TMDB" width="80" height="32"></a><p>${x.tmdb}</p><p lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</p><p><span>${x.music}</span> <a href="https://musicbrainz.org" target="_blank" rel="noreferrer">MusicBrainz</a></p><p><span>${x.covers}</span> <a href="https://coverartarchive.org" target="_blank" rel="noreferrer">Cover Art Archive</a></p><p>${x.video}</p></div></details>`

/** Giriş yapmış kişinin alt bilgisi: uygulamanın ana sayfasındakiyle aynı bağlantılar. */
function memberFooter(lang) {
  const x = FOOT[lang], query = lang === 'en' ? '?dil=en' : ''
  return `<footer class="wrap"><div class="site-foot is-member"><div class="site-foot-end"><span>© ${new Date().getFullYear()} koleksiyonum</span><nav class="foot-links" aria-label="${x.help}"><a href="/hakkinda${query}">${x.aboutLink}</a><a href="/sik-sorulan-sorular${query}">${x.help}</a><a href="/gizlilik${query}">${x.privacy}</a>${sourcesBox(x)}</nav></div></div></footer>`
}

/** path boşsa karşılama sayfasının alt bilgisidir: dil düğmesini auth.js çalıştırır. */
export function siteFooter(lang = 'tr', path = '') {
  const x = FOOT[lang], query = lang === 'en' ? '?dil=en' : '', home = path ? '/auth' : ''
  const list = (title, links) => `<nav aria-label="${title}"><h2>${title}</h2><ul>${links.map(link => `<li>${link}</li>`).join('')}</ul></nav>`
  const page = (to, text) => `<a data-page href="${to}${query}">${text}</a>`
  const other = path
    ? `<a class="button" data-lang="${lang === 'en' ? 'tr' : 'en'}" lang="${lang === 'en' ? 'tr' : 'en'}" hreflang="${lang === 'en' ? 'tr' : 'en'}" href="${path}${lang === 'en' ? '' : '?dil=en'}">${lang === 'en' ? 'Türkçe' : 'English'}</a>`
    : '<button type="button" class="button" data-lang-switch lang="en">English</button>'
  return `<footer class="wrap"><div class="site-foot">
<div class="site-foot-top">
<div class="site-foot-about"><b class="brand">koleksiyonum<span>.</span></b><p>${x.about}</p></div>
<div class="site-foot-links">
${list(x.site, [`<a href="${home}#ozellikler">${x.features}</a>`, `<a href="${home}#kayit">${x.join}</a>`, `<a href="${home}#giris">${x.login}</a>`])}
${list(x.help, [page('/hakkinda', x.aboutLink), page('/sik-sorulan-sorular', x.faq), page('/iletisim', x.contact)])}
${list(x.legal, [page('/gizlilik', x.privacy), sourcesBox(x)])}
</div></div>
<div class="site-foot-end"><span>© ${new Date().getFullYear()} koleksiyonum</span>${other}</div>
</div></footer>`
}

const PAGES = {
  '/hakkinda': {
    tr: { title: 'Hakkında', description: 'Koleksiyonum nedir, neler yapabilirsin ve bize nasıl ulaşırsın?', body: `
<p>Koleksiyonum; okuduğun kitapları, izlediğin film ve dizileri, dinlediğin şarkıları tek yerde tuttuğun ücretsiz bir sitedir. Neyi bitirdiğini, nerede kaldığını ve ne düşündüğünü unutmaman için hazırlandı.</p>
<h2>Neler yapabilirsin?</h2>
<ul><li>Kitap, film, dizi ve şarkı ekle; durumunu ve kaldığın yeri kaydet.</li><li>10 üzerinden puan ver, kendine not yaz.</li><li>Arkadaşlarının koleksiyonuna bak, beğen ve yorum yap.</li><li>Arkadaşınla zevkinizin ne kadar uyuştuğunu gör.</li><li>Her ayın sonunda aylık mektubunu, yılbaşında yılının özetini aç.</li></ul>
<h2>Koleksiyonun kime görünür?</h2>
<p>Yeni hesaplar gizli açılır: koleksiyonunu yalnızca arkadaşların görür. İstersen hesabını herkese açabilirsin.</p>
<p>Sorun ya da önerin mi var? <a href="/iletisim">Bize yaz.</a></p>` },
    en: { title: 'About', description: 'What is Koleksiyonum, what can you do with it and how can you reach us?', body: `
<p>Koleksiyonum is a free site that keeps the books you read, the films and series you watch and the songs you listen to in one place. It is there so you don’t forget what you finished, where you left off and what you thought.</p>
<h2>What can you do?</h2>
<ul><li>Add books, films, series and songs; save their status and where you left off.</li><li>Rate them out of 10 and write notes for yourself.</li><li>Browse your friends’ collections, like and comment.</li><li>See how well your taste matches a friend’s.</li><li>Open your monthly letter at the end of each month and your year summary at New Year (the year summary is in Turkish).</li></ul>
<h2>Who can see your collection?</h2>
<p>New accounts start as private: only your friends see your collection. You can make your account public if you like.</p>
<p>Got a problem or an idea? <a href="/iletisim?dil=en">Write to us.</a></p>` },
  },
  '/iletisim': {
    tr: { title: 'İletişim', description: 'Koleksiyonum’a soru, öneri ve sorun bildirimi için nasıl ulaşırsın?', body: `
<p>Bize e-postayla ulaşabilirsin:</p>
<p class="contact-mail">${mail}</p>
<h2>Ne yazmalısın?</h2>
<ul><li><b>Bir sorun varsa:</b> ne yaptığını, ne olduğunu ve telefonda mı bilgisayarda mı olduğunu yaz. Ekran görüntüsü eklersen daha çabuk çözeriz.</li><li><b>Bir önerin varsa:</b> sitede ne görmek istediğini anlat.</li><li><b>Hesabın ve kişisel verilerinle ilgiliyse:</b> kayıtlı e-posta adresinden yaz. Ayrıntılar <a href="/gizlilik">Gizlilik politikası</a> sayfasında.</li></ul>
<p>Şifreni hiçbir zaman yazma; biz de senden istemeyiz.</p>
<h2>Yazmadan önce</h2>
<p>Cevabın <a href="/sik-sorulan-sorular">Sık sorulan sorular</a> sayfasında olabilir.</p>` },
    en: { title: 'Contact', description: 'How to reach Koleksiyonum with questions, ideas and problems.', body: `
<p>You can reach us by e-mail:</p>
<p class="contact-mail">${mail}</p>
<h2>What should you write?</h2>
<ul><li><b>If something is wrong:</b> tell us what you did, what happened and whether you were on a phone or a computer. A screenshot helps us fix it sooner.</li><li><b>If you have an idea:</b> tell us what you would like to see on the site.</li><li><b>If it is about your account or personal data:</b> write from your registered e-mail address. Details are in the <a href="/gizlilik?dil=en">Privacy policy</a>.</li></ul>
<p>Never send your password; we will never ask for it.</p>
<h2>Before you write</h2>
<p>The answer may be on the <a href="/sik-sorulan-sorular?dil=en">Frequently asked questions</a> page.</p>` },
  },
  '/sik-sorulan-sorular': {
    tr: { title: 'Sık sorulan sorular', description: 'Koleksiyonum ücretli mi, koleksiyonunu kimler görür, hesabını nasıl silersin? Sık sorulan soruların cevapları.', faq: [
      ['Koleksiyonum ücretli mi?', 'Hayır. Hesap açmak ve bütün özellikleri kullanmak ücretsizdir.'],
      ['Neleri kaydedebilirim?', 'Kitap, film, dizi ve şarkı. Her birine durum, puan ve not ekleyebilirsin.'],
      ['Koleksiyonumu kimler görebilir?', 'Hesabın gizliyse yalnızca arkadaşların görür; yeni hesaplar gizli açılır. Profilim sayfasındaki “Hesap gizliliği” bölümünden herkese açabilirsin.'],
      ['Arkadaşlarımı nasıl eklerim?', 'Keşfet sayfasında kullanıcı adıyla ara ve “Arkadaş ekle”ye bas. Hesabı gizli olan kişinin isteğini kabul etmesi gerekir.'],
      ['Zevk uyumu nasıl hesaplanıyor?', 'Arkadaşınla ikinizin de puan verdiği içeriklerde puanlarınızın ne kadar yakın olduğuna bakılır. Yüzdenin çıkması için ikinizin de puan verdiği en az 3 içerik gerekir.'],
      ['Telefonda kullanabilir miyim?', 'Evet. Ayrı bir uygulama indirmene gerek yok; telefonunun tarayıcısından girebilirsin.'],
      ['Aylık mektup nedir, kapatabilir miyim?', 'Her ayın son günü o ay neler bitirdiğini ve eklediğini anlatan bir özettir. Profilim sayfasındaki “Aylık mektup” bölümünden e-postayı ya da mektubun tamamını kapatabilirsin.'],
      ['Şifremi unuttum, ne yapmalıyım?', 'Giriş sayfasındaki “Şifremi unuttum” bağlantısına bas. E-posta adresine yeni şifre belirlemen için bir bağlantı gelir.'],
      ['Hesabımı silebilir miyim?', 'Evet. Profilim sayfasındaki “Hesabımı sil” ile istediğin zaman silebilirsin. Koleksiyonun silinir; başkalarının içeriklerine yazdığın yorumlar “Silinmiş hesap” adıyla kalır.'],
      ['Başka bir sorum var.', `Bize yazabilirsin: ${mail}`],
    ] },
    en: { title: 'Frequently asked questions', description: 'Is Koleksiyonum free, who sees your collection and how do you delete your account? Answers to common questions.', faq: [
      ['Is Koleksiyonum free?', 'Yes. Creating an account and using every feature is free.'],
      ['What can I save?', 'Books, films, series and songs. You can add a status, a rating and a note to each.'],
      ['Who can see my collection?', 'If your account is private, only your friends; new accounts start as private. You can make it public under “Account privacy” on the My profile page.'],
      ['How do I add friends?', 'Search by username on the Discover page and choose “Add friend”. People with a private account need to accept your request.'],
      ['How is the taste match calculated?', 'It looks at how close your ratings are on items you and your friend both rated. You need at least 3 such items to see a percentage.'],
      ['Can I use it on my phone?', 'Yes. There is no separate app to download; open it in your phone’s browser.'],
      ['What is the monthly letter, and can I turn it off?', 'It is a summary of what you finished and added, sent on the last day of each month. Under “Monthly letter” on the My profile page you can turn off the e-mail or the whole letter.'],
      ['I forgot my password. What should I do?', 'Choose “Forgot password” on the sign-in page. We will e-mail you a link to set a new one.'],
      ['Can I delete my account?', 'Yes, at any time with “Delete my account” on the My profile page. Your collection is deleted; comments you wrote on other people’s items stay under the name “Deleted account”.'],
      ['I have another question.', `You can write to us: ${mail}`],
    ] },
  },
  '/gizlilik': {
    tr: { title: 'Gizlilik politikası', description: 'Koleksiyonum hangi verileri işler, neden işler ve haklarını nasıl kullanırsın?', updated: 'Son güncelleme:', empty: 'Henüz metin yayımlanmadı.' },
    en: { title: 'Privacy policy', description: 'Which data Koleksiyonum processes, why, and how to use your rights.', updated: 'Last updated:', empty: 'No text has been published yet.' },
  },
}
export const PUBLIC_PATHS = [...Object.keys(PAGES), '/sitemap.xml', '/robots.txt', '/site.js']

// Uygulamadaki biçimle aynı kural (src/components/PrivacyContent.jsx): boş satır paragraf, "## " alt başlık, e-posta bağlantı.
const policyHtml = text => text.trim().split(/\n\s*\n/).map(part => part.startsWith('## ')
  ? `<h2>${escape(part.slice(3))}</h2>`
  : `<p>${escape(part).replace(/[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/g, address => `<a href="mailto:${address}">${address}</a>`)}</p>`).join('\n')

let style
const pageFile = name => readFile(new URL('../pages/' + name, import.meta.url), 'utf8')

export function createPublicPages(pool, { origin }) {
  const cookieName = new URL(origin).protocol === 'https:' ? '__Host-koleksiyonum_session' : 'koleksiyonum_dev_session'
  // Oturum sorgusu başarısız olsa da sayfa açılır; yalnızca ziyaretçi görünümüyle.
  async function signedIn(req) {
    const cookies = (req.headers.cookie || '').split(';').map(part => part.trim()).filter(part => part.startsWith(cookieName + '='))
    const token = cookies.length === 1 ? cookies[0].slice(cookieName.length + 1) : ''
    if (!/^[a-f0-9]{64}$/.test(token)) return false
    try { return (await pool.query('SELECT * FROM accounts.session_user($1)', [createHash('sha256').update(token).digest('hex')])).rows.length > 0 }
    catch (error) { noteError(error); return false }
  }
  async function content(path, lang) {
    const page = PAGES[path][lang]
    if (page.faq) return { html: page.faq.map(([question, answer]) => `<details class="faq"><summary><h2>${question}</h2>${icon('<path d="m6 9 6 6 6-6"/>')}</summary><p>${answer}</p></details>`).join('\n') }
    if (page.body) return { html: page.body, card: true }
    const { policy } = (await pool.query('SELECT collection.content($1,$2,$3) AS result', [null, 'privacy', '{}'])).rows[0].result
    const english = lang === 'en' && Boolean(policy?.body_en?.trim()), text = english ? policy.body_en : policy?.body
    if (!text?.trim() || !(policy.revision > 0)) return { html: `<p>${page.empty}</p>`, card: true }
    const date = policy.updated_at && new Date(policy.updated_at).toLocaleDateString(lang === 'en' ? 'en-GB' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Istanbul' })
    return { html: (date ? `<p class="page-date">${page.updated} ${date}</p>` : '') + policyHtml(text), card: true, lang: english ? 'en' : 'tr' }
  }
  return async (req, res, path) => {
    const send = (type, body) => { res.setHeader('Content-Type', type + '; charset=utf-8'); res.end(req.method === 'HEAD' ? undefined : body) }
    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405, { Allow: 'GET, HEAD' }); res.end(); return }
    if (path === '/site.js') return send('text/javascript', await pageFile('site.js'))
    if (path === '/robots.txt') return send('text/plain', `User-agent: *\nDisallow: /api/\n\nSitemap: ${origin}/sitemap.xml\n`)
    if (path === '/sitemap.xml') {
      const alternates = to => `<xhtml:link rel="alternate" hreflang="tr" href="${origin}${to}"/><xhtml:link rel="alternate" hreflang="en" href="${origin}${to}?dil=en"/>`
      const urls = [`<url><loc>${origin}/</loc></url>`, ...Object.keys(PAGES).flatMap(to => ['', '?dil=en'].map(query => `<url><loc>${origin}${to}${query}</loc>${alternates(to)}</url>`))]
      return send('application/xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`)
    }
    try {
      const lang = new URL(req.url, origin).searchParams.get('dil') === 'en' ? 'en' : 'tr', page = PAGES[path][lang], x = FOOT[lang]
      style ??= (await pageFile('auth.html')).match(/<style>[\s\S]*?<\/style>/)[0]
      const [{ html, card, lang: textLang }, member] = await Promise.all([content(path, lang), signedIn(req)]), url = `${origin}${path}${lang === 'en' ? '?dil=en' : ''}`
      res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
      send('text/html', `<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${page.title} · Koleksiyonum</title>
<meta name="description" content="${page.description}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="tr" href="${origin}${path}"><link rel="alternate" hreflang="en" href="${origin}${path}?dil=en"><link rel="alternate" hreflang="x-default" href="${origin}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Koleksiyonum"><meta property="og:url" content="${url}"><meta property="og:title" content="${page.title} · Koleksiyonum"><meta property="og:description" content="${page.description}"><meta property="og:image" content="${origin}/collection-app/assets/paylasim.png"><meta name="twitter:card" content="summary_large_image">
<script src="/site.js"></script>
${style}</head>
<body>
<header class="wrap landing-head"><a class="brand" href="${member ? '/collection-app/' : '/auth'}">koleksiyonum<span>.</span></a><nav aria-label="${lang === 'en' ? 'Account' : 'Hesap'}">${member ? `<a class="button" href="/collection-app/">${icon('<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>')}${x.back}</a>` : `<a class="button" href="/auth#giris">${x.login}</a>`}</nav></header>
<main class="page"><h1>${page.title}</h1>
${card ? `<div class="page-card"${textLang ? ` lang="${textLang}"` : ''}>${html}</div>` : html}
</main>
${member ? memberFooter(lang) : siteFooter(lang, path)}
</body></html>`)
    } catch (error) {
      noteError(error)
      res.statusCode = 503
      send('text/plain', 'Sayfa şu an açılamadı. Biraz sonra tekrar dene. / This page could not be opened. Try again in a moment.')
    }
  }
}
