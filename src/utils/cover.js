/** İçeriğe sabit bir kapak rengi: aynı başlık her yerde aynı rengi alır (--cover-1 … --cover-6). */
export function coverTone(item) {
  const text = String(item?.title || '') + String(item?.creator || '')
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)) >>> 0
  return 'var(--cover-' + (hash % 6 + 1) + ')'
}
