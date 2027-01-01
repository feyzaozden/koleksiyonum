// Ana Sayfa: son eklenen 5 içeriğin kaydırmalı kartı, favoriler, aylık etkinlik ve arkadaşlar.
import { useEffect, useRef, useState } from 'react'
import { TABS } from '../constants/tabs'
import { progressPercent, progressSummary } from '../utils/progress'
import { coverTone } from '../utils/cover'
import { posterUrl } from '../utils/poster'
import { formatDate } from '../utils/format'
import { Avatar, DateText, ItemCover, Rating } from '../components/ui'
import { loadFriends, loadFriendItems } from './friendCollections'
import { lang, t } from '../i18n/index.js'

const photo = id => '/api/collection/social/photo?user_id=' + encodeURIComponent(id)

/** Kartın zemini: kapağın bulanık hâli. Kapak yoksa ya da yüklenmezse çizilmez, kart düz renkli kalır. */
function SlideBackdrop({ item }) {
  const [failed, setFailed] = useState(false)
  const src = posterUrl(item)
  return src && !failed ? <img className="home-slide-backdrop" src={src} alt="" aria-hidden="true" loading="lazy" onError={() => setFailed(true)} /> : null
}

/** Son eklenen 5 içerik: touchpad'de ya da parmakla yana kaydırılır, kart yerine oturur. */
export function RecentCarousel({ items, onOpen }) {
  const latest = [...items].sort((a, b) => new Date(b.added_at || 0) - new Date(a.added_at || 0)).slice(0, 5)
  const [index, setIndex] = useState(0)
  const track = useRef(null)
  if (!latest.length) return <section className="home-carousel is-empty"><p>{t('Henüz içerik eklemedin. Koleksiyonum sayfasından ilk içeriğini ekleyebilirsin.')}</p></section>
  return <section className="home-carousel" aria-labelledby="home-carousel-title">
    <h2 id="home-carousel-title" className="home-section-title">{t('Son eklediklerin')}</h2>
    <div className="home-carousel-track" ref={track} tabIndex={0} aria-label={t('Son eklenen içerikler, yana kaydır')}
      onScroll={event => { const box = event.currentTarget; setIndex(Math.round(box.scrollLeft / box.clientWidth)) }}>
      {latest.map((item, position) => {
        const tab = TABS[item.category]
        const percent = progressPercent(item)
        const status = tab?.statusLabels?.[item.status]
        return <article className="home-slide" key={item.id} style={{ '--slide': coverTone(item) }} aria-roledescription={t('kart')} aria-label={(position + 1) + ' / ' + latest.length + ': ' + item.title}>
          <SlideBackdrop item={item} />
          <ItemCover item={item} className="home-slide-cover" alt={t('{title} kapağı', { title: item.title })} />
          <div className="home-slide-body">
            <p className="home-slide-meta"><span>{[tab?.label, status].filter(Boolean).join(' · ')}</span>{item.added_at && <span className="home-slide-added">{t('{date} eklendi', { date: lang === 'en' ? formatDate(item.added_at).replace(/^(Just now|Today|Yesterday)$/, word => word.toLowerCase()) : formatDate(item.added_at) })}</span>}</p>
            <h3 className="home-slide-title">{item.title}</h3>
            <p className="home-slide-sub">{[item.creator, progressSummary(item)].filter(Boolean).join(' · ')}</p>
            <div className="home-slide-actions">
              {percent != null && <span className="home-slide-progress" role="img" aria-label={t('%{n} tamamlandı', { n: percent })}><span style={{ width: percent + '%' }} /></span>}
              {item.rating != null && <Rating value={item.rating} />}
              <button type="button" className="home-slide-button" onClick={() => onOpen(item)}>{item.status === 'devam' ? t('Devam et') : t('Koleksiyonda aç')}</button>
            </div>
          </div>
        </article>
      })}
    </div>
    {latest.length > 1 && <div className="home-carousel-dots" aria-hidden="true">{latest.map((item, position) => <span key={item.id} className={position === index ? 'is-active' : ''} />)}</div>}
  </section>
}

/** Arkadaşların son eklediği içerikler; "Tümünü aç" sağdaki Arkadaşlar panelini açar. */
export function FriendsTile({ onOpenPanel, onFriend }) {
  const [recent, setRecent] = useState(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    loadFriends(controller.signal)
      .then(friends => loadFriendItems(friends, controller.signal, true))
      .then(list => { if (!controller.signal.aborted) setRecent(list.filter(item => item.added_at).sort((a, b) => new Date(b.added_at) - new Date(a.added_at)).slice(0, 5)) })
      .catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [])
  return <section className="home-tile home-friends" aria-labelledby="home-friends-title">
    <div className="home-tile-head"><h2 id="home-friends-title">{t('Arkadaşlar')}</h2><button type="button" className="home-link-button" onClick={onOpenPanel}>{t('Tümünü aç')}</button></div>
    {error ? <p className="home-tile-empty">{t('Arkadaş etkinlikleri yüklenemedi.')}</p>
      : !recent ? <p className="home-tile-empty" role="status">{t('Yükleniyor…')}</p>
      : !recent.length ? <p className="home-tile-empty">{t('Arkadaşlarının son eklediği içerikler burada görünecek.')}</p>
      : <ul className="home-friends-list">{recent.map(item => <li key={item.owner.id + ':' + item.id}>
        <button type="button" onClick={() => onFriend(item.owner, item)}>
          <Avatar name={item.owner.display_name || item.owner.username} src={photo(item.owner.id)} />
          <span><span className="home-friends-text"><strong>{item.owner.display_name || item.owner.username}</strong> {t('{title} ekledi', { title: item.title })}</span><small><DateText value={item.added_at} /></small></span>
        </button>
      </li>)}</ul>}
  </section>
}
