// Yerel geliştirme için örnek veriler. Gerçek API üzerinden yüklenir; böylece veritabanı kuralları
// (doğrulamalar, yetkiler, bildirim üretimi) canlıdakiyle aynı şekilde çalışır.
// Yalnızca scripts/dev.mjs tarafından, boş bir yerel veritabanına yüklenir.
export const DEMO = { email: 'demo@koleksiyonum.test', password: 'Koleksiyon2026' }

const USERS = [
  { key: 'demo', email: DEMO.email, username: 'demo', display_name: 'Deniz Yılmaz' },
  { key: 'ece', email: 'ece@koleksiyonum.test', username: 'ece', display_name: 'Ece Kaya' },
  { key: 'mert', email: 'mert@koleksiyonum.test', username: 'mert', display_name: 'Mert Demir' },
]

const seasons = (count, each) => ({ seasons: count, episodes: Object.fromEntries(Array.from({ length: count }, (_, i) => [String(i + 1), each])) })

const ITEMS = {
  demo: [
    { category: 'kitap', title: 'Kürk Mantolu Madonna', creator: 'Sabahattin Ali', year: '1943', status: 'bitti', rating: 9, start_date: '2026-10-02', end_date: '2026-10-19', note: 'Raif Efendi’nin defteri bölümünü ikinci kez okudum.' },
    { category: 'kitap', title: 'Tutunamayanlar', creator: 'Oğuz Atay', year: '1972', status: 'devam', start_date: '2026-11-20', progress: { position: 240, total: 724 } },
    { category: 'kitap', title: 'Saatleri Ayarlama Enstitüsü', creator: 'Ahmet Hamdi Tanpınar', year: '1961', status: 'bekliyor' },
    { category: 'kitap', title: 'Dune', creator: 'Frank Herbert', year: '1965', status: 'bitti', rating: 8, end_date: '2026-08-30' },
    { category: 'film', title: 'Kış Uykusu', creator: 'Nuri Bilge Ceylan', year: '2014', status: 'bitti', rating: 8, end_date: '2026-11-22', note: 'Uzun ama her dakikası yerinde.' },
    { category: 'film', title: 'Interstellar', creator: 'Christopher Nolan', year: '2014', status: 'bitti', rating: 10, end_date: '2026-12-06' },
    { category: 'film', title: 'Parazit', creator: 'Bong Joon-ho', year: '2019', status: 'bekliyor' },
    { category: 'film', title: 'Yüzyıllık Yalnızlık Üzerine Uzun Başlıklı Bir Belgesel Denemesi', creator: 'Örnek Yönetmen', year: '2023', status: 'devam', progress: { position: 45, total: 112 } },
    { category: 'dizi', title: 'Santa Clarita Diet', creator: 'Victor Fresco', year: '2017', status: 'devam', progress: { ...seasons(3, 10), season: 1, position: 2 } },
    { category: 'dizi', title: 'Bir Başkadır', creator: 'Berkun Oya', year: '2020', status: 'bitti', rating: 9, end_date: '2026-09-14' },
    { category: 'dizi', title: 'The Bear', creator: 'Christopher Storer', year: '2022', status: 'bekliyor' },
    { category: 'muzik', title: 'Kind of Blue', creator: 'Miles Davis', year: '1959', status: 'bitti', rating: 10 },
    { category: 'muzik', title: 'Firuze', creator: 'Sezen Aksu', year: '1982', status: 'devam' },
    { category: 'muzik', title: 'OK Computer', creator: 'Radiohead', year: '1997', status: 'bekliyor' },
  ],
  ece: [
    { category: 'kitap', title: 'Kürk Mantolu Madonna', creator: 'Sabahattin Ali', year: '1943', status: 'bitti', rating: 10 },
    { category: 'film', title: 'Interstellar', creator: 'Christopher Nolan', year: '2014', status: 'bitti', rating: 9 },
    { category: 'dizi', title: 'The Bear', creator: 'Christopher Storer', year: '2022', status: 'devam', progress: { ...seasons(3, 8), season: 2, position: 4 } },
  ],
  mert: [
    { category: 'film', title: 'Kış Uykusu', creator: 'Nuri Bilge Ceylan', year: '2014', status: 'bitti', rating: 7 },
    { category: 'muzik', title: 'OK Computer', creator: 'Radiohead', year: '1997', status: 'bitti', rating: 9 },
  ],
}

export async function seed(origin, verifyEmails) {
  const call = async (session, method, path, body) => {
    const response = await fetch(origin + path, {
      method,
      headers: { Origin: origin, ...(session?.cookie ? { Cookie: session.cookie } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
    const text = await response.text()
    if (!response.ok) throw new Error(`${method} ${path} → ${response.status} ${text}`)
    const setCookie = response.headers.get('set-cookie')
    if (session && setCookie) session.cookie = setCookie.split(';')[0]
    return text ? JSON.parse(text) : null
  }

  const sessions = {}
  for (const user of USERS) {
    const session = { cookie: '' }
    await call(session, 'POST', '/auth/register', { email: user.email, username: user.username, display_name: user.display_name, password: DEMO.password, password_confirmation: DEMO.password })
    session.id = (await call(session, 'GET', '/auth/session')).user.id
    sessions[user.key] = session
  }
  await verifyEmails()

  const items = {}
  for (const [key, list] of Object.entries(ITEMS)) {
    items[key] = []
    for (const item of list) items[key].push((await call(sessions[key], 'POST', '/api/collection', item)).item)
  }

  // Arkadaşlıklar: demo → ece ve mert.
  for (const friend of ['ece', 'mert']) {
    await call(sessions.demo, 'POST', '/api/collection/social/request', { user_id: sessions[friend].id })
    await call(sessions[friend], 'POST', '/api/collection/social/accept', { user_id: sessions.demo.id })
  }

  // Yorumlar ve tepkiler: demo'ya bildirim düşer.
  const santa = items.demo.find(item => item.title === 'Santa Clarita Diet')
  const kis = items.demo.find(item => item.title === 'Kış Uykusu')
  await call(sessions.ece, 'POST', '/api/collection/discussions/add', { item_id: String(santa.id), body: 'İkinci sezonu çok daha komik, devam et!' })
  await call(sessions.mert, 'POST', '/api/collection/discussions/add', { item_id: String(kis.id), body: 'Bence biraz uzundu ama görüntüler harika.' })
  await call(sessions.ece, 'POST', '/api/collection/discussions/item_vote', { item_id: String(santa.id), reaction: 1 })
  await call(sessions.mert, 'POST', '/api/collection/discussions/item_vote', { item_id: String(santa.id), reaction: -1 })
  await call(sessions.mert, 'POST', '/api/collection/discussions/item_vote', { item_id: String(kis.id), reaction: 1 })
}
