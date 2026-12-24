// Aylık mektup e-postası: kısa özet + "Mektubu aç" düğmesi. Kapaklar ve liste sitede açılır.
// Renkler sitenin açık temasından (tokens.css) alınmıştır; e-posta programları CSS değişkeni desteklemez.
const C = { bg: '#f2f3f5', surface: '#ffffff', soft: '#f5f6f8', line: '#eeeff2', accent: '#18181b', onAccent: '#ffffff', text: '#111318', muted: '#4f535c' }
const MONTHS = {
  tr: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}
const IN_TR = ["Ocak'ta", "Şubat'ta", "Mart'ta", "Nisan'da", "Mayıs'ta", "Haziran'da", "Temmuz'da", "Ağustos'ta", "Eylül'de", "Ekim'de", "Kasım'da", "Aralık'ta"]
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

function sentences(data, month, en) {
  const join = parts => parts.length < 2 ? parts.join('') : parts.slice(0, -1).join(', ') + (en ? ' and ' : ' ve ') + parts.at(-1)
  const n = (count, one, many) => count + ' ' + (en && count !== 1 ? many : one)
  const units = en ? { film: ['film', 'films'], dizi: ['series', 'series'], kitap: ['book', 'books'] } : { film: ['film', 'film'], dizi: ['dizi', 'dizi'], kitap: ['kitap', 'kitap'] }
  const parts = group => ['film', 'dizi', 'kitap'].filter(key => group?.[key]).map(key => n(group[key], ...units[key]))
  const items = count => n(count, en ? 'item' : 'içerik', 'items')
  const out = [], done = data.finished || {}, began = data.started || {}
  const where = en ? `In ${MONTHS.en[month]}` : IN_TR[month]
  if (done.total) out.push(en ? `${where} you finished ${items(done.total)}: ${join(parts(done))}.` : `${where} ${done.total} içerik bitirdin: ${join(parts(done))}.`)
  if (began.total) out.push(done.total
    ? (en ? `You started ${items(began.total)}: ${join(parts(began))}.` : `${began.total} içeriğe başladın: ${join(parts(began))}.`)
    : (en ? `${where} you started ${items(began.total)}: ${join(parts(began))}.` : `${where} ${began.total} içeriğe başladın: ${join(parts(began))}.`))
  const added = join([data.added && (en ? items(data.added) : data.added + ' yeni içerik'), data.songs && n(data.songs, en ? 'song' : 'şarkı', 'songs')].filter(Boolean))
  if (added) out.push(en ? `You added ${added} to your collection.` : `Koleksiyonuna ${added} ekledin.`)
  // Sayılar tek paragraf; ayın en yüksek puanı ayrı paragraf.
  const paragraphs = out.length ? [out.join(' ')] : []
  if (data.top) paragraphs.push(en ? `Your top rated this month: ${data.top.title} (${data.top.rating}/10).` : `Ayın en yüksek puanını ${data.top.title} aldı (${data.top.rating}/10).`)
  return paragraphs
}

/** { subject, html, text } — name: kişinin adı, period: '2026-12', lang: 'tr' | 'en'. */
export function buildLetterEmail({ name, period, data, lang, openUrl, unsubscribeUrl, preview = false }) {
  const en = lang === 'en'
  const month = Math.max(0, Math.min(11, Number(String(period).split('-')[1]) - 1))
  const monthName = MONTHS[en ? 'en' : 'tr'][month]
  const total = data?.finished?.total || 0
  const subject = (preview ? (en ? '[Sample] ' : '[Örnek] ') : '') + (en
    ? `Your ${monthName} letter has arrived${total ? `: you finished ${total} ${total === 1 ? 'item' : 'items'}` : ''}`
    : `${monthName} mektubun geldi${total ? `: ${total} içerik bitirdin` : ''}`)
  const lines = sentences(data || {}, month, en)
  const greeting = en ? `Dear ${name},` : `Sevgili ${name},`
  const rest = en ? 'Your full letter, with what is waiting for you, is on the site.' : 'Mektubunun tamamı, seni bekleyenlerle birlikte sitede.'
  const button = en ? 'Open the letter' : 'Mektubu aç'
  const why = en ? 'You are receiving this because you have a Koleksiyonum account. You can change this under My profile › Monthly letter, or' : 'Bu e-postayı Koleksiyonum hesabın olduğu için aldın. Bunu Profilim › Aylık mektup bölümünden değiştirebilir ya da'
  const stop = en ? 'unsubscribe from these e-mails with one click' : 'tek tıkla bu e-postalardan çıkabilirsin'
  const after = en ? '. Your letter will still appear on the site.' : '. Mektubun sitede gelmeye devam eder.'
  const html = `<!doctype html>
<html lang="${en ? 'en' : 'tr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};">
<div style="display:none;max-height:0;overflow:hidden;">${escape(lines[0] || rest)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg};"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.surface};border-radius:22px;">
<tr><td style="padding:32px 32px 8px;font-family:Onest,Segoe UI,Helvetica,Arial,sans-serif;color:${C.text};">
<div style="font-size:19px;font-weight:700;letter-spacing:-0.03em;">koleksiyonum.</div>
<h1 style="margin:28px 0 0;font-size:26px;line-height:1.25;font-weight:600;letter-spacing:-0.02em;">${escape(greeting)}</h1>
${lines.map(line => `<p style="margin:16px 0 0;font-size:16px;line-height:1.6;">${escape(line)}</p>`).join('\n')}
<p style="margin:16px 0 0;font-size:16px;line-height:1.6;">${escape(rest)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 8px;"><tr><td style="border-radius:14px;background:${C.accent};">
<a href="${escape(openUrl)}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:600;color:${C.onAccent};text-decoration:none;border-radius:14px;">${escape(button)}</a>
</td></tr></table>
</td></tr>
<tr><td style="padding:16px 32px 28px;font-family:Onest,Segoe UI,Helvetica,Arial,sans-serif;">
<p style="margin:16px 0 0;padding-top:16px;border-top:1px solid ${C.line};font-size:12px;line-height:1.6;color:${C.muted};">${escape(why)} <a href="${escape(unsubscribeUrl)}" style="color:${C.muted};text-decoration:underline;">${escape(stop)}</a>${escape(after)}</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`
  const text = [greeting, '', ...lines, rest, '', `${button}: ${openUrl}`, '', `${why} ${stop}${after}`, unsubscribeUrl].join('\n')
  return { subject, html, text }
}
