// Karşılama + giriş sayfası. Adresin sonundaki bölüm hangi ekranın görüneceğini seçer:
// (boş) karşılama, #giris giriş, #kayit kayıt, #sifre bağlantı isteme. E-postadaki bağlantılar #verify= / #reset= ile gelir.
const message = document.getElementById('message')
const VIEWS = { giris: 'login', kayit: 'register', sifre: 'request' }
const TEXT = {
  login: ['Tekrar hoş geldin', 'Koleksiyonuna devam etmek için giriş yap.', 'Hesabın yok mu?', 'Kayıt ol', '#kayit'],
  register: ['Hesap oluştur', 'Birkaç bilgiyle koleksiyonunu hemen başlat.', 'Zaten hesabın var mı?', 'Giriş yap', '#giris'],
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
  document.getElementById('auth-intro').textContent = intro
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
for (const id of ['register', 'login']) document.getElementById(id).addEventListener('submit', event => {
  event.preventDefault()
  const form = event.currentTarget, data = Object.fromEntries(new FormData(form))
  if (id === 'register') data.username = data.username.replace(/[A-Z]/g, c => c.toLowerCase())
  run(async () => {
    await post(id, data); form.reset()
    if (id === 'login') { await refresh(true); return }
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
