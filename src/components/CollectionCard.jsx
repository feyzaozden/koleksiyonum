// Koleksiyonum kartı: solda kapak, sağda başlık, durum/puan/ilerleme, not kutusu ve beğeni-yorum satırı.
// Kitap, film, dizi ve müzik aynı kartı kullanır; müzikte kapak kare ve üstünde "Dinle" butonu var.
import { Pause, Play } from 'lucide-react'
import { TABS } from '../constants/tabs'
import { progressPercent, progressSummary } from '../utils/progress'
import { DateText, ItemCover, Rating, StatusBadge } from './ui'
import ItemNote from './ItemNote'
import ItemProgress from './ItemProgress'
import ItemMenu from '../independent/ItemMenu'
import ItemEngagement from '../independent/ItemEngagement'
import { MusicCover } from '../independent/MusicSearch'
import { t } from '../i18n/index.js'

export default function CollectionCard({ item, engagement, menu, onProgress, onPlay, playing = false }) {
  const music = item.category === 'muzik'
  const summary = progressSummary(item)
  const percent = item.status === 'bitti' ? null : progressPercent(item)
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
          <p className="item-meta">{item.creator}{item.creator && item.added_at && ' · '}<DateText value={item.added_at} /></p>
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
      {item.note && <ItemNote note={item.note} title={item.title} />}
      <div className="item-footer">
        {engagement && <ItemEngagement itemId={item.id} summary={engagement.values[item.id]} error={engagement.error} onRetry={engagement.reload} item={item} wordy />}
        {onProgress && !music && <ItemProgress item={item} isOwner bar={false} onSave={onProgress} />}
      </div>
    </div>
  </article>
}
