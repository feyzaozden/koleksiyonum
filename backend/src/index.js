import pg from 'pg'
import { createApp } from './app.js'
import { createResendMail } from './resend-mail.js'
import { startLetterSchedule } from './letters.js'
import { startYearSummarySchedule } from './year-summary.js'
import { startAccountCleanup } from './account-cleanup.js'
import { startCatalogMatch } from './catalog-match.js'

for (const name of ['PGHOST', 'PGDATABASE', 'PGUSER', 'PGPASSWORD']) {
  if (!process.env[name]) throw new Error(`Missing configuration: ${name}`)
}
const pool = new pg.Pool({ max: 5, connectionTimeoutMillis: 3000, idleTimeoutMillis: 10000, query_timeout: 3000 })
pool.on('error', () => console.error('Database connection interrupted'))
if (!process.env.AUTH_ORIGIN) throw new Error('Missing configuration: AUTH_ORIGIN')
const realMail = process.env.MAIL_MODE === 'resend' ? createResendMail(pool, {
  origin:process.env.AUTH_ORIGIN, apiKey:process.env.RESEND_API_KEY,
  from:process.env.MAIL_FROM, recipients:process.env.MAIL_TEST_RECIPIENTS,
  allowAllRecipients:process.env.MAIL_ALLOW_ALL_RECIPIENTS === 'true',
  authPath:process.env.AUTH_PAGE_PATH || '/auth-test',
}) : null
if (process.env.MAIL_MODE && !['disabled','resend'].includes(process.env.MAIL_MODE)) throw new Error('Invalid MAIL_MODE')
const app = createApp(pool, { origin: process.env.AUTH_ORIGIN, allowLocalRegistration: process.env.AUTH_LOCAL_REGISTRATION === 'true', realMail, trustProxy: process.env.TRUST_PROXY === 'true', requirePasswordSymbol: true })
app.requestTimeout = 30000
app.headersTimeout = 10000
app.listen(3000, '0.0.0.0', () => console.log('Independent backend listening on port 3000'))
const stopLetters = startLetterSchedule(pool, { mail: realMail, origin: process.env.AUTH_ORIGIN })
const stopYearSummary = startYearSummarySchedule(pool, { mail: realMail, origin: process.env.AUTH_ORIGIN })
const stopCleanup = startAccountCleanup(pool)
const stopCatalogMatch = startCatalogMatch(pool)
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => {
  stopLetters(); stopYearSummary(); stopCleanup(); stopCatalogMatch()
  app.close(async () => { await pool.end(); process.exit(0) })
  setTimeout(() => process.exit(1), 8000).unref()
})
