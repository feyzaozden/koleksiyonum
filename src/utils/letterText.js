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
