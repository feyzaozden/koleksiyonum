// Yılın özeti verisinden (API / sample.cjs) sayfalarda görünen yazı ve değerleri üretir.
// Bu fonksiyonun KAYNAĞI şablonun mantık koduna olduğu gibi gömülür (tuval ve site aynı kodu çalıştırır),
// bu yüzden dışarıdan hiçbir şeye bağlı olmamalı.
function yearView(d, look) {
  d = d || {}; look = look || { avPat: [], flagCols: [], podium: [] };
  const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const TYPE = { film: 'FİLM', dizi: 'DİZİ', kitap: 'KİTAP', muzik: 'MÜZİK' };
  const ING = { film: 'İzleniyor', dizi: 'İzleniyor', kitap: 'Okunuyor', muzik: 'Dinleniyor' };
  const up = s => String(s == null ? '' : s).toLocaleUpperCase('tr');
  const num = v => Number(v) || 0;
  const day = iso => { const p = String(iso || '').split('-'); return p.length === 3 ? { d: +p[2], m: +p[1] - 1 } : null; };
  const c = d.counts || {}, year = d.year || 2026;
  // Uzun sayılar kutularına sığsın: 3 hane ve üstünde yazı küçülür.
  const fit = (n, two, three, four) => String(n).length <= 2 ? two : String(n).length === 3 ? three : four;
  const first = String(d.name || '').trim().split(/\s+/)[0] || 'sen';
  const tones = [['#E59A8A', '#7A3446'], ['#2F7A64', '#0F3328'], ['#7A68A8', '#33285A'], ['#9CBF7A', '#3E5E2A'], ['#5FB4C9', '#1E4E66'], ['#E8B54A', '#8A5A12']];
  const img = it => {
    const p = it && it.poster_path;
    if (it && it.category === 'kitap' && /^\/\d+\.jpg$/.test(p || '')) return 'https://covers.openlibrary.org/b/id/' + p.slice(1, -4) + '-M.jpg';
    if (it && it.category !== 'kitap' && it.category !== 'muzik' && /^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(p || '')) return 'https://image.tmdb.org/t/p/w185' + p;
    if (it && it.music_release_id && /^[0-9a-f-]{36}$/.test(it.music_release_id)) return 'https://coverartarchive.org/release/' + it.music_release_id + '/front-250';
    if (it && it.youtube_id && /^[A-Za-z0-9_-]{11}$/.test(it.youtube_id)) return 'https://i.ytimg.com/vi/' + it.youtube_id + '/mqdefault.jpg';
    return '';
  };
  const busy = d.busiest;
  const f1 = day(d.first && d.first.date), l1 = day(d.last && d.last.date);
  const tensPos = [[12, 116, -6], [126, 112, 3], [238, 118, -3], [42, 236, 4], [156, 232, -4]];
  const tens = (d.tens || []).slice(0, 5).map((t, i) => {
    const [c1, c2] = tones[i];
    const src = img(t);
    return { x: tensPos[i][0], y: tensPos[i][1], rot: tensPos[i][2], c1, c2, title: t.title, type: TYPE[t.category] || '', img: src, hasImg: !!src,
      dotX: i % 2 ? 46 : 12, dotY: i % 2 ? 12 : 30, dotS: 24 + i * 3, bandY: 8 + i * 3, bandR: i % 2 ? -8 : 6 };
  });
  const more = num(d.tens_total) - tens.length;
  const lg = (d.league || []).slice(0, 20);
  const champ = (x, unit) => x ? (x.me ? 'sen' : x.name) + ' · ' + x.count + ' ' + unit : '';
  const carry = (d.carry || []).slice(0, 4).map((x, i) => ({ label: ING[x.category] || '', title: x.title, top: 21 + i * 21 }));
  const carryMore = num(d.carry_total) - carry.length;
  const bd = d.records && d.records.best_day, bdd = day(bd && bd.date);
  const fb = d.records && d.records.fastest_book;
  const tier = num(d.added) > 50 ? 2 : num(d.added) > 10 ? 1 : 0;
  const total = num(d.total);
  const aw = d.awards || {};
  // Arkadaş ligi: kürsüde ilk üç, tabloda 4–6 (kişi 6'dan sonraysa son satırda kendisi)
  const pat = i => look.avPat[i % look.avPat.length];
  const ini = p => up(String(p.name || '?').trim()[0] || '?');
  const top = Math.max(1, ...lg.map(p => num(p.total)));
  const podium = lg.slice(0, 3).map((p, i) => { const g = look.podium[i] || [0, 0, 0, '', '']; const cx = g[0], t = g[1];
    return { avL: cx - 27, avT: t - 108, nameL: cx - 50, nameT: t - 50, pillL: cx - 36, pillT: t - 27, colL: cx - 48, top: t, h: g[2], grad: g[3], numC: g[4],
      rankFs: i === 0 ? 34 : 28, rank: i + 1, pat: pat(i), ch: ini(p), name: p.me ? 'sen · ' + first : p.name, n: num(p.total) }; });
  let rowsSrc = lg.slice(3, 6);
  const meRow = lg.find(p => p.me);
  if (meRow && meRow.place > 6) rowsSrc = lg.slice(3, 5).concat([meRow]);
  const rows = rowsSrc.map((p, i) => ({ top: 8 + i * 27, place: p.place, pat: pat(p.place - 1), ch: ini(p), name: p.me ? 'sen' : p.name, n: num(p.total),
    w: Math.round(num(p.total) / top * 100), c1: look.flagCols[i + 1], c2: look.flagCols[i + 2], line: i < rowsSrc.length - 1 && i < 2, lineT: 33 + i * 27 }));
  const place = num(d.league_place), size = num(d.league_size);
  const tag = size <= 1 ? ['ligin yıldızı sensin!', 214, 92, 8, false] : place === 1 ? ['birinci oldun!', 214, 92, 8, false] : place === 2 ? ['ikinci oldun!', 8, 96, -9, true]
    : place === 3 ? ['üçüncü oldun!', 226, 104, 8, false] : [place + '. sıradasın', 8, 96, -9, false];
  return {
    year, next: year + 1, name: first,
    nameFs: first.length <= 5 ? 40 : first.length <= 8 ? 32 : 24,
    total, totalFs: fit(total, 54, 54, 40),
    film: num(c.film), dizi: num(c.dizi), kitap: num(c.kitap), muzik: num(c.muzik),
    filmFs: fit(num(c.film), 44, 30, 24), filmLblX: String(num(c.film)).length <= 2 ? 76 : 84,
    diziFs: fit(num(c.dizi), 34, 26, 20), kitapFs: fit(num(c.kitap), 17, 13, 10), muzikFs: fit(num(c.muzik), 24, 20, 15),
    busyTop: busy ? 'en yoğun ayın' : 'en yoğun ayın', busyMonth: busy ? MONTHS[busy.month - 1] + '!' : (year + 1) + '!',
    busySub: busy ? busy.count + ' içerik bitirdin' : 'yeni yılda belli olacak',
    avgText: d.avg_rating ? 'ORTALAMA PUANIN ' + d.avg_rating + '/10' : 'PUANLAR 2027’DE',
    tensSub: num(d.tens_total) ? 'tam puan verdiğin ' + num(d.tens_total) + ' içerik' : 'bu yıl tam puan yok, ipler boş',
    tens, tensMore: more > 0, tensMoreText: '+' + more + ' daha',
    firstDate: f1 ? f1.d + ' ' + SHORT[f1.m] : '—', firstTitle: d.first ? d.first.title : 'henüz yok',
    lastDate: l1 ? l1.d + ' ' + SHORT[l1.m] : '—', lastTitle: d.last ? d.last.title : 'henüz yok',
    stop: total, stopFs: fit(total, 26, 26, 18), yearNo: 'NO ' + year,
    awards: ['film', 'dizi', 'kitap', 'muzik'].map(k => ({ key: k, title: aw[k] ? aw[k].title : '', rating: aw[k] && aw[k].rating ? aw[k].rating + '/10' : '', has: !!aw[k] })),
    fastNum: fb ? String(fb.days) : '–', fastDetail: fb ? fb.title : 'başlangıç tarihi girilen kitap yok',
    streakNum: String(d.records ? num(d.records.streak) : 0), streakDetail: d.records && num(d.records.streak) > 1 ? 'her gün bir şey bitirdin' : 'art arda gün yok',
    bestNum: bd ? String(bd.count) : '0', bestDetail: bdd ? bdd.d + ' ' + MONTHS[bdd.m] : 'henüz yok',
    league: lg.map(p => ({ name: p.me ? 'sen · ' + first : p.name, initial: up((p.name || '?').trim()[0] || '?'), total: p.total, place: p.place, me: p.me })),
    place, size, podium, rows, hasRows: rows.length > 0, noRows: rows.length === 0,
    leagueNote: size <= 1 ? 'Arkadaş ekle, 2027’de birlikte yarışalım!' : 'Lig büyüdükçe burası dolacak',
    tagText: tag[0], tagL: tag[1], tagT: tag[2], tagR: tag[3], tagArrow: tag[4],
    filmChamp: champ(d.film_champ, 'film'), bookChamp: champ(d.book_champ, 'kitap'),
    carry, carryTotal: num(d.carry_total), carryMore: carryMore > 0, carryMoreText: '+' + carryMore + ' içerik daha', carryNone: carry.length === 0,
    carrySub: num(d.carry_total) ? 'yarım kalan ' + num(d.carry_total) + ' içerik yeni yılda seni bekliyor' : 'yeni yıla tertemiz bir sayfayla giriyorsun',
    tier0: tier === 0, tier1: tier === 1, tier2: tier === 2,
    rc: {
      kinds: [['FİLM', num(c.film)], ['DİZİ', num(c.dizi)], ['KİTAP', num(c.kitap)], ['MÜZİK', num(c.muzik)]],
      count: total,
      stats: [['EN YOĞUN AY', busy ? up(MONTHS[busy.month - 1]) + ' · ' + busy.count : '—'], ['ORTALAMA PUAN', d.avg_rating ? d.avg_rating + '/10' : '—'],
        ['10/10 VERDİKLERİN', String(num(d.tens_total))], ['ARKADAŞ LİGİ', num(d.league_size) > 1 ? num(d.league_place) + '. SIRA' : 'TEK BAŞINA']],
      favs: ['film', 'dizi', 'kitap', 'muzik'].map(k => [TYPE[k], aw[k] ? aw[k].title : '—']),
      sticker: ['İLK KAR', 'KARDAN ADAM', 'KAR KÜRESİ'][tier]
    },
    added: num(d.added), tier,
    months: (d.months || []).map(list => list || [])
  };
}
module.exports = { yearView, yearViewSrc: yearView.toString() }
