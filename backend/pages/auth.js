// Karşılama + giriş sayfası. Adresin sonundaki bölüm hangi ekranın görüneceğini seçer:
// (boş) karşılama, #giris giriş, #kayit kayıt, #sifre bağlantı isteme. E-postadaki bağlantılar #verify= / #reset= ile gelir.
const message = document.getElementById('message')
const VIEWS = { giris: 'login', kayit: 'register', sifre: 'request' }
const TEXT = {
  login: ['Tekrar hoş geldin', '', 'Hesabın yok mu?', 'Kayıt ol', '#kayit'],
  register: ['Hesap oluştur', '', 'Zaten hesabın var mı?', 'Giriş yap', '#giris'],
  request: ['Şifreni sıfırla', 'Hesabının e-posta adresini yaz. Şifreni yenilemen için bir bağlantı gönderelim.', '', 'Girişe dön', '#giris'],
}
let token = '', kind = '', pendingEmail = ''
let view = viewFromHash()

function viewFromHash() {
  const hash = location.hash.slice(1)
  return VIEWS[hash] || (hash && !/^(verify|reset)=/.test(hash) ? 'login' : 'landing')
}
function say(text, error = false) {
  message.textContent = text
  message.classList.toggle('is-error', error)
}
function render() {
  const active = token ? 'action' : pendingEmail ? 'pending' : view
  document.getElementById('landing').hidden = active !== 'landing'
  document.getElementById('auth').hidden = active === 'landing'
  for (const name of ['login', 'register', 'request', 'pending', 'action']) {
    document.getElementById(name + '-panel').hidden = active !== name
  }
  document.getElementById('auth-tabs').hidden = !['login', 'register'].includes(active)
  document.querySelectorAll('[data-tab]').forEach(tab => {
    if (tab.dataset.tab === active) tab.setAttribute('aria-current', 'page')
    else tab.removeAttribute('aria-current')
  })
  const [title, intro, switchText, switchLink, switchHref] = active === 'action'
    ? [kind === 'verify' ? 'E-postanı doğrula' : 'Şifreni sıfırla', 'Hesabının şifresini belirle.', '', 'Girişe dön', '#giris']
    : active === 'pending'
      ? ['E-postanı doğrula', pendingEmail + ' adresine gönderdiğimiz bağlantıyı aç. Doğruladıktan sonra koleksiyonuna geçebilirsin.', '', '', '']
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
  document.title = active === 'landing' ? 'Koleksiyonum' : title + ' · Koleksiyonum'
}
// Uygulama yalnızca e-postası doğrulanmış hesabın verisini açar. Doğrulanmamış bir oturumla
// uygulamaya geçilirse uygulama "Giriş yap" der, bu sayfa da geri yollar; döngü olmasın diye burada durulur.
async function refresh(afterLogin = false) {
  const response = await fetch('/auth/session')
  if (response.ok) {
    const { user } = await response.json()
    if (user.email_verified) { if (!token) location[afterLogin ? 'assign' : 'replace']('/collection-app/'); return }
    pendingEmail = user.email
    render()
  } else if (response.status !== 401) say('Oturum kontrol edilemedi.', true)
  else if (afterLogin) say('Giriş tamamlanamadı. Tekrar dene.', true)
}
async function post(path, data) {
  const response = await fetch('/auth/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'İşlem tamamlanamadı.')
  return result
}
async function run(action) {
  document.querySelectorAll('button').forEach(button => { button.disabled = true })
  say('')
  try { await action() } catch (error) { say(error.message, true) }
  finally { document.querySelectorAll('button').forEach(button => { button.disabled = false }) }
}
function show(next) {
  view = next
  history.replaceState(null, '', next === 'landing' ? location.pathname : '#' + Object.keys(VIEWS).find(key => VIEWS[key] === next))
  render()
}
// Kullanıcı adı kuralları eski sistemle aynı: 3–30 karakter, harfle başlar; a–z, 0–9, _ ve . içerir.
// Büyük harf küçültülür; "Feyza" ile "feyza" aynı addır ve bir kez alınabilir.
const USERNAME = /^[a-z][a-z0-9_.]{2,29}$/
const USERNAME_RULE = '3–30 karakter. Harfle başlar; a–z, 0–9, alt çizgi (_) ve nokta (.) kullanılabilir. Boşluk içeremez.'
const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>'
const usernameInput = document.querySelector('#register input[name=username]')
const usernameNote = document.getElementById('username-note')
let usernameState = '', usernameTimer = 0, usernameAsked = ''
function note(state, text) {
  usernameState = state
  usernameNote.hidden = !text
  usernameNote.className = 'field-note' + (state === 'taken' || state === 'invalid' ? ' is-error' : state === 'ok' ? ' is-ok' : '')
  usernameNote.innerHTML = state === 'ok' ? CHECK : ''
  usernameNote.append(text)
  usernameInput.setCustomValidity(state === 'taken' ? 'Bu kullanıcı adı alınmış.' : state === 'invalid' ? USERNAME_RULE : '')
}
async function checkUsername(value) {
  usernameAsked = value
  try {
    const response = await fetch('/api/collection/username', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: value }) })
    if (!response.ok) throw new Error()
    const { available } = await response.json()
    if (usernameAsked !== value) return
    note(available ? 'ok' : 'taken', available ? 'Bu kullanıcı adı kullanılabilir.' : 'Bu kullanıcı adı alınmış. Başka bir ad dene.')
  } catch { if (usernameAsked === value) note('', '') }
}
usernameInput.addEventListener('input', () => {
  const start = usernameInput.selectionStart
  const value = usernameInput.value.replace(/[A-Z]/g, c => c.toLowerCase())
  if (value !== usernameInput.value) { usernameInput.value = value; usernameInput.setSelectionRange(start, start) }
  clearTimeout(usernameTimer); usernameAsked = ''
  if (!value) return note('', '')
  if (!USERNAME.test(value)) return note('invalid', USERNAME_RULE)
  note('checking', 'Kontrol ediliyor…')
  usernameTimer = setTimeout(() => checkUsername(value), 400)
})
// Şifre kuralı yalnızca şifre kutusuna basınca ya da içine yazınca görünür.
document.querySelectorAll('[data-password-hint]').forEach(hint => {
  const input = hint.parentElement.querySelector('input[name=password]')
  const sync = () => { hint.hidden = document.activeElement !== input && !input.value }
  input.addEventListener('focus', sync); input.addEventListener('blur', sync); input.addEventListener('input', sync)
})
function strongPassword(value) {
  return value.length >= 8 && /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value) && /[^\p{L}\p{N}\s]/u.test(value)
}
const PASSWORD_RULE = 'Şifre en az 8 karakter olmalı; büyük harf, küçük harf, rakam ve sembol içermeli.'
for (const id of ['register', 'login']) document.getElementById(id).addEventListener('submit', event => {
  event.preventDefault()
  const form = event.currentTarget, data = Object.fromEntries(new FormData(form))
  if (id === 'register') {
    data.username = data.username.replace(/[A-Z]/g, c => c.toLowerCase())
    if (!USERNAME.test(data.username)) { say(USERNAME_RULE, true); usernameInput.focus(); return }
    if (usernameState === 'taken') { say('Bu kullanıcı adı alınmış. Başka bir kullanıcı adı seç.', true); usernameInput.focus(); return }
    if (!strongPassword(data.password)) { say(PASSWORD_RULE, true); form.password.focus(); return }
    if (data.password !== data.password_confirmation) { say('Şifreler aynı olmalı.', true); form.password_confirmation.focus(); return }
  }
  run(async () => {
    try { await post(id, data) } catch (error) {
      // Aynı anda başka biri aynı adı aldıysa sunucu söyler; uyarı alanın altında da görünsün.
      if (id === 'register' && /kullanıcı adı alınmış/.test(error.message)) note('taken', 'Bu kullanıcı adı alınmış. Başka bir ad dene.')
      throw error
    }
    form.reset()
    if (id === 'login') { await refresh(true); return }
    note('', '')
    form.querySelectorAll('[data-password-hint]').forEach(hint => { hint.hidden = true })
    // Kayıttan sonra her zaman giriş ekranı gelir. Yerel geliştirmede kayıt oturum da açar; o oturum kapatılır.
    await fetch('/auth/logout', { method: 'POST' }).catch(() => {})
    show('login')
    say('Doğrulama bağlantısını e-posta kutunda kontrol et. Gerekiyorsa spam klasörüne de bak.')
  })
})
document.getElementById('request-link').addEventListener('submit', event => {
  event.preventDefault()
  const form = event.currentTarget, action = event.submitter.value
  if (!form.email.checkValidity()) { form.email.reportValidity(); return }
  const data = Object.fromEntries(new FormData(form))
  run(async () => { const result = await post(action, data); say(result.message) })
})
document.getElementById('action-form').addEventListener('submit', event => {
  event.preventDefault()
  const form = event.currentTarget, data = Object.fromEntries(new FormData(form))
  if (!strongPassword(data.password)) { say(PASSWORD_RULE, true); form.password.focus(); return }
  if (data.password !== data.password_confirmation) { say('Şifreler aynı olmalı.', true); form.password_confirmation.focus(); return }
  run(async () => {
    if (!token) throw new Error('E-postadaki bağlantıyı yeniden aç.')
    await post(kind === 'verify' ? 'verify-email' : 'reset-password', { ...data, token })
    token = ''; form.reset(); show('login')
    say('İşlem tamamlandı. Belirlediğin şifreyle giriş yapabilirsin.')
  })
})
document.getElementById('resend').addEventListener('click', () => {
  run(async () => { const result = await post('request-verification', { email: pendingEmail }); say(result.message) })
})
document.getElementById('logout').addEventListener('click', () => {
  run(async () => {
    const response = await fetch('/auth/logout', { method: 'POST' })
    if (!response.ok) throw new Error('Çıkış yapılamadı. Tekrar dene.')
    pendingEmail = ''; show('login')
  })
})
const EYE ='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12s4-6 9-6 9 6 9 6-4 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="3"/></svg>'
const EYE_OFF = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a15.6 15.6 0 0 1-3 3.5M6.6 6.6C4.3 8.1 3 12 3 12s4 6 9 6a9 9 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'
document.querySelectorAll('[data-toggle-password]').forEach(button => {
  const input = button.previousElementSibling
  button.innerHTML = EYE
  button.addEventListener('click', () => {
    const visible = input.type === 'password'
    input.type = visible ? 'text' : 'password'
    button.innerHTML = visible ? EYE_OFF : EYE
    button.setAttribute('aria-label', visible ? 'Şifreyi gizle' : 'Şifreyi göster')
  })
})
function readLink() {
  const params = new URLSearchParams(location.hash.slice(1))
  kind = params.has('verify') ? 'verify' : params.has('reset') ? 'reset' : ''
  const value = params.get(kind)
  if (!kind) return false
  history.replaceState(null, '', location.pathname)
  if (!/^[a-f0-9]{64}$/.test(value || '')) { view = 'login'; render(); say('Bağlantı geçersiz.', true); return true }
  token = value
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
refresh().catch(() => say('Sunucuya ulaşılamadı.', true))
