import { request } from '../independent/client.js'

export const readYearSummary = (op, signal) => request('/api/collection/year-summary/' + op, signal)
export async function writeYearSummary(op) {
  const result = await request('/api/collection/year-summary/' + op, undefined, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  // Zil sayacı yeniden sayılsın: özet açılınca bildirimi de okunmuş olur.
  window.dispatchEvent(new Event('independent-content-changed'))
  return result
}

// Zil, profil kartı ve e-postadaki bağlantı özeti bu olayla açar.
export const OPEN_EVENT = 'open-year-summary'
export const openYearSummary = (options = {}) => window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: options }))

// Özet müziği: yönetici Profilim'den yükler; her sitenin (test, canlı) kendi veritabanında durur.
const MUSIC = '/api/collection/year-summary/music'
export const hasYearSummaryMusic = async signal => (await fetch(MUSIC, { method: 'HEAD', credentials: 'same-origin', cache: 'no-store', signal })).ok
export const uploadYearSummaryMusic = file => request(MUSIC, undefined, { method: 'PUT', headers: { 'Content-Type': 'audio/mpeg' }, body: file })
