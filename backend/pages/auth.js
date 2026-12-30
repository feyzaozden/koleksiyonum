// Karşılama + giriş sayfası. Adresin sonundaki bölüm hangi ekranın görüneceğini seçer:
// (boş) karşılama, #giris giriş, #kayit kayıt, #sifre bağlantı isteme. E-postadaki bağlantılar #verify= / #reset= ile gelir.
// Dil: site Türkçe açılır. İngilizce seçildiyse (uygulamayla aynı tarayıcı kaydı) sayfadaki metinler
// aşağıdaki sözlükten değiştirilir. E-postadaki "&lang=en" bağlantısı da İngilizceyi seçer.
// Görünüm: uygulamada seçilen Açık / Koyu burada da uygulanır; Sistem'de cihaz izlenir (auth.html).
try { const theme = localStorage.getItem('koleksiyonum-theme'); if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme } catch { /* okunamazsa cihaz izlenir */ }
const LANG_KEY = 'koleksiyonum-lang'
const LANG = (() => {
  try {
    if (/(^|[#&])lang=en(&|$)/.test(location.hash)) localStorage.setItem(LANG_KEY, 'en')
    return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'tr'
  } catch { return 'tr' }
})()
const EN = {
  'Koleksiyonum': 'Koleksiyonum',
  'Kitaplarını, filmlerini, dizilerini ve müziklerini tek yerde topla.': 'Keep your books, films, series and music in one place.',
  'Hesap': 'Account',
  'Giriş yap': 'Sign in',
  'Hesap oluştur': 'Create account',
  'İçerik türleri': 'Content types',
  'Kitap': 'Book', 'Film': 'Film', 'Dizi': 'Series', 'Müzik': 'Music',
  'Okuduğun, izlediğin, dinlediğin her şey tek rafta.': 'Everything you read, watch and listen to, on one shelf.',
  'Okuduğun': 'What you read', 'İzlediğin': 'What you watch', 'Dinlediğin': 'What you hear',
  'her şey tek rafta.': 'all on one shelf.',
  'Kitaplarını, filmlerini, dizilerini ve müziklerini kaydet. Nerede kaldığını, ne düşündüğünü ve kaç puan verdiğini unutma.': 'Save your books, films, series and music. Never forget where you left off, what you thought or how you rated it.',
  'Kaldığın yeri unutma': 'Never lose your place',
  'Şu an ne okuyorsun, ne izliyorsun?': 'What are you reading and watching right now?',
  'Sayfanı, bölümünü, dakikanı kaydet. Okunacak, okunuyor, okundu: durum kendiliğinden güncellensin.': 'Save your page, episode or minute. To read, reading, read: the status updates itself.',
  'İlerlemeni kaydet': 'Save your progress',
  '112 / 180 sayfa, 2. sezon 6. bölüm': '112 / 180 pages, season 2 episode 6',
  'Bitirince puanla': 'Rate it when you finish',
  '10 üzerinden puan ver, notunu yaz': 'Rate out of 10 and write a note',
  'Ayını gör': 'See your month',
  'Bu ay neleri bitirdiğine bak': 'See what you finished this month',
  'Kitap · Okunuyor': 'Book · Reading',
  '112 / 180 sayfa': '112 / 180 pages',
  'Film · İzlendi': 'Film · Watched',
  'Dizi · İzleniyor': 'Series · Watching',
  '2. sezon · 6. bölüm': 'Season 2 · Episode 6',
  'Müzik · Dinleniyor': 'Music · Listening',
  'Yol şarkıları listesinde': 'In the Road songs playlist',
  'Arkadaşların ne okuyor, ne izliyor?': 'What are your friends reading and watching?',
  'Arkadaşlarının koleksiyonuna göz at; yeni bir kitap, film ya da şarkı keşfet.': 'Browse your friends’ collections and discover a new book, film or song.',
  'Beğen': 'Like',
  'Sevdiğin içerikleri beğen': 'Like the items you love',
  'Yorum yap': 'Comment',
  'Bir film hakkında birlikte konuş': 'Talk about a film together',
  'İstersen gizli kal': 'Stay private if you like',
  'Hesabını yalnızca arkadaşların görsün': 'Only your friends see your account',
  'Arkadaşlarından': 'From your friends',
  'Az önce': 'Just now',
  'izledi': 'watched',
  '5 dk önce': '5 min ago',
  'listesine ekledi': 'added to a playlist',
  '12 dk önce': '12 min ago',
  'okumaya başladı': 'started reading',
  '1 saat önce': '1 hour ago',
  '2 saat önce': '2 hours ago',
  '2. sezona geçti': 'moved on to season 2',
  'Dün': 'Yesterday',
  'bitirdi': 'finished',
  'Koleksiyonunla neler yapabilirsin?': 'What can you do with your collection?',
  'Nerede kaldığını gör': 'See where you left off',
  'Okunacak, okunuyor, okundu. Sayfa, dakika ya da bölüm olarak ilerlemeni kaydet.': 'To read, reading, read. Save your progress as a page, minute or episode.',
  'Notunu ve puanını yaz': 'Write notes and ratings',
  'Her içeriğe kendi notunu ekle, 10 üzerinden puan ver. Aylık etkinliğinde ne bitirdiğini gör.': 'Add your own note to anything and rate it out of 10. See what you finished in your monthly activity.',
  'Müziğini dinle': 'Play your music',
  'Şarkılarını ekle, çalma listeleri oluştur ve sitede dinle.': 'Add songs, create playlists and listen on the site.',
  'Ece beğendi': 'Ece liked it',
  'Arkadaşlarınla paylaş': 'Share with friends',
  'Arkadaşlarının neler eklediğini gör, beğen ve yorum yap. İstersen hesabını gizli tut.': 'See what your friends add, like it and comment. Keep your account private if you like.',
  'Başka öner': 'Suggest another',
  'Bugün ne izlesem?': 'What should I watch today?',
  'Karar veremediğinde listende bekleyenlerden birini önerelim. Yarım kalanların da yanında dursun.': 'Can’t decide? We’ll suggest something waiting on your list, next to the things you left halfway.',
  '%82 zevk uyumu': '82% taste match',
  'Zevkiniz ne kadar uyuyor?': 'How well do your tastes match?',
  'Arkadaşının profilinde ortak içeriklerinizi ve puanlarınızın ne kadar yakın olduğunu gör.': 'On a friend’s profile, see what you have in common and how close your ratings are.',
  'Aralık mektubu': 'December letter',
  'Ayda bir mektup al': 'Get a letter every month',
  'Her ayın son günü o ay neler okuyup izlediğini anlatan bir mektup gelsin.': 'On the last day of each month, a letter tells you what you read and watched.',
  'Yılın özeti': 'Year summary',
  'Yılını sayfa sayfa çevir': 'Flip through your year',
  '1 Ocak’ta bütün yılın bir ajandaya dönüşsün; bitirdiklerin, puanların ve anıların içinde.': 'On 1 January your whole year turns into a notebook, with what you finished and rated (in Turkish).',
  'İçeride seni bu sayfa karşılar.': 'This is what you see inside.',
  'Koleksiyonum ana sayfası, bilgisayarda': 'Koleksiyonum home page on a computer',
  'Koleksiyonum ana sayfası, telefonda': 'Koleksiyonum home page on a phone',
  'Gizlilik politikası': 'Privacy policy',
  'Verilerini nasıl kullandığımızı buradan okuyabilirsin:': 'You can read how we use your data here:',
  'Yükleniyor…': 'Loading…',
  'Metin yüklenemedi. Sayfayı yenileyip tekrar dene.': 'The text could not be loaded. Refresh the page and try again.',
  'Henüz metin yayımlanmadı.': 'No text has been published yet.',
  'Koleksiyonum: kitap, film, dizi ve müzik koleksiyonun': 'Koleksiyonum: your books, films, series and music',
  'Rafını bugün kurmaya başla.': 'Start building your shelf today.',
  'Hesabını aç, ilk kitabını, filmini ya da şarkını ekle.': 'Open your account and add your first book, film or song.',
  'Geri dön': 'Go back',
  'Tekrar hoş geldin': 'Welcome back',
  'Giriş veya kayıt': 'Sign in or sign up',
  'Kayıt ol': 'Sign up',
  'Doğrulama e-postası ulaşmadı mı?': 'Didn’t get the verification e-mail?',
  'Doğrulama e-postasını tekrar gönder': 'Resend the verification e-mail',
  'E-posta': 'E-mail',
  'ornek@eposta.com': 'name@example.com',
  'Şifre': 'Password',
  'Şifreyi göster': 'Show password',
  'Şifreyi gizle': 'Hide password',
  'Şifremi unuttum': 'Forgot password',
  'Ad soyad': 'Full name',
  'Kullanıcı adı': 'Username',
  'ornek.kullanici': 'example.user',
  'Şifre tekrar': 'Repeat password',
  'Yeni şifre': 'New password',
  'Yeni şifre tekrar': 'Repeat new password',
  'Şifreler eşleşmiyor.': 'The passwords do not match.',
  'Bağlantı gönder': 'Send link',
  'Doğrulama e-postası gelmedi mi?': 'Didn’t get the verification e-mail?',
  'Tekrar gönder': 'Send again',
  'Başka bir hesapla giriş yap': 'Sign in with another account',
  'Onayla': 'Confirm',
  'Hesabın yok mu?': 'No account yet?',
  'Zaten hesabın var mı?': 'Already have an account?',
  'Şifreni sıfırla': 'Reset your password',
  'Hesabının e-posta adresini yaz. Şifreni yenilemen için bir bağlantı gönderelim.': 'Enter your account’s e-mail address and we will send you a link to reset your password.',
  'Girişe dön': 'Back to sign in',
  'E-postamı doğrula': 'Verify my e-mail',
  'Şifremi güncelle': 'Update password',
  'E-postanı doğrula': 'Verify your e-mail',
  'Yeni şifre belirle': 'Set a new password',
  'Hesabının güvenliği için kullanacağın şifreyi doğrulayarak kaydını tamamla.': 'To keep your account safe, confirm the password you will use to finish signing up.',
  'Hesabın için yeni bir şifre belirle.': 'Set a new password for your account.',
  '{email} adresine gönderdiğimiz bağlantıyı aç. Doğruladıktan sonra koleksiyonuna geçebilirsin.': 'Open the link we sent to {email}. Once verified, you can go to your collection.',
  'Oturum kontrol edilemedi.': 'Could not check your session.',
  'Giriş tamamlanamadı. Tekrar dene.': 'Sign-in could not be completed. Try again.',
  'İşlem tamamlanamadı.': 'Something went wrong.',
  '3–30 karakter. Harfle başlar; a–z, 0–9, alt çizgi (_) ve nokta (.) kullanılabilir. Boşluk içeremez.': '3–30 characters. Starts with a letter; a–z, 0–9, underscore (_) and dot (.) are allowed. No spaces.',
  'Bu kullanıcı adı alınmış.': 'This username is taken.',
  'Bu kullanıcı adı kullanılabilir.': 'This username is available.',
  'Bu kullanıcı adı alınmış. Başka bir ad dene.': 'This username is taken. Try another one.',
  'Kontrol ediliyor…': 'Checking…',
  'En az 8 karakter': 'At least 8 characters',
  'En az bir büyük harf (A–Z)': 'At least one uppercase letter (A–Z)',
  'En az bir küçük harf (a–z)': 'At least one lowercase letter (a–z)',
  'En az bir rakam (0–9)': 'At least one digit (0–9)',
  'En az bir sembol (!@#$…)': 'At least one symbol (!@#$…)',
  'Şifre en az 8 karakter olmalı; büyük harf, küçük harf, rakam ve sembol içermeli.': 'The password must be at least 8 characters and include an uppercase letter, a lowercase letter, a digit and a symbol.',
  ' — sağlandı': ' — done',
  ' — henüz sağlanmadı': ' — not yet',
  'Bu kullanıcı adı alınmış. Başka bir kullanıcı adı seç.': 'This username is taken. Choose another one.',
  'Şifreler aynı olmalı.': 'The passwords must match.',
  'Doğrulama bağlantısını e-posta kutunda kontrol et. Gerekiyorsa spam klasörüne de bak.': 'Check your inbox for the verification link. Look in your spam folder too if needed.',
  'Giriş yapılıyor…': 'Signing in…',
  'Kayıt olunuyor…': 'Signing up…',
  'Doğrulama bağlantısı tekrar gönderildi. Gelen kutunu ve spam klasörünü kontrol et.': 'The verification link was sent again. Check your inbox and spam folder.',
  'Gönderiliyor…': 'Sending…',
  'E-postadaki bağlantıyı yeniden aç.': 'Open the link in the e-mail again.',
  'E-posta adresin doğrulandı. Şifrenle giriş yapabilirsin.': 'Your e-mail address is verified. You can sign in with your password.',
  'Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.': 'Your password was updated. You can sign in with your new password.',
  'Doğrulanıyor…': 'Verifying…',
  'Kaydediliyor…': 'Saving…',
  'Çıkış yapılamadı. Tekrar dene.': 'Could not sign out. Try again.',
  'Çıkış yapılıyor…': 'Signing out…',
  'Bağlantı geçersiz.': 'The link is invalid.',
  'Sunucuya ulaşılamadı.': 'Could not reach the server.',
  'Bu alanı doldur.': 'Fill in this field.',
  'En az {n} karakter yaz.': 'Enter at least {n} characters.',
  'Geçerli bir değer gir.': 'Enter a valid value.',
  // Sunucu mesajları
  'Geçersiz istek.': 'Invalid request.',
  'İstek çok büyük.': 'The request is too large.',
  'İstek kaynağına izin verilmiyor.': 'This request origin is not allowed.',
  'Şifre 8–128 karakter olmalı; büyük harf, küçük harf, rakam ve sembol içermeli.': 'The password must be 8–128 characters and include an uppercase letter, a lowercase letter, a digit and a symbol.',
  'Şifre 8–128 karakter, büyük harf, küçük harf ve rakam içermeli.': 'The password must be 8–128 characters and include an uppercase letter, a lowercase letter and a digit.',
  'Çok fazla deneme yaptın. 15 dakika sonra tekrar dene.': 'Too many attempts. Try again in 15 minutes.',
  'Bağlantı geçersiz veya süresi dolmuş.': 'The link is invalid or has expired.',
  'Bağlantı geçersiz, kullanılmış veya süresi dolmuş.': 'The link is invalid, already used or expired.',
  'E-posta gönderimi henüz yapılandırılmadı.': 'E-mail sending is not set up yet.',
  'Geçerli bir e-posta adresi gir.': 'Enter a valid e-mail address.',
  'Hesabın bu işlem için uygunsa bağlantı gönderildi.': 'If your account is eligible, a link has been sent.',
  'Geçerli e-posta ve en fazla 128 karakterlik şifre gir.': 'Enter a valid e-mail and a password of up to 128 characters.',
  'Bu test ortamında kayıt yalnızca izin verilen e-posta adreslerine açıktır.': 'Sign-up on this test site is open only to allowed e-mail addresses.',
  'Kullanıcı adı 3–30 karakter olmalı; küçük harfle başlamalı, yalnızca harf, rakam, _ ve . içermeli.': 'The username must be 3–30 characters, start with a lowercase letter and contain only letters, digits, _ and .',
  'Ad soyad 1–100 karakter olmalı.': 'The full name must be 1–100 characters.',
  'Bu bilgilerle kayıt oluşturulamadı. Bilgilerini kontrol et veya giriş yap.': 'An account could not be created with these details. Check them or sign in.',
  'E-posta veya şifre yanlış.': 'Wrong e-mail or password.',
  'E-posta adresin henüz doğrulanmamış olabilir. Gelen kutundaki doğrulama bağlantısını aç veya tekrar gönder.': 'Your e-mail address may not be verified yet. Open the verification link in your inbox or send it again.',
  'E-posta veya şifre yanlış ya da hesap girişe uygun değil.': 'Wrong e-mail or password, or the account cannot sign in.',
  'İşlem tamamlanamadı. Biraz sonra tekrar dene.': 'Something went wrong. Try again in a moment.',
  'E-posta gönderimi tamamlanamadı. Biraz sonra yeniden bağlantı iste.': 'The e-mail could not be sent. Request a new link in a moment.',
  'Sunucu meşgul. Biraz sonra tekrar dene.': 'The server is busy. Try again in a moment.',
}
function T(text, vars) {
  let out = LANG === 'en' && Object.hasOwn(EN, text) ? EN[text] : text
  if (vars) out = out.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match))
  return out
}
// Sayfanın yazılı metinleri ve öznitelikleri bir kez çevrilir; boşluklar korunur.
function translatePage() {
  document.documentElement.lang = LANG
  document.querySelectorAll('[data-lang-switch]').forEach(button => {
    const next = LANG === 'en' ? 'tr' : 'en'
    button.textContent = next === 'en' ? 'English' : 'Türkçe'
    button.lang = next
    button.addEventListener('click', () => { try { localStorage.setItem(LANG_KEY, next) } catch { /* saklanamazsa değişmez */ } location.reload() })
  })
  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear() })
  if (LANG !== 'en') return
  document.querySelectorAll('[data-shot]').forEach(img => { img.src = '/collection-app/assets/' + img.dataset.shot + '-en.webp'; img.alt = T(img.alt) })
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) nodes.push(walker.currentNode)
  for (const node of nodes) {
    const key = node.nodeValue.replace(/\s+/g, ' ').trim()
    if (key && Object.hasOwn(EN, key)) node.nodeValue = node.nodeValue.replace(node.nodeValue.trim(), EN[key])
  }
  for (const el of document.querySelectorAll('[aria-label],[placeholder],[title]')) {
    for (const name of ['aria-label', 'placeholder', 'title']) {
      const value = el.getAttribute(name)
      if (value && Object.hasOwn(EN, value)) el.setAttribute(name, EN[value])
    }
  }
  const description = document.querySelector('meta[name=description]')
  if (description) description.content = T(description.content)
}
translatePage()

// "Bu alanı doldurun" gibi kutuları tarayıcı kendi dilinde yazar; burada sitenin diline çevrilir (src/i18n/validation.js ile aynı kural).
const markedFields = new Set()
const clearField = el => { if (markedFields.delete(el)) el.setCustomValidity('') }
document.addEventListener('invalid', event => {
  const el = event.target, v = el.validity
  if (v.customError) return
  el.setCustomValidity(v.valueMissing ? T('Bu alanı doldur.') : v.typeMismatch ? T('Geçerli bir e-posta adresi gir.') : v.tooShort ? T('En az {n} karakter yaz.', { n: el.minLength }) : T('Geçerli bir değer gir.'))
  markedFields.add(el)
}, true)
for (const type of ['input', 'change']) document.addEventListener(type, event => clearField(event.target), true)
document.addEventListener('click', event => { if (event.target.closest?.('button')) [...markedFields].forEach(clearField) }, true)

const message = document.getElementById('message')
const VIEWS = { giris: 'login', kayit: 'register', sifre: 'request', gizlilik: 'policy' }
const TEXT = {
  login: [T('Tekrar hoş geldin'), '', T('Hesabın yok mu?'), T('Kayıt ol'), '#kayit'],
  register: [T('Hesap oluştur'), '', T('Zaten hesabın var mı?'), T('Giriş yap'), '#giris'],
  request: [T('Şifreni sıfırla'), T('Hesabının e-posta adresini yaz. Şifreni yenilemen için bir bağlantı gönderelim.'), '', T('Girişe dön'), '#giris'],
}
let token = '', kind = '', pendingEmail = '', unverifiedEmail = '', lastActive = ''
let view = viewFromHash()

const loginVerify = document.getElementById('login-verify')
const loginResend = document.getElementById('login-resend')
const EYE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="3"/></svg>'
const EYE_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a15.6 15.6 0 0 1-3 3.5M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>'
const CIRCLE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>'

function viewFromHash() {
  const hash = location.hash.slice(1)
  return VIEWS[hash] || (hash && !/^(verify|reset)=/.test(hash) ? 'login' : 'landing')
}
function say(text, error = false) {
  // Sunucudan gelen Türkçe mesajlar da burada seçili dile çevrilir.
  message.textContent = T(text)
  message.classList.toggle('is-error', error)
}
function setLoginVerify(email) {
  unverifiedEmail = (email || '').trim()
  loginVerify.hidden = !unverifiedEmail
}
function resetPasswordToggles(root = document) {
  root.querySelectorAll('[data-toggle-password]').forEach(button => {
    const input = button.previousElementSibling
    input.type = 'password'
    button.innerHTML = EYE
    button.setAttribute('aria-label', T('Şifreyi göster'))
  })
}
// Gizlilik politikası: uygulamadakiyle aynı metin ve aynı biçim (src/components/PrivacyContent.jsx). İngilizcesi yoksa Türkçesi gösterilir.
let policyLoaded = false
async function loadPolicy() {
  if (policyLoaded) return
  policyLoaded = true
  const box = document.getElementById('policy-body')
  const line = (tag, text) => { const el = document.createElement(tag); el.textContent = text; return el }
  box.replaceChildren(line('p', T('Yükleniyor…')))
  try {
    const response = await fetch('/api/collection/content/privacy')
    if (!response.ok) throw new Error('policy')
    const { policy } = await response.json()
    const english = LANG === 'en' && Boolean(policy?.body_en?.trim()), text = english ? policy.body_en : policy?.body
    box.lang = english ? 'en' : 'tr'
    if (!text?.trim()) { box.lang = LANG; box.replaceChildren(line('p', T('Henüz metin yayımlanmadı.'))); return }
    box.replaceChildren(...text.split(/\n\s*\n/).map(part => {
      if (part.startsWith('## ')) return line('h2', part.slice(3))
      const p = document.createElement('p')
      for (const piece of part.split(/([\w.+-]+@[\w.-]+\.[a-zA-Z]{2,})/g)) {
        if (/^[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}$/.test(piece)) { const a = line('a', piece); a.href = 'mailto:' + piece; p.append(a) } else p.append(piece)
      }
      return p
    }))
  } catch { policyLoaded = false; box.replaceChildren(line('p', T('Metin yüklenemedi. Sayfayı yenileyip tekrar dene.'))) }
}
function render() {
  const active = token ? 'action' : pendingEmail ? 'pending' : view
  if (active !== lastActive) { resetPasswordToggles(); lastActive = active }
  if (active !== 'login') setLoginVerify('')
  document.getElementById('landing').hidden = active !== 'landing'
  document.getElementById('policy').hidden = active !== 'policy'
  document.getElementById('auth').hidden = active === 'landing' || active === 'policy'
  if (active === 'policy') loadPolicy()
  for (const name of ['login', 'register', 'request', 'pending', 'action']) {
    document.getElementById(name + '-panel').hidden = active !== name
  }
  document.getElementById('auth-tabs').hidden = !['login', 'register'].includes(active)
  document.querySelectorAll('[data-tab]').forEach(tab => {
    if (tab.dataset.tab === active) tab.setAttribute('aria-current', 'page')
    else tab.removeAttribute('aria-current')
  })
  const isVerify = kind === 'verify'
  if (active === 'action') {
    document.querySelector('[data-action-password-label]').textContent = isVerify ? T('Şifre') : T('Yeni şifre')
    document.querySelector('[data-action-confirm-label]').textContent = isVerify ? T('Şifre tekrar') : T('Yeni şifre tekrar')
    document.getElementById('action-submit').textContent = isVerify ? T('E-postamı doğrula') : T('Şifremi güncelle')
  }
  const [title, intro, switchText, switchLink, switchHref] = active === 'action'
    ? [
        isVerify ? T('E-postanı doğrula') : T('Yeni şifre belirle'),
        isVerify ? T('Hesabının güvenliği için kullanacağın şifreyi doğrulayarak kaydını tamamla.') : T('Hesabın için yeni bir şifre belirle.'),
        '',
        T('Girişe dön'),
        '#giris',
      ]
    : active === 'pending'
      ? [T('E-postanı doğrula'), T('{email} adresine gönderdiğimiz bağlantıyı aç. Doğruladıktan sonra koleksiyonuna geçebilirsin.', { email: pendingEmail }), '', '', '']
      : TEXT[active] || TEXT.login
  document.getElementById('auth-title').textContent = title
  const introLine = document.getElementById('auth-intro')
  introLine.textContent = intro
  introLine.hidden = !intro
  const switchLine = document.getElementById('auth-switch')
  switchLine.replaceChildren()
  if (switchText) switchLine.append(switchText + ' ')
  if (switchLink) {
    const link = document.createElement('a')
    link.href = switchHref; link.textContent = switchLink
    switchLine.append(link)
  }
  switchLine.hidden = !switchLink
  document.title = active === 'landing' ? T('Koleksiyonum: kitap, film, dizi ve müzik koleksiyonun') : (active === 'policy' ? T('Gizlilik politikası') : title) + ' · Koleksiyonum'
}
// Uygulama yalnızca e-postası doğrulanmış hesabın verisini açar. Doğrulanmamış bir oturumla
// uygulamaya geçilirse uygulama "Giriş yap" der, bu sayfa da geri yollar; döngü olmasın diye burada durulur.
async function refresh(afterLogin = false) {
  const response = await fetch('/auth/session')
  if (response.ok) {
    const { user } = await response.json()
    if (user.email_verified) { if (!token) location[afterLogin ? 'assign' : 'replace']('/collection-app/' + (view === 'policy' ? '#gizlilik-politikasi' : '')); return }
    pendingEmail = user.email
    render()
  } else if (response.status !== 401) say(T('Oturum kontrol edilemedi.'), true)
  else if (afterLogin) say(T('Giriş tamamlanamadı. Tekrar dene.'), true)
}
// E-posta gönderen isteklere seçili dil eklenir; e-posta o dilde gider.
const MAIL_PATHS = ['register', 'request-verification', 'forgot-password']
async function post(path, data) {
  const body = MAIL_PATHS.includes(path) && LANG === 'en' ? { ...data, lang: 'en' } : data
  const response = await fetch('/auth/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  let result = {}
  try { result = await response.json() } catch { /* Non-JSON error response falls back to generic message. */ }
  if (!response.ok) {
    const err = new Error(result?.error || T('İşlem tamamlanamadı.'))
    err.code = result?.code || ''
    throw err
  }
  return result
}
async function run(action, { button = null, busyText = '', keepVerify = false } = {}) {
  const prevText = button ? button.textContent : ''
  document.querySelectorAll('button').forEach(item => { item.disabled = true })
  if (button) {
    if (busyText) button.textContent = busyText
    button.setAttribute('aria-busy', 'true')
  }
  if (!keepVerify) setLoginVerify('')
  say('')
  try { await action() } catch (error) { say(error.message, true) }
  finally {
    if (button) {
      button.textContent = prevText
      button.removeAttribute('aria-busy')
    }
    document.querySelectorAll('button').forEach(item => { item.disabled = false })
  }
}
function show(next) {
  view = next
  history.replaceState(null, '', next === 'landing' ? location.pathname : '#' + Object.keys(VIEWS).find(key => VIEWS[key] === next))
  render()
}
// Kullanıcı adı kuralları eski sistemle aynı: 3–30 karakter, harfle başlar; a–z, 0–9, _ ve . içerir.
// Büyük harf küçültülür; "Feyza" ile "feyza" aynı addır ve bir kez alınabilir.
const USERNAME = /^[a-z][a-z0-9_.]{2,29}$/
const USERNAME_RULE = T('3–30 karakter. Harfle başlar; a–z, 0–9, alt çizgi (_) ve nokta (.) kullanılabilir. Boşluk içeremez.')
const usernameInput = document.querySelector('#register input[name=username]')
const usernameNote = document.getElementById('username-note')
let usernameState = '', usernameTimer = 0, usernameAsked = ''
function note(state, text) {
  usernameState = state
  usernameNote.hidden = !text
  usernameNote.className = 'field-note' + (state === 'taken' || state === 'invalid' ? ' is-error' : state === 'ok' ? ' is-ok' : '')
  usernameNote.innerHTML = state === 'ok' ? CHECK : ''
  usernameNote.append(text)
  usernameInput.setCustomValidity(state === 'taken' ? T('Bu kullanıcı adı alınmış.') : state === 'invalid' ? USERNAME_RULE : '')
}
async function checkUsername(value) {
  usernameAsked = value
  try {
    const response = await fetch('/api/collection/username', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: value }) })
    if (!response.ok) throw new Error()
    const { available } = await response.json()
    if (usernameAsked !== value) return
    note(available ? 'ok' : 'taken', available ? T('Bu kullanıcı adı kullanılabilir.') : T('Bu kullanıcı adı alınmış. Başka bir ad dene.'))
  } catch { if (usernameAsked === value) note('', '') }
}
usernameInput.addEventListener('input', () => {
  const start = usernameInput.selectionStart
  const value = usernameInput.value.replace(/[A-Z]/g, c => c.toLowerCase())
  if (value !== usernameInput.value) { usernameInput.value = value; usernameInput.setSelectionRange(start, start) }
  clearTimeout(usernameTimer); usernameAsked = ''
  if (!value) return note('', '')
  if (!USERNAME.test(value)) return note('invalid', USERNAME_RULE)
  note('checking', T('Kontrol ediliyor…'))
  usernameTimer = setTimeout(() => checkUsername(value), 400)
})
const PASSWORD_RULES = [
  { label: T('En az 8 karakter'), test: value => Array.from(value).length >= 8 },
  { label: T('En az bir büyük harf (A–Z)'), test: value => /[A-Z]/.test(value) },
  { label: T('En az bir küçük harf (a–z)'), test: value => /[a-z]/.test(value) },
  { label: T('En az bir rakam (0–9)'), test: value => /[0-9]/.test(value) },
  { label: T('En az bir sembol (!@#$…)'), test: value => /[^\p{L}\p{N}\s]/u.test(value) },
]
function strongPassword(value) {
  return PASSWORD_RULES.every(rule => rule.test(value))
}
const PASSWORD_RULE = T('Şifre en az 8 karakter olmalı; büyük harf, küçük harf, rakam ve sembol içermeli.')
const passwordControls = new Map()
const confirmControls = new Map()
document.querySelectorAll('[data-password-rules]').forEach(list => {
  const form = list.closest('form')
  const input = list.parentElement.querySelector('input[name=password]')
  let forced = false
  function renderRules(value) {
    list.replaceChildren(...PASSWORD_RULES.map(rule => {
      const met = rule.test(value)
      const item = document.createElement('li')
      if (met) item.className = 'is-met'
      item.innerHTML = met ? CHECK : CIRCLE
      const sr = document.createElement('span')
      sr.className = 'sr-only'
      sr.textContent = met ? T(' — sağlandı') : T(' — henüz sağlanmadı')
      item.append(rule.label, sr)
      return item
    }))
  }
  function sync(forceShow = false) {
    if (forceShow) forced = true
    renderRules(input.value)
    list.hidden = !forced && document.activeElement !== input && !input.value
  }
  renderRules('')
  input.addEventListener('focus', () => sync())
  input.addEventListener('blur', () => sync())
  input.addEventListener('input', () => sync())
  form.addEventListener('reset', () => {
    forced = false
    queueMicrotask(() => {
      resetPasswordToggles(form)
      renderRules(input.value)
      list.hidden = true
    })
  })
  passwordControls.set(form, sync)
})
document.querySelectorAll('[data-confirm-note]').forEach(noteEl => {
  const form = noteEl.closest('form')
  const password = form.querySelector('input[name=password]')
  const confirm = form.querySelector('input[name=password_confirmation]')
  let touched = false
  function sync(forceTouched = false) {
    if (forceTouched) touched = true
    const mismatch = confirm.value.length > 0 && confirm.value !== password.value && (touched || !password.value.startsWith(confirm.value))
    noteEl.hidden = !mismatch
    if (mismatch) confirm.setAttribute('aria-invalid', 'true')
    else confirm.removeAttribute('aria-invalid')
  }
  confirm.addEventListener('blur', () => { if (confirm.value.length > 0) touched = true; sync() })
  confirm.addEventListener('input', () => sync())
  password.addEventListener('input', () => sync())
  form.addEventListener('reset', () => {
    touched = false
    queueMicrotask(() => sync())
  })
  confirmControls.set(form, sync)
})
for (const id of ['register', 'login']) document.getElementById(id).addEventListener('submit', event => {
  event.preventDefault()
  const form = event.currentTarget, data = Object.fromEntries(new FormData(form))
  const submitter = form.querySelector('button[type="submit"]')
  if (id === 'register') {
    data.username = data.username.replace(/[A-Z]/g, c => c.toLowerCase())
    if (!USERNAME.test(data.username)) { say(USERNAME_RULE, true); usernameInput.focus(); return }
    if (usernameState === 'taken') { say(T('Bu kullanıcı adı alınmış. Başka bir kullanıcı adı seç.'), true); usernameInput.focus(); return }
    if (!strongPassword(data.password)) { passwordControls.get(form)?.(true); say(PASSWORD_RULE, true); form.password.focus(); return }
    if (data.password !== data.password_confirmation) { confirmControls.get(form)?.(true); say(T('Şifreler aynı olmalı.'), true); form.password_confirmation.focus(); return }
  }
  run(async () => {
    try { await post(id, data) } catch (error) {
      // Aynı anda başka biri aynı adı aldıysa sunucu söyler; uyarı alanın altında da görünsün.
      if (id === 'register' && /kullanıcı adı alınmış/.test(error.message)) note('taken', T('Bu kullanıcı adı alınmış. Başka bir ad dene.'))
      if (id === 'login' && error.code === 'unverified_or_disabled') setLoginVerify(data.email)
      throw error
    }
    const registeredEmail = id === 'register' ? data.email.trim() : ''
    form.reset()
    if (id === 'login') { await refresh(true); return }
    note('', '')
    // Kayıttan sonra her zaman giriş ekranı gelir. Yerel geliştirmede kayıt oturum da açar; o oturum kapatılır.
    await fetch('/auth/logout', { method: 'POST' }).catch(() => {})
    show('login')
    document.querySelector('#login input[name=email]').value = registeredEmail
    setLoginVerify(registeredEmail)
    say(T('Doğrulama bağlantısını e-posta kutunda kontrol et. Gerekiyorsa spam klasörüne de bak.'))
  }, { button: submitter, busyText: id === 'login' ? T('Giriş yapılıyor…') : T('Kayıt olunuyor…') })
})
loginResend.addEventListener('click', () => {
  const emailInput = document.querySelector('#login input[name=email]')
  if (!emailInput.value.trim() && unverifiedEmail) emailInput.value = unverifiedEmail
  if (!emailInput.checkValidity()) { emailInput.reportValidity(); return }
  const email = emailInput.value.trim()
  run(async () => {
    await post('request-verification', { email })
    say(T('Doğrulama bağlantısı tekrar gönderildi. Gelen kutunu ve spam klasörünü kontrol et.'))
  }, { button: loginResend, busyText: T('Gönderiliyor…'), keepVerify: true })
})
document.getElementById('request-link').addEventListener('submit', event => {
  event.preventDefault()
  const form = event.currentTarget
  const submitter = event.submitter || form.querySelector('button[value="forgot-password"]')
  const action = submitter.value
  if (!form.email.checkValidity()) { form.email.reportValidity(); return }
  const data = Object.fromEntries(new FormData(form))
  run(async () => { const result = await post(action, data); say(result.message) }, { button: submitter, busyText: T('Gönderiliyor…') })
})
document.getElementById('action-form').addEventListener('submit', event => {
  event.preventDefault()
  const form = event.currentTarget, data = Object.fromEntries(new FormData(form))
  const isVerify = kind === 'verify'
  const submitter = document.getElementById('action-submit')
  if (!strongPassword(data.password)) { passwordControls.get(form)?.(true); say(PASSWORD_RULE, true); form.password.focus(); return }
  if (data.password !== data.password_confirmation) { confirmControls.get(form)?.(true); say(T('Şifreler aynı olmalı.'), true); form.password_confirmation.focus(); return }
  run(async () => {
    if (!token) throw new Error(T('E-postadaki bağlantıyı yeniden aç.'))
    await post(isVerify ? 'verify-email' : 'reset-password', { ...data, token })
    token = ''; form.reset(); show('login')
    say(isVerify ? T('E-posta adresin doğrulandı. Şifrenle giriş yapabilirsin.') : T('Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.'))
  }, { button: submitter, busyText: isVerify ? T('Doğrulanıyor…') : T('Kaydediliyor…') })
})
document.getElementById('resend').addEventListener('click', event => {
  run(async () => { const result = await post('request-verification', { email: pendingEmail }); say(result.message) }, { button: event.currentTarget, busyText: T('Gönderiliyor…') })
})
document.getElementById('logout').addEventListener('click', event => {
  run(async () => {
    const response = await fetch('/auth/logout', { method: 'POST' })
    if (!response.ok) throw new Error(T('Çıkış yapılamadı. Tekrar dene.'))
    pendingEmail = ''; show('login')
  }, { button: event.currentTarget, busyText: T('Çıkış yapılıyor…') })
})
document.querySelectorAll('[data-toggle-password]').forEach(button => {
  const input = button.previousElementSibling
  button.innerHTML = EYE
  button.addEventListener('click', () => {
    const visible = input.type === 'password'
    input.type = visible ? 'text' : 'password'
    button.innerHTML = visible ? EYE_OFF : EYE
    button.setAttribute('aria-label', visible ? T('Şifreyi gizle') : T('Şifreyi göster'))
  })
})
function readLink() {
  const params = new URLSearchParams(location.hash.slice(1))
  kind = params.has('verify') ? 'verify' : params.has('reset') ? 'reset' : ''
  const value = params.get(kind)
  if (!kind) return false
  history.replaceState(null, '', location.pathname)
  if (!/^[a-f0-9]{64}$/.test(value || '')) { view = 'login'; render(); say(T('Bağlantı geçersiz.'), true); return true }
  token = value
  document.getElementById('action-form').reset()
  say('')
  render()
  return true
}
window.addEventListener('hashchange', () => {
  if (readLink()) return
  view = viewFromHash()
  say('')
  render()
  if (view === 'landing') window.scrollTo(0, 0)
  else document.querySelector('#' + view + '-panel input')?.focus()
})
if (!readLink()) render()
refresh().catch(() => say(T('Sunucuya ulaşılamadı.'), true))
