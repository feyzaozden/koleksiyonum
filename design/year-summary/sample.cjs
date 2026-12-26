// Tuvaldeki örnek kişi: sitenin /api/collection/year-summary verisiyle aynı biçimde.
// Tuval bu veriyle çizilir; site aynı şablonu kişinin kendi verisiyle doldurur.
const cat = { f: 'film', d: 'dizi', k: 'kitap' }
const months = [
  [['f', 'Dune: Çöl Gezegeni'], ['k', 'Kürk Mantolu Madonna'], ['d', 'The Last of Us'], ['f', 'Aftersun'], ['k', 'Simyacı'], ['k', 'Savaş ve Barış', 'started']],
  [],
  [['d', 'The Bear'], ['f', 'Past Lives'], ['k', 'Beyaz Geceler'], ['f', 'Her'], ['d', 'Slow Horses', 'started']],
  [['f', 'Perfect Days'], ['k', 'Saatleri Ayarlama Enstitüsü'], ['d', 'Shōgun'], ['f', 'Anatomy of a Fall'], ['k', 'Küçük Prens'], ['d', 'Fleabag']],
  [['k', 'Tutunamayanlar'], ['f', 'Kış Uykusu'], ['d', 'Succession'], ['f', 'Oppenheimer'], ['k', 'Satranç']],
  [['f', 'La La Land'], ['d', 'Severance'], ['k', 'İnce Memed'], ['f', 'Parasite'], ['d', 'Dark'], ['k', 'Fareler ve İnsanlar'], ['f', 'Amélie']],
  [['f', 'Interstellar'], ['d', 'Mad Men'], ['k', 'Bülbülü Öldürmek'], ['f', 'Kuru Otlar Üstüne'], ['d', 'The Office'], ['k', 'Dönüşüm'], ['f', 'Ratatouille'], ['k', 'Martin Eden']],
  [['d', 'Breaking Bad'], ['f', 'Whiplash'], ['k', 'Suç ve Ceza'], ['f', 'Ruhların Kaçışı'], ['d', 'True Detective'], ['k', 'Veba'], ['f', 'Ayla'], ['k', 'Yüzyıllık Yalnızlık'], ['d', 'Chernobyl']],
  [['k', 'Kırmızı Saçlı Kadın'], ['f', 'Before Sunrise'], ['d', 'Mr. Robot'], ['f', 'Drive'], ['k', 'Sefiller'], ['d', 'Ted Lasso']],
  [['f', 'Grand Budapest Oteli'], ['d', 'Twin Peaks'], ['k', 'Karamazov Kardeşler'], ['f', 'Joker'], ['d', 'Black Mirror'], ['k', '1984'], ['f', 'Zodiac']],
  [],
  [['f', 'Evde Tek Başına'], ['d', 'Bir Başkadır'], ['k', 'Masumiyet Müzesi'], ['f', 'Aşk Her Yerde'], ['d', 'Gilmore Girls'], ['k', 'Hayvan Çiftliği']]
].map(list => list.map(([c, title, kind = 'done']) => ({ title, category: cat[c], kind })))

module.exports = {
  year: 2026, name: 'Ece',
  counts: { film: 24, dizi: 18, kitap: 21, muzik: 24 }, total: 87, added: 112,
  busiest: { month: 8, count: 12 }, avg_rating: 8,
  tens_total: 8,
  tens: [['Past Lives', 'film'], ['Severance', 'dizi'], ['Tutunamayanlar', 'kitap'], ['Blonde', 'muzik'], ['Aftersun', 'film']].map(([title, category]) => ({ title, category })),
  first: { title: 'Dune: Çöl Gezegeni', category: 'film', date: '2026-01-03' },
  last: { title: 'Hayvan Çiftliği', category: 'kitap', date: '2026-12-28' },
  months,
  awards: { film: { title: 'Past Lives', rating: 10 }, dizi: { title: 'Severance', rating: 10 }, kitap: { title: 'Tutunamayanlar', rating: 10 }, muzik: { title: 'Blonde', rating: 10 } },
  records: { fastest_book: { title: 'Kürk Mantolu Madonna', days: 2 }, streak: 9, best_day: { date: '2026-08-14', count: 3 } },
  league: [['Zeynep', 'zeynep', 112], ['Ece', 'ece', 87, true], ['Mert', 'mert', 74], ['Deniz', 'deniz', 61], ['Can', 'can', 48], ['Elif', 'elif', 35]]
    .map(([name, username, total, me], i) => ({ name, username, total, me: Boolean(me), place: i + 1 })),
  league_place: 2, league_size: 6,
  film_champ: { name: 'Mert', me: false, count: 31 }, book_champ: { name: 'Zeynep', me: false, count: 40 },
  carry_total: 8,
  carry: [['Savaş ve Barış', 'kitap'], ['The Crown', 'dizi'], ['Dune: Kehanet', 'dizi'], ['Kind of Blue', 'muzik']].map(([title, category]) => ({ title, category })),
}
