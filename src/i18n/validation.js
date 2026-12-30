import { t } from './index.js'

// "Bu alanı doldurun" gibi kutuları tarayıcı kendi dilinde yazar; burada sitenin diline çevrilir.
// Kodun kendi koyduğu mesajlara (setCustomValidity) dokunulmaz.
const marked = new Set()
function text(el) {
  const v = el.validity
  if (v.valueMissing) return el.type === 'checkbox' ? t('Devam etmek için bu kutuyu işaretle.') : t('Bu alanı doldur.')
  if (v.typeMismatch) return el.type === 'email' ? t('Geçerli bir e-posta adresi gir.') : t('Geçerli bir bağlantı gir.')
  if (v.tooShort) return t('En az {n} karakter yaz.', { n: el.minLength })
  if (v.tooLong) return t('En fazla {n} karakter yazabilirsin.', { n: el.maxLength })
  if (v.rangeUnderflow) return t('En az {n} olabilir.', { n: el.min })
  if (v.rangeOverflow) return t('En fazla {n} olabilir.', { n: el.max })
  return t('Geçerli bir değer gir.')
}
function clear(el) { if (marked.delete(el)) el.setCustomValidity('') }

if (typeof document !== 'undefined') {
  document.addEventListener('invalid', event => {
    const el = event.target
    if (el.validity.customError) return
    el.setCustomValidity(text(el)); marked.add(el)
  }, true)
  for (const type of ['input', 'change']) document.addEventListener(type, event => clear(event.target), true)
  // Gönder düğmesi (Enter dahil) denetimi yeniden başlatır; eski mesaj formu kilitlemesin.
  document.addEventListener('click', event => { if (event.target.closest?.('button, input[type="submit"]')) [...marked].forEach(clear) }, true)
}
