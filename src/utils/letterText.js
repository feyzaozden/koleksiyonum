// Aylık mektubun metinleri. Türkçede ay adının eki değiştiği için ("Kasım'da", "Aralık'ta")
// cümleler burada dile göre ayrı kurulur; en.js'teki birebir çeviri bu sırayı karşılayamaz.
import { lang, locale } from '../i18n/index.js'
import { formatRating } from './format.js'

const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
const IN_TR = ["Ocak'ta", "Şubat'ta", "Mart'ta", "Nisan'da", "Mayıs'ta", "Haziran'da", "Temmuz'da", "Ağustos'ta", "Eylül'de", "Ekim'de", "Kasım'da", "Aralık'ta"]
const en = lang === 'en'

/** '2026-12' → { month: 11, year: 2026 } */
export function letterPeriod(period) {
  const [year, month] = String(period || '').split('-').map(Number)
  return { year, month: (month || 1) - 1 }
}
export const monthName = month => en ? new Date(2000, month, 1).toLocaleDateString(locale, { month: 'long' }) : MONTHS_TR[month]
const monthIn = month => en ? 'in ' + monthName(month) : IN_TR[month]
const capital = text => text.charAt(0).toLocaleUpperCase(locale) + text.slice(1)
const plural = (n, one, many) => n + ' ' + (en ? (n === 1 ? one : many) : one)
const UNITS = en
  ? { film: ['film', 'films'], dizi: ['series', 'series'], kitap: ['book', 'books'] }
  : { film: ['film'], dizi: ['dizi'], kitap: ['kitap'] }
const items = n => plural(n, en ? 'item' : 'içerik', 'items')
function joinList(parts) {
  if (parts.length < 2) return parts.join('')
  return parts.slice(0, -1).join(', ') + (en ? ' and ' : ' ve ') + parts.at(-1)
}

export const letterTitle = period => {
  const { month } = letterPeriod(period)
  return en ? `Your ${monthName(month)} letter has arrived` : `${monthName(month)} mektubun geldi`
}
export const letterLabel = period => {
  const { month } = letterPeriod(period)
  return en ? `${monthName(month)} letter` : `${monthName(month)} mektubu`
}
export const isQuiet = data => !data?.finished?.total && !data?.started?.total && !data?.added && !data?.songs
const songs = n => plural(n, en ? 'song' : 'şarkı', 'songs')

export function letterTeaser(letter) {
  const { month } = letterPeriod(letter.period), data = letter.data || {}
  if (isQuiet(data)) return en
    ? `${monthName(month)} was a quiet month. ${data.waiting_total ? `${items(data.waiting_total)} are waiting on your list.` : 'Your list is waiting for something new.'}`
    : `${monthName(month)} biraz sessiz geçti. ${data.waiting_total ? `Listende seni bekleyen ${data.waiting_total} içerik var.` : 'Listen yeni bir şey bekliyor.'}`
  if (!data.finished?.total && data.started?.total) return en
    ? `You started ${items(data.started.total)} ${monthIn(month)}. Your month and what's waiting are inside.`
    : `${IN_TR[month]} ${data.started.total} içeriğe başladın. Ayın özeti ve seni bekleyenler içeride.`
  if (!data.finished?.total) {
    const what = joinList([data.added && (en ? items(data.added) : data.added + ' yeni içerik'), data.songs && songs(data.songs)].filter(Boolean))
    return en ? `You added ${what} ${monthIn(month)}. Your month is inside.` : `${IN_TR[month]} ${what} ekledin. Ayın özeti içeride.`
  }
  return en
    ? `You finished ${items(data.finished.total)} ${monthIn(month)}. Your month and what's waiting are inside.`
    : `${IN_TR[month]} ${data.finished.total} içerik bitirdin. Ayın özeti ve seni bekleyenler içeride.`
}

/** Mektubun cümleleri; bileşen bunları sırayla dizer. */
export function letterText(letter, name) {
  const { month } = letterPeriod(letter.period), data = letter.data || {}
  const next = (month + 1) % 12, done = data.finished || {}
  const quiet = isQuiet(data)
  // "6 yeni içerik ve 4 şarkı": şarkılar ayrıca sayılır.
  const added = joinList([data.added && (en ? items(data.added) : data.added + ' yeni içerik'), data.songs && songs(data.songs)].filter(Boolean))
  const out = {
    greeting: en ? `Dear ${name},` : `Sevgili ${name},`,
    quiet,
    intro: [],
    topLabel: en ? 'Top rated this month' : 'Ayın en yüksek puanı',
    longestLabel: en ? 'Your longest read' : 'En uzun okuman',
    longestDays: data.longest ? plural(data.longest.days, en ? 'day' : 'gün', 'days') : '',
    friends: null,
    waitingTitle: '',
    lastYearLabel: en ? `Last year ${monthIn(month)}` : `Geçen yıl ${IN_TR[month]}`,
    lastYear: '',
    sign: en ? 'With love,' : 'Sevgiyle,',
    action: quiet && data.waiting_total ? (en ? 'Start one' : 'Birini başlat') : (en ? 'Go to my collection' : 'Koleksiyonuma git'),
  }
  if (quiet) {
    out.intro.push(en ? `${monthName(month)} was a quiet month: you didn't add or finish anything. That happens.`
      : `${monthName(month)} biraz sessiz geçti; bu ay hiçbir şey eklemedin ya da bitirmedin. Olur böyle aylar.`)
    out.waitingTitle = data.waiting_total
      ? (en ? `There are ${items(data.waiting_total)} waiting on your list. Maybe start with one of these:` : `Listende seni bekleyen ${data.waiting_total} içerik var. Belki bunlardan biriyle başlarsın:`)
      : (en ? 'Your list is empty for now. How about adding something new?' : 'Listen şimdilik boş. Yeni bir şey eklemeye ne dersin?')
  } else {
    const began = data.started || {}
    const kinds = group => joinList(['film', 'dizi', 'kitap'].filter(key => group[key]).map(key => plural(group[key], ...UNITS[key])))
    if (done.total) {
      out.intro.push(en ? `${capital(monthIn(month))} you finished ${items(done.total)}: ${kinds(done)}.`
        : `${IN_TR[month]} ${done.total} içerik bitirdin: ${kinds(done)}.`)
      const diff = done.total - (data.previous_total || 0)
      if (data.previous_total) out.intro.push(diff > 0 ? (en ? `That's ${diff} more than last month.` : `Geçen aydan ${diff} fazla.`)
        : diff < 0 ? (en ? `That's ${-diff} fewer than last month.` : `Geçen aydan ${-diff} az.`)
        : (en ? 'The same as last month.' : 'Geçen ayla aynı.'))
    }
    // Başlananlar ayrı cümle: "2 içeriğe başladın: 1 dizi ve 1 kitap."
    if (began.total) out.intro.push(done.total
      ? (en ? `You started ${items(began.total)}: ${kinds(began)}.` : `${began.total} içeriğe başladın: ${kinds(began)}.`)
      : (en ? `${capital(monthIn(month))} you started ${items(began.total)}: ${kinds(began)}.` : `${IN_TR[month]} ${began.total} içeriğe başladın: ${kinds(began)}.`))
    if (added) out.intro.push(done.total || began.total
      ? (en ? `You added ${added} to your collection.` : `Koleksiyonuna ${added} ekledin.`)
      : (en ? `You didn't finish or start anything ${monthIn(month)}, but you added ${added} to your collection.`
        : `${IN_TR[month]} bitirdiğin ya da başladığın bir şey olmadı ama koleksiyonuna ${added} ekledin.`))
    if (data.waiting?.length) out.waitingTitle = en ? `Waiting for you ${monthIn(next)}` : `${IN_TR[next]} seni bekleyenler`
  }
  const f = data.friends_top
  if (f) {
    const own = { bitti: en ? ' You have already finished it.' : ' Sen onu bitirmiştin.', bekliyor: en ? ' It is waiting on your list too.' : ' Senin listende de bekliyor.', devam: en ? " You're on it right now too." : ' Sen de şu an onunla birliktesin.' }[f.own_status] || ''
    out.friends = en ? { before: `${f.people} of your friends added `, title: f.title, after: ` this month.${own}` }
      : { before: `Bu ay ${f.people} arkadaşın `, title: f.title, after: ` içeriğini ekledi.${own}` }
  }
  const ly = data.last_year
  if (ly) out.lastYear = en ? `You finished “${ly.title}”${ly.rating ? ` and gave it ${formatRating(ly.rating)}` : ''}.`
    : `“${ly.title}” içeriğini bitirmiştin${ly.rating ? `; ${formatRating(ly.rating)} vermiştin` : ''}.`
  return out
}

// Hikâye sahneleri: zarf açılınca mektup sahne sahne oynar. O ay boş kalan sahne hiç gösterilmez.
// Eski kaydedilmiş mektuplarda listeler yoksa yalnızca sayılarla kurulabilen sahneler çıkar.
const shortDay = value => new Date(value + 'T12:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short' })
const longDay = (period, day) => {
  const { year, month } = letterPeriod(period)
  return new Date(year, month, day).toLocaleDateString(locale, { day: 'numeric', month: 'long' })
}
const more = n => en ? `+${n} more` : `+${n} daha`

export function storyText(letter, name) {
  const { month } = letterPeriod(letter.period), data = letter.data || {}
  const base = letterText(letter, name), next = (month + 1) % 12
  const finished = data.finished_items || [], started = data.started_items || []
  const ongoing = data.ongoing || [], addedItems = data.added_items || [], addedSongs = data.added_songs || []
  const social = data.social || {}, calendar = data.calendar || []
  const done = data.finished?.total || 0, began = data.started?.total || 0, addedAll = (data.added || 0) + (data.songs || 0)
  const scenes = []
  scenes.push({
    key: 'intro', tone: 6,
    kicker: en ? 'Monthly letter' : 'Aylık mektup',
    month: capital(monthName(month)), greeting: base.greeting,
    line: base.quiet ? base.intro[0] : (en ? "Let's look back at your month together." : 'Gel, birlikte bakalım neler yaptın.'),
    hint: en ? 'Tap to continue' : 'Devam etmek için dokun',
  })
  if (!base.quiet) {
    const diff = done - (data.previous_total || 0)
    scenes.push({
      key: 'numbers', tone: 1,
      kicker: en ? `${capital(monthName(month))} in numbers` : `${monthName(month)} rakamlarla`,
      title: done + began + addedAll >= 5 ? (en ? 'A full month' : 'Dolu dolu bir ay') : (en ? 'Here is your month' : 'İşte ayın'),
      stats: [
        { n: done, label: en ? (done === 1 ? 'item finished' : 'items finished') : 'içerik bitirdin' },
        { n: began, label: en ? (began === 1 ? 'item started' : 'items started') : 'içeriğe başladın' },
        { n: addedAll, label: en ? 'new things added' : 'yeni şey ekledin' },
      ].filter(stat => stat.n > 0),
      chip: data.previous_total && diff > 0 ? (en ? `${diff} more than last month` : `Geçen aydan ${diff} fazla`) : '',
    })
  }
  if (calendar.length) {
    const busiest = calendar.reduce((best, day) => day.finished + day.started > best.finished + best.started ? day : best, calendar[0])
    const parts = [busiest.finished && (en ? `you finished ${items(busiest.finished)}` : `${busiest.finished} içerik bitirdin`),
      busiest.started && (en ? `started ${items(busiest.started)}` : `${busiest.started} içeriğe başladın`)].filter(Boolean)
    scenes.push({
      key: 'calendar', tone: 0,
      kicker: en ? 'Your month' : 'Ayın takvimi',
      title: en ? `How ${monthName(month)} went` : `${monthName(month)} böyle geçti`,
      legendFinished: en ? 'Day you finished something' : 'Bitirdiğin gün',
      legendStarted: en ? 'Day you started something' : 'Başladığın gün',
      busiest: busiest.finished + busiest.started >= 2 ? {
        day: busiest.day, label: en ? 'Your busiest day' : 'En hareketli günün', value: longDay(letter.period, busiest.day),
        text: capital(parts.join(', ')) + '.',
      } : null,
    })
  }
  if (finished.length) scenes.push({
    key: 'finished', tone: 2,
    kicker: en ? 'Finished' : 'Bitirdiklerin',
    title: en ? `You finished ${items(done)}` : `${done} içeriği bitirdin`,
    items: finished.slice(0, 9).map(item => ({ ...item, meta: item.days > 1 ? (en ? `in ${item.days} days` : `${item.days} günde`) : shortDay(item.day) })),
    more: done > 9 ? more(done - 9) : '',
  })
  if (started.length) {
    const alsoDone = started.filter(item => item.status === 'bitti').length
    scenes.push({
      key: 'started', tone: 4,
      kicker: en ? 'Started' : 'Başladıkların',
      title: en ? `You started ${items(began)}` : `${began} yeni şeye başladın`,
      items: started.slice(0, 5).map(item => ({ ...item, meta: shortDay(item.day) })),
      more: began > 5 ? more(began - 5) : '',
      footer: alsoDone ? (en ? `You've already finished ${alsoDone === 1 ? 'one' : alsoDone} of them.` : `${alsoDone === 1 ? 'Birini' : alsoDone + ' tanesini'} aynı ay içinde bitirdin bile.`) : '',
    })
  }
  if (ongoing.length) {
    const total = data.ongoing_total || ongoing.length
    scenes.push({
      key: 'ongoing', tone: 3,
      kicker: en ? 'Still going' : 'Yarım kalanlar',
      title: en ? `${capital(items(total))} still in progress` : `${total} içerik seni bekliyor`,
      items: ongoing.slice(0, 4).map(item => ({ ...item, meta: item.since ? (en ? `Since ${shortDay(item.since)}` : `Başlangıç ${shortDay(item.since)}`) : '' })),
      more: total > 4 ? more(total - 4) : '',
    })
  }
  if (data.top) {
    const tiles = []
    if (data.ratings?.count) tiles.push({ label: en ? 'Your average' : 'Ortalaman', value: formatRating(data.ratings.average),
      text: en ? `You rated ${items(data.ratings.count)}` : `${data.ratings.count} içeriğe puan verdin` })
    if (data.lowest && data.lowest.id !== data.top.id) tiles.push({ label: en ? 'Lowest' : 'En düşük', value: formatRating(data.lowest.rating), text: data.lowest.title })
    if (data.longest) tiles.push({ label: base.longestLabel, value: base.longestDays, text: data.longest.title })
    scenes.push({ key: 'star', tone: 5, kicker: en ? 'Star of the month' : 'Ayın yıldızı', item: data.top, tiles: tiles.slice(0, 2) })
  }
  if (addedItems.length || addedSongs.length) scenes.push({
    key: 'added', tone: 6,
    kicker: en ? 'Added' : 'Eklediklerin',
    title: en ? 'Your collection grew' : 'Koleksiyonun büyüdü',
    items: addedItems.slice(0, 6), more: (data.added || 0) > 6 ? more(data.added - 6) : '',
    songsLabel: addedSongs.length ? (addedItems.length ? (en ? `and ${songs(data.songs)}` : `ve ${songs(data.songs)}`) : capital(songs(data.songs))) : '',
    songs: addedSongs.slice(0, 4), songsMore: (data.songs || 0) > 4 ? more(data.songs - 4) : '',
  })
  const names = social.friends || []
  if (social.likes || social.comments || social.friends_total || base.friends) {
    const restFriends = (social.friends_total || 0) - names.length
    scenes.push({
      key: 'social', tone: 2,
      kicker: en ? 'You and your friends' : 'Arkadaşların ve sen',
      title: social.comments ? (en ? 'People talked about your list' : 'İçeriklerin konuşuldu') : (en ? 'Your friends were around' : 'Arkadaşların yanındaydı'),
      stats: [
        { n: social.likes || 0, label: en ? 'likes' : 'beğeni', icon: 'like' },
        { n: social.comments || 0, label: en ? 'comments' : 'yorum', icon: 'comment' },
        { n: social.friends_total || 0, label: en ? 'new friends' : 'yeni arkadaş', icon: 'friend' },
      ].filter(stat => stat.n > 0),
      top: social.top_item ? { label: en ? 'Most talked about' : 'En çok konuşulan', title: social.top_item.title,
        text: en ? `${social.top_item.comments} ${social.top_item.comments === 1 ? 'comment' : 'comments'}` : `${social.top_item.comments} yorum` } : null,
      names,
      friendsText: names.length ? (en
        ? `${joinList(restFriends > 0 ? [...names, `${restFriends} more`] : names)} became your ${social.friends_total === 1 ? 'friend' : 'friends'} this month.`
        : `${joinList(restFriends > 0 ? [...names, `${restFriends} kişi daha`] : names)} bu ay arkadaşın oldu.`) : '',
      friendsTop: base.friends,
    })
  }
  const lists = finished.length + started.length + ongoing.length + addedItems.length + addedSongs.length
  scenes.push({
    key: 'closing', tone: 0,
    kicker: data.waiting_total ? (en ? `Waiting for you ${monthIn(next)}` : `${IN_TR[next]} seni bekleyenler`) : (en ? "What's next" : 'Sırada ne var'),
    title: data.waiting_total ? (en ? `${capital(items(data.waiting_total))} on your list` : `Sırada ${data.waiting_total} içerik var`)
      : (en ? 'Your list is empty for now' : 'Listen şimdilik boş'),
    waiting: data.waiting || [],
    lastYearLabel: base.lastYearLabel, lastYear: base.lastYear,
    sign: base.sign, action: base.action,
    fullList: lists ? (en ? 'See the full list' : 'Tüm listeyi gör') : '',
    replay: en ? 'Watch again' : 'Baştan izle',
  })
  return {
    scenes,
    list: {
      title: en ? `${capital(monthName(month))}, the full list` : `${monthName(month)}, tam liste`,
      back: en ? 'Back to the story' : 'Sahnelere dön',
      sections: [
        { key: 'finished', title: en ? 'Finished' : 'Bitirdiklerin', total: done, items: finished.map(item => ({ ...item, meta: shortDay(item.day) })) },
        { key: 'started', title: en ? 'Started' : 'Başladıkların', total: began, items: started.map(item => ({ ...item, meta: shortDay(item.day) })) },
        { key: 'ongoing', title: en ? 'Still going' : 'Hâlâ devam edenler', total: data.ongoing_total || ongoing.length, items: ongoing.map(item => ({ ...item, meta: item.since ? shortDay(item.since) : '' })) },
        { key: 'added', title: en ? 'Added' : 'Eklediklerin', total: data.added || 0, items: addedItems.map(item => ({ ...item, meta: '' })) },
        { key: 'songs', title: en ? 'Songs' : 'Şarkılar', total: data.songs || 0, items: addedSongs.map(item => ({ ...item, meta: item.creator || '' })) },
      ].filter(section => section.items.length),
    },
    nav: {
      prev: en ? 'Previous scene' : 'Önceki sahne', next: en ? 'Next scene' : 'Sonraki sahne',
      position: (i, n) => en ? `Scene ${i} of ${n}` : `Sahne ${i} / ${n}`,
    },
  }
}
