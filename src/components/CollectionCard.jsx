// Koleksiyonum kartı: solda kapak, sağda başlık, durum/puan/ilerleme, not kutusu ve beğeni-yorum satırı.
// Kitap, film, dizi ve müzik aynı kartı kullanır; müzikte kapak kare ve üstünde "Dinle" butonu var.
import { Pause, Play } from 'lucide-react'
import { TABS } from '../constants/tabs'
import { formatDate, formatFullDate } from '../utils/format'
import { progressPercent, progressSummary } from '../utils/progress'
import { ItemCover, Rating, StatusBadge } from './ui'
import ItemNote from './ItemNote'
import ItemProgress from './ItemProgress'
import ItemMenu from '../independent/ItemMenu'
import ItemEngagement from '../independent/ItemEngagement'
import { MusicCover } from '../independent/MusicSearch'
import { locale, t } from '../i18n/index.js'

// Karttaki her tarih ne olduğunu söyler: "İzlendi 19 Kas 2026", "Başladı 2 Ara 2026", "Eklendi 3 dakika önce".
// Göreli kelimeler etiketten sonra küçük harfle yazılır ("Eklendi az önce").
function LabeledDate({ label, value }) {
  if (!value) return null
  const formatted = formatDate(value)
  const date = [t('Bugün'), t('Az önce'), t('Dün')].includes(formatted) ? formatted.toLocaleLowerCase(locale) : formatted
  return <span className="item-date">{label} <time dateTime={value} title={formatFullDate(value)}>{date}</time></span>
}

function itemDates(item, sort) {
  const dates = []
  if (item.category !== 'muzik') {
    const done = TABS[item.category]?.statusLabels?.bitti || t('Bitti')
    if (item.start_date && item.start_date !== item.end_date) dates.push({ key: 'start', label: t('Başladı'), value: item.start_date })
    if (item.end_date) dates.push({ key: 'end', label: done, value: item.end_date })
  }
  // Eklenme tarihi, yapılma tarihi yoksa ya da liste eklenme sırasına göre dizildiyse görünür.
  if (item.added_at && (!dates.length || sort === 'added_newest' || sort === 'added_oldest')) dates.push({ key: 'added', label: t('Eklendi'), value: item.added_at })
  return dates
}

export default function CollectionCard({ item, engagement, menu, onProgress, onPlay, playing = false, sort = '' }) {
  const music = item.category === 'muzik'
  const summary = progressSummary(item)
  const percent = item.status === 'bitti' ? null : progressPercent(item)
  const dates = itemDates(item, sort)
  const hasFacts = TABS[item.category]?.statusLabels?.[item.status] || item.rating != null || summary
  return <article className={'item-card' + (music ? ' is-music' : '')} data-type={TABS[item.category]?.type} data-item-id={item.id}>
    <div className="item-card-media">
      {music && (item.youtube_id || item.music_release_id) ? <MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id} /> : <ItemCover item={item} className={music ? 'item-card-cover is-square' : 'item-card-cover'} alt={t('{title} kapağı', { title: item.title })} />}
      {onPlay && <button type="button" className="item-play" aria-label={(playing ? t('Çalıyor: ') : t('Dinle: ')) + item.title} onClick={onPlay}>
        {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
      </button>}
    </div>
    <div className="item-body">
      <div className="item-head">
        <div className="item-heading">
          <h3 className="item-title" title={item.title}>{item.title}</h3>
          {item.creator && <p className="item-meta">{item.creator}</p>}
        </div>
        {menu && <ItemMenu item={item} {...menu} />}
      </div>
      {hasFacts && <div className="item-facts">
        <StatusBadge category={item.category} status={item.status} />
        <Rating value={item.rating} />
        {summary && <span className="item-meter">
          {percent != null && <span className="item-meter-bar" aria-hidden="true"><span style={{ width: percent + '%' }} /></span>}
          {summary}
        </span>}
      </div>}
      {dates.length > 0 && <p className="item-dates">{dates.map(date => <LabeledDate key={date.key} label={date.label} value={date.value} />)}</p>}
      {item.note && <ItemNote note={item.note} title={item.title} spoiler={item.note_spoiler} own={Boolean(menu)} />}
      <div className="item-footer">
        {engagement && <ItemEngagement itemId={item.id} summary={engagement.values[item.id]} error={engagement.error} onRetry={engagement.reload} item={item} wordy />}
        {onProgress && !music && <ItemProgress item={item} isOwner bar={false} onSave={onProgress} />}
      </div>
    </div>
  </article>
}
