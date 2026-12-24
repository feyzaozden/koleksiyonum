import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'

const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/

export function createResendMail(pool, { origin, apiKey, from, recipients, allowAllRecipients = false, authPath = '/auth-test', fetchImpl = fetch, sleep = delay }) {
  const url = new URL(origin)
  if (url.protocol !== 'https:' || url.origin !== origin) throw new Error('Mail requires an exact HTTPS origin')
  if (!apiKey || !/^re_[\w-]+$/.test(apiKey)) throw new Error('Invalid RESEND_API_KEY configuration')
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(from || '')) throw new Error('MAIL_FROM must be an email address')
  if (!['/auth','/auth-test'].includes(authPath)) throw new Error('Invalid AUTH_PAGE_PATH')
  const allowed = new Set((recipients || '').split(',').map(value=>value.trim().toLowerCase()).filter(Boolean))
  if ([...allowed].some(email=>!emailPattern.test(email))) throw new Error('Invalid MAIL_TEST_RECIPIENTS')
  if (!allowAllRecipients && !allowed.size) throw new Error('Explicit MAIL_TEST_RECIPIENTS required')
  const allows = email => typeof email === 'string' && emailPattern.test(email) && (allowAllRecipients || allowed.has(email.toLowerCase()))
  return {
    allows,
    async send(email, purpose, lang = 'tr') {
      if (!allows(email)) return
      if (!['verify','reset'].includes(purpose)) throw new Error('Invalid mail purpose')
      const token = randomBytes(32).toString('hex')
      const hash = createHash('sha256').update(token).digest('hex')
      const result = await pool.query('SELECT accounts.create_action_token($1,$2,$3) AS created',[email,purpose,hash])
      if (!result.rows[0]?.created) return
      // İngilizce e-postadaki bağlantı, sayfayı başka bir cihazda açılsa da İngilizce açar.
      const english = lang === 'en'
      const link = `${origin}${authPath}#${purpose}=${token}${english ? '&lang=en' : ''}`
      const verify = purpose === 'verify'
      const subject = english
        ? (verify ? 'Koleksiyonum — verify your e-mail address' : 'Koleksiyonum — reset your password')
        : (verify ? 'Koleksiyonum — e-posta adresini doğrula' : 'Koleksiyonum — şifreni sıfırla')
      const text = english
        ? `${subject}\n\nThis link was requested to ${verify ? 'verify your e-mail address' : 'reset your password'}.\n\n${link}\n\nThe link is valid for ${verify ? '24 hours' : '30 minutes'} and can be used only once.\nIf you did not request this, you can ignore this message.`
        : `${subject}\n\nBu bağlantı ${verify ? 'e-posta adresini doğrulamak' : 'şifreni sıfırlamak'} için istendi.\n\n${link}\n\nBağlantı ${verify ? '24 saat' : '30 dakika'} geçerlidir ve yalnızca bir kez kullanılabilir.\nBu işlemi sen başlatmadıysan bu mesajı yok sayabilirsin.`
      const body = JSON.stringify({ from:`Koleksiyonum <${from}>`, to:[email], subject, text })
      await deliver(body, `auth/${randomUUID()}`, 'E-posta gönderimi tamamlanamadı. Biraz sonra yeniden bağlantı iste.')
    },
    // Aylık mektup gibi tasarımlı e-postalar. headers: List-Unsubscribe gibi ek başlıklar.
    async sendMessage({ to, subject, html, text, headers = {}, idempotencyKey }) {
      if (!allows(to)) return false
      const body = JSON.stringify({ from:`Koleksiyonum <${from}>`, to:[to], subject, html, text, headers })
      await deliver(body, idempotencyKey || `message/${randomUUID()}`, 'E-posta gönderilemedi. Biraz sonra tekrar dene.')
      return true
    },
  }
  async function deliver(body, idempotencyKey, failure) {
      for (let attempt=0; attempt<3; attempt++) {
        let retry = true
        try {
          const response = await fetchImpl('https://api.resend.com/emails', {
            method:'POST', redirect:'error', signal:AbortSignal.timeout(5000),
            headers:{ Authorization:`Bearer ${apiKey}`, 'Content-Type':'application/json', 'Idempotency-Key':idempotencyKey }, body,
          })
          // Provider bodies may contain sensitive data. Never log or return them.
          if (response.ok) { await response.body?.cancel(); return }
          retry = response.status === 429 || response.status >= 500
          await response.body?.cancel()
        } catch { /* Retry transient network/timeout failures with the SAME token and idempotency key. */ }
        if (!retry || attempt === 2) break
        await sleep(500 * (attempt+1))
      }
      throw Object.assign(new Error(failure),{status:503})
  }
}
