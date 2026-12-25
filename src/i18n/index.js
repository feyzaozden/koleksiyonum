// Arayüz dili: site Türkçe açılır; kullanıcı İngilizceyi seçerse tercih tarayıcıda saklanır.
// Metinler kodda Türkçe yazılır; t() İngilizce seçiliyse sözlükteki karşılığını döndürür.
import en from './en.js'
import serverEn from './server-en.js'
import yearEn from './year-summary-en.js'

export const LANG_KEY = 'koleksiyonum-lang'
function readStored() {
  try { return typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null } catch { return null }
}
export const lang = readStored() === 'en' ? 'en' : 'tr'
export const locale = lang === 'en' ? 'en-GB' : 'tr-TR'
if (typeof document !== 'undefined') document.documentElement.lang = lang

const dictionary = lang === 'en' ? { ...serverEn, ...en, ...yearEn } : {}

/** Dili değiştirir; tüm metinler yeni dilde görünsün diye sayfa yeniden yüklenir. */
export function setLang(next) {
  if (next === lang) return
  try { localStorage.setItem(LANG_KEY, next) } catch { /* saklanamazsa yalnızca bu açılışta geçerli olmaz */ }
  location.reload()
}

/** Türkçe metnin seçili dildeki karşılığı. {ad} yerleri vars ile doldurulur. */
export function t(text, vars) {
  let out = Object.hasOwn(dictionary, text) ? dictionary[text] : text
  if (vars) out = out.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
  return out
}

/** Sunucudan gelen Türkçe mesaj. "Bu alan değiştirilemez: x" gibi sonu değişenlerde ":" öncesi çevrilir. */
export function tMessage(message) {
  if (typeof message !== 'string' || lang !== 'en') return message
  if (Object.hasOwn(dictionary, message)) return dictionary[message]
  const cut = message.indexOf(': ')
  return cut > 0 && Object.hasOwn(dictionary, message.slice(0, cut)) ? dictionary[message.slice(0, cut)] + message.slice(cut) : message
}

/** Sayıya bağlı metin: İngilizcede sayı 1 ise sözlükteki "metin|1" tekil karşılığı kullanılır. */
export function tn(count, text, vars) {
  const one = text + '|1'
  return count === 1 && Object.hasOwn(dictionary, one) ? t(one, vars) : t(text, vars)
}

/** Aynı Türkçe kelimenin bağlama göre farklı çevirisi: sözlükte "metin|bağlam" varsa o kullanılır ("Açık|tema" = Light). */
export function tc(context, text, vars) {
  const key = text + '|' + context
  return Object.hasOwn(dictionary, key) ? t(key, vars) : t(text, vars)
}
