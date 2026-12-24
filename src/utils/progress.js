import { t } from '../i18n/index.js'
export function progressError(p, category) {
  for (const key of ['position', 'total', 'season', 'seasons']) {
    if (p[key] != null && (!Number.isInteger(p[key]) || p[key] < (key === 'position' && category !== 'dizi' ? 0 : 1) || p[key] > 1000000)) return t('Geçerli, pozitif tam sayılar gir (en fazla 1000000).')
  }
  for (const [season, total] of Object.entries(p.episodes || {})) {
    if (!/^[1-9]\d*$/.test(season) || Number(season) > 1000000 || !Number.isInteger(total) || total < 1 || total > 1000000) return t('Sezon bölüm sayısı geçerli olmalı.')
    if (p.seasons && Number(season) > p.seasons) return t('Toplam sezon, kayıtlı sezonlardan küçük olamaz.')
  }
  if (category === 'dizi') {
    if ((p.season == null) !== (p.position == null)) return t('Sezon ve bölümü birlikte gir.')
    if (p.seasons && p.season > p.seasons) return t('Bulunduğun sezon toplam sezonu aşamaz.')
    if (p.episodes?.[p.season] && p.position > p.episodes[p.season]) return t('Bulunduğun bölüm sezonun bölüm sayısını aşamaz.')
  } else if (p.total != null && p.position > p.total) return t('İlerleme toplam değeri aşamaz.')
  return ''
}

export function progressText(item) {
  const p = item.progress || {}
  if (p.position == null) return t('İlerleme henüz girilmedi')
  if (item.category === 'dizi') return t('Sezon {season} · Bölüm {episode}', { season: p.season + (p.seasons ? '/' + p.seasons : ''), episode: p.position + (p.episodes?.[p.season] ? '/' + p.episodes[p.season] : '') }) + (item.status === 'bitti' ? t(' · Tamamlandı') : t(' · Bu bölümdeyim'))
  const unit = item.category === 'kitap' ? t('sayfa') : t('dakika')
  return `${p.position}${p.total ? ' / ' + p.total : ''} ${unit}`
}

export function progressPatch(item, progress) {
  const error = progressError(progress, item.category)
  if (error) throw new Error(error)
  return { progress, ...(item.status === 'bekliyor' && progress.position != null ? { status: 'devam' } : {}) }
}

// Kartlarda görünen kısa özet: "1. sezon · 2. bölüm", "128 / 320 sayfa", "45. dakika". İlerleme yoksa boş.
export function progressSummary(item) {
  const p = item.progress || {}
  if (p.position == null || item.category === 'muzik') return ''
  if (item.category === 'film' && item.status === 'bitti') return ''
  if (item.category === 'dizi') return t('{season}. sezon · {episode}. bölüm', { season: p.season || 1, episode: p.position })
  if (item.category === 'kitap') return t('{pages} sayfa', { pages: p.position + (p.total ? ' / ' + p.total : '') })
  return t('{minute}. dakika', { minute: p.position })
}

// İlerleme çubuğu için yüzde: kitap/film konum ÷ toplam, dizi sezon ÷ toplam sezon. Hesaplanamıyorsa null.
export function progressPercent(item) {
  const p = item.progress || {}
  if (item.category === 'dizi') return p.seasons && p.season ? Math.min(100, Math.round(p.season / p.seasons * 100)) : null
  return p.total && p.position != null ? Math.min(100, Math.round(p.position / p.total * 100)) : null
}
