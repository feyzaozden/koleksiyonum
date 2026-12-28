// Yorumlarda istenmeyen sözcükler. Liste veritabanındadır (Admin → Yorum denetimi); burada yalnızca karşılaştırma yapılır.
// Kural: sözcüğün bütününe bakılır. Sonu * ile biten kayıt, o harflerle başlayan her sözcüğü yakalar ("örnek*" → "örnekler").
const LOOKALIKE = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' }
// Uzatılmış yazımı da yakalar ("salaaak"); ama çift harfli kayıt tek harfliyle eşleşmez.
const patternOf = word => {
  const open = word.endsWith('*'), base = open ? word.slice(0, -1) : word
  return new RegExp('^' + base.replace(/(.)\1*/gu, (run, char) => char + '{' + [...run].length + ',}') + (open ? '' : '$'), 'u')
}
const lower = text => text.normalize('NFKC').toLocaleLowerCase('tr').replace(/[\u0300-\u036f\u200b-\u200d\u2060\ufeff\u00ad]/g, '')

/** "Kelime", "kelime*" gibi satırları karşılaştırma biçimine çevirir; geçersizse null. */
export function parseWord(value) {
  const text = lower(String(value)).trim()
  return /^[\p{L}\d]{2,40}\*?$/u.test(text) && /\p{L}/u.test(text) ? text : null
}

function candidates(body) {
  const found = new Set()
  const add = token => {
    if (!/\p{L}/u.test(token)) return
    const plain = token.replace(/[^\p{L}\d]/gu, '')
    if (plain) found.add(plain)
    // s1kt1r, @ptal gibi yazımlar: harf yerine kullanılan rakam ve işaretler.
    const mapped = token.replace(/[013457@$!]/g, char => LOOKALIKE[char]).replace(/[^\p{L}]/gu, '')
    if (mapped) found.add(mapped)
  }
  let singles = ''
  const flush = () => { if (singles.length > 2) add(singles); singles = '' }
  for (const chunk of lower(body).split(/\s+/)) {
    // "k.e.l.i.m.e" bütün olarak, "iyi,kötü" ise ayrı sözcükler olarak da denenir.
    const parts = chunk.split(/[^\p{L}\d@$!]+/u).filter(Boolean)
    parts.forEach(add)
    if (parts.length > 2 && parts.every(part => part.length === 1)) add(parts.join(''))
    if (parts.length === 1 && [...parts[0]].length === 1) singles += parts[0]
    else flush()
  }
  flush()
  return found
}

export function findBlockedWord(body, words) {
  const tokens = [...candidates(body)]
  return words.find(word => { const pattern = patternOf(word); return tokens.some(token => pattern.test(token)) }) ?? null
}
