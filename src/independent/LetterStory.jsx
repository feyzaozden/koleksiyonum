// Aylık mektup, hikâye gibi: dokundukça (ya da ← → ile) sahne sahne ilerler.
// Her sahne açılınca kendi hareketiyle gelir; "Hareketi azalt" açıksa son hâliyle görünür.
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ChevronUp, List, MessageCircle, Music, RotateCcw, ThumbsUp, UserPlus, X } from 'lucide-react'
import { DateText, ItemCover, Rating, StatusBadge } from '../components/ui'
import { letterPeriod, storyText } from '../utils/letterText'
import { progressPercent, progressSummary } from '../utils/progress'
import { TABS } from '../constants/tabs'
import { lang, locale, t } from '../i18n/index.js'

const ICONS = { like: ThumbsUp, comment: MessageCircle, friend: UserPlus }
const delay = i => ({ '--i': i })

/** Sıfırdan sayarak artan sayı; ekran okuyucu yalnızca son sayıyı duyar. */
function Count({ value }) {
  return <span className="story-count-wrap"><span className="story-count" style={{ '--n': value }} aria-hidden="true" /><span className="sr-only">{value}</span></span>
}

const Cover = ({ item, className = '' }) => <ItemCover item={item} className={'story-cover' + (item.category === 'muzik' ? ' is-square' : '') + (className ? ' ' + className : '')} />
const typeLabel = item => TABS[item.category]?.label || ''

function Intro({ scene, letter }) {
  return <div className="story-body is-intro">
    <p className="story-kicker">{letter.preview ? t('Örnek mektup: bu ayın şimdiye kadarki hâli') : <><DateText value={letter.created_at} /> · {scene.kicker}</>}</p>
    <p className="story-month"><span className="sr-only">{scene.month}</span>{[...scene.month].map((ch, i) => <span key={i} className="story-drop" style={delay(i)} aria-hidden="true">{ch}</span>)}</p>
    <h2 className="story-greeting story-rise" style={delay(5)}>{scene.greeting}</h2>
    <p className="story-lead story-rise" style={delay(6)}>{scene.line}</p>
    <p className="story-hint" aria-hidden="true">{scene.hint}<ChevronRight /></p>
  </div>
}

function Numbers({ scene }) {
  return <div className="story-body">
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    <ul className="story-stats">{scene.stats.map((stat, i) => <li key={stat.label} className="story-stat story-slide" style={delay(i + 1)}>
      <Count value={stat.n} /><span>{stat.label}</span></li>)}</ul>
    {scene.chip && <p className="story-chip story-pop" style={delay(6)}><ChevronUp aria-hidden="true" />{scene.chip}</p>}
  </div>
}

function Calendar({ scene, letter }) {
  const { year, month } = letterPeriod(letter.period)
  const days = new Date(year, month + 1, 0).getDate(), offset = (new Date(year, month, 1).getDay() + 6) % 7
  const marks = Object.fromEntries((letter.data.calendar || []).map(day => [day.day, day]))
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(locale, { weekday: 'short' }))
  return <div className="story-body">
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    <div className="story-calendar">
      {weekdays.map(day => <span key={day} className="story-weekday" aria-hidden="true">{day}</span>)}
      {Array.from({ length: offset }, (_, i) => <span key={'e' + i} aria-hidden="true" />)}
      {Array.from({ length: days }, (_, i) => {
        const day = i + 1, mark = marks[day] || {}
        const cls = 'story-day' + (mark.finished ? ' is-finished' : '') + (mark.started ? ' is-started' : '') + (scene.busiest?.day === day ? ' is-busiest' : '')
        return <span key={day} className={cls} style={delay(i / 4)}>{day}{mark.finished && mark.started ? <span className="story-day-dot" aria-hidden="true" /> : null}</span>
      })}
    </div>
    <p className="story-legend story-fade" style={delay(5)}><span><span className="story-swatch is-finished" aria-hidden="true" />{scene.legendFinished}</span><span><span className="story-swatch is-started" aria-hidden="true" />{scene.legendStarted}</span></p>
    {scene.busiest && <div className="story-panel story-rise is-bottom" style={delay(7)}><small>{scene.busiest.label}</small><strong>{scene.busiest.value}</strong><span>{scene.busiest.text}</span></div>}
  </div>
}

function Finished({ scene }) {
  return <div className="story-body">
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    <ul className={'story-deal' + (scene.items.length > 6 ? ' is-many' : '')}>{scene.items.map((item, i) => <li key={item.id} style={{ ...delay(i), '--r': [-4, 3, -2, 4, -3, 2, -3, 4, -2][i] + 'deg' }}>
      <span className="story-deal-card"><Cover item={item} />{item.rating && <Rating value={item.rating} className="story-stamp" />}</span>
      <span className="story-deal-title">{item.title}</span>
      <span className="story-deal-meta">{item.meta}</span>
    </li>)}</ul>
    {scene.more && <p className="story-more story-fade" style={delay(8)}>{scene.more}</p>}
  </div>
}

function ProgressLine({ item }) {
  const percent = progressPercent(item), summary = progressSummary(item)
  if (percent == null && !summary) return null
  return <>
    <span className="story-progress-text"><span>{summary}</span>{percent != null && <span>{t('%{n}', { n: percent })}</span>}</span>
    {percent != null && <span className="story-bar"><span className="story-bar-fill" style={{ width: percent + '%' }} /></span>}
  </>
}

function Started({ scene }) {
  return <div className="story-body">
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    <ul className="story-rows">{scene.items.map((item, i) => <li key={item.id} className="story-row story-slide" style={delay(i + 1)}>
      <Cover item={item} />
      <span className="story-row-body">
        <span className="story-row-title">{item.title}</span>
        <span className="story-row-meta">{typeLabel(item)} · {item.meta}</span>
        {item.status === 'bitti' ? <span className="story-badge story-pop" style={delay(i + 4)}><StatusBadge category={item.category} status="bitti" /></span> : <ProgressLine item={item} />}
      </span>
    </li>)}</ul>
    {scene.more && <p className="story-more">{scene.more}</p>}
    {scene.footer && <p className="story-foot story-fade" style={delay(7)}>{scene.footer}</p>}
  </div>
}

const RING = 2 * Math.PI * 38
function TypeIcon({ item }) {
  const Icon = TABS[item.category]?.Icon
  return Icon ? <Icon className="story-ring-icon" aria-hidden="true" /> : null
}
function Ongoing({ scene }) {
  return <div className="story-body">
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    <ul className="story-rings">{scene.items.map((item, i) => {
      const percent = progressPercent(item)
      return <li key={item.id} className="story-ring-card story-rise" style={delay(i + 1)}>
        <span className="story-ring">
          <svg viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="38" className="story-ring-track" />
            {percent != null && <circle cx="46" cy="46" r="38" className="story-ring-fill" strokeDasharray={RING} style={{ '--c': RING, strokeDashoffset: RING * (1 - percent / 100) }} />}</svg>
          {percent != null ? <strong>{t('%{n}', { n: percent })}</strong> : <TypeIcon item={item} />}
        </span>
        <span className="story-ring-title">{item.title}</span>
        <span className="story-ring-meta">{progressSummary(item) || item.meta}</span>
      </li>
    })}</ul>
    {scene.more && <p className="story-more">{scene.more}</p>}
  </div>
}

function Star({ scene }) {
  return <div className="story-body is-center">
    <p className="story-kicker">{scene.kicker}</p>
    <div className="story-star">
      <span className="story-rays" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <span key={i} style={{ '--a': i * 30 + 'deg' }} />)}</span>
      <Cover item={scene.item} className="story-zoom" />
      <Rating value={scene.item.rating} className="story-stamp is-big" />
    </div>
    <h2 className="story-title story-rise" style={delay(5)}>{scene.item.title}</h2>
    {scene.tiles.length > 0 && <div className="story-tiles story-rise is-bottom" style={delay(6)}>{scene.tiles.map(tile => <div key={tile.label} className="story-panel">
      <small>{tile.label}</small><strong>{tile.value}</strong><span>{tile.text}</span></div>)}</div>}
  </div>
}

function Added({ scene }) {
  return <div className="story-body">
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    {scene.items.length > 0 && <><ul className="story-shelf">{scene.items.map((item, i) => <li key={item.id} style={delay(i)}>
      <span className="story-fall"><Cover item={item} /></span><span className="story-shelf-title">{item.title}</span></li>)}</ul>
      <span className="story-shelf-line" aria-hidden="true" />
      {scene.more && <p className="story-more">{scene.more}</p>}</>}
    {scene.songsLabel && <p className="story-songs-label">{scene.songsLabel}</p>}
    {scene.songs.length > 0 && <ul className="story-songs">{scene.songs.map((song, i) => <li key={song.id} className="story-slide" style={delay(i + 5)}>
      <Music aria-hidden="true" /><span>{song.title}{song.creator ? ' · ' + song.creator : ''}</span></li>)}
      {scene.songsMore && <li className="story-slide" style={delay(9)}>{scene.songsMore}</li>}</ul>}
  </div>
}

function Social({ scene }) {
  return <div className="story-body">
    <span className="story-floaters" aria-hidden="true">{[18, 70, 42, 82, 28, 58].map((x, i) => {
      const Icon = i % 3 === 1 ? MessageCircle : ThumbsUp
      return <Icon key={i} style={{ left: x + '%', '--i': i }} />
    })}</span>
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    {scene.stats.length > 0 && <ul className="story-social">{scene.stats.map((stat, i) => {
      const Icon = ICONS[stat.icon]
      return <li key={stat.icon} className="story-panel story-rise" style={delay(i + 1)}><Icon aria-hidden="true" /><Count value={stat.n} /><span>{stat.label}</span></li>
    })}</ul>}
    {scene.top && <div className="story-panel is-row story-slide" style={delay(4)}><span><small>{scene.top.label}</small><strong>{scene.top.title}</strong><span>{scene.top.text}</span></span></div>}
    {scene.friendsText && <div className="story-panel is-row story-slide" style={delay(5)}>
      <span className="story-avatars" aria-hidden="true">{scene.names.slice(0, 3).map((name, i) => <span key={i} className="story-pop" style={delay(i + 6)}>{name.slice(0, 1).toLocaleUpperCase(locale)}</span>)}</span>
      <span>{scene.friendsText}</span></div>}
    {scene.friendsTop && <p className="story-foot story-fade" style={delay(7)}>{scene.friendsTop.before}<strong>{scene.friendsTop.title}</strong>{scene.friendsTop.after}</p>}
  </div>
}

function Closing({ scene, onGo, onList, onReplay }) {
  return <div className="story-body">
    <p className="story-kicker">{scene.kicker}</p>
    <h2 className="story-title story-rise">{scene.title}</h2>
    {scene.waiting.length > 0 && <ul className="story-rows is-compact">{scene.waiting.map((item, i) => <li key={item.id} className="story-row story-slide" style={delay(i + 1)}>
      <Cover item={item} /><span className="story-row-body"><span className="story-row-title">{item.title}</span><span className="story-row-meta">{typeLabel(item)}</span></span>
      <StatusBadge category={item.category} status={item.status} /></li>)}</ul>}
    {scene.lastYear && <div className="story-panel story-rise" style={delay(4)}><small>{scene.lastYearLabel}</small><span>{scene.lastYear}</span></div>}
    <p className="story-sign story-rise" style={delay(5)}>{scene.sign}<br /><strong>koleksiyonum</strong></p>
    <div className="story-actions">
      <button type="button" className="btn-save" onClick={onGo}>{scene.action}</button>
      <div className="story-actions-row">
        {scene.fullList && <button type="button" className="btn-cancel" onClick={onList}><List aria-hidden="true" />{scene.fullList}</button>}
        <button type="button" className="btn-cancel story-replay" aria-label={scene.replay} title={scene.replay} onClick={onReplay}><RotateCcw aria-hidden="true" /></button>
      </div>
    </div>
  </div>
}

function FullList({ list, onBack }) {
  return <div className="story-list">
    <div className="story-list-head"><h2>{list.title}</h2><button type="button" className="btn-cancel" onClick={onBack}>{list.back}</button></div>
    {list.sections.map(section => <section key={section.key}>
      <h3>{section.title} · {section.total}</h3>
      <ul className="story-rows is-compact">{section.items.map(item => <li key={item.id} className="story-row">
        <Cover item={item} />
        <span className="story-row-body"><span className="story-row-title">{item.title}</span>
          <span className="story-row-meta">{[item.category !== 'muzik' && typeLabel(item), item.meta].filter(Boolean).join(' · ')}</span></span>
        {section.key === 'finished' ? (item.rating ? <Rating value={item.rating} /> : null)
          : section.key === 'started' || section.key === 'ongoing' ? (item.status === 'bitti' ? <StatusBadge category={item.category} status="bitti" /> : <span className="story-row-side">{progressSummary(item)}</span>) : null}
      </li>)}</ul>
      {section.total > section.items.length && <p className="story-more">{lang === 'en' ? `+${section.total - section.items.length} more` : `+${section.total - section.items.length} daha`}</p>}
    </section>)}
  </div>
}

const SCENES = { intro: Intro, numbers: Numbers, calendar: Calendar, finished: Finished, started: Started, ongoing: Ongoing, star: Star, added: Added, social: Social, closing: Closing }

/** Mektubun sahneleri. Zarf açılınca LetterDialog bunu gösterir. */
export function LetterStory({ letter, name, onGo, onClose, onAnimationEnd }) {
  const story = useMemo(() => storyText(letter, name), [letter, name])
  const [index, setIndex] = useState(0), [showList, setShowList] = useState(false)
  const touch = useRef(null), swiped = useRef(false), nextButton = useRef(null), closeButton = useRef(null)
  // Açılınca odak "Sonraki sahne"de durur; ← → tuşları hemen çalışır. Dar ekranda o düğme gizliyse Kapat'a gider.
  useEffect(() => { (nextButton.current?.offsetParent ? nextButton.current : closeButton.current)?.focus() }, [])
  const last = story.scenes.length - 1, scene = story.scenes[index]
  const go = n => { setShowList(false); setIndex(Math.max(0, Math.min(last, n))) }
  const Scene = SCENES[scene.key]
  const light = scene.tone === 0 || showList
  // Kartın soluna dokunmak geri, geri kalanına dokunmak ileri götürür. Düğmeler ve tam liste kendi işini yapar;
  // son sahnede dokunmak bir şey yapmaz (orada düğmeler var). Kaydırma sonrası gelen tıklama yok sayılır.
  function onTap(event) {
    if (swiped.current) { swiped.current = false; return }
    if (showList || index === last || event.target.closest('button, a')) return
    const box = event.currentTarget.getBoundingClientRect()
    go(index + (event.clientX - box.left < box.width / 3 ? -1 : 1))
  }
  function onKeyDown(event) {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(index + 1) }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(index - 1) }
  }
  return <div className="letter-story-wrap" onKeyDown={onKeyDown} onAnimationEnd={onAnimationEnd}>
    <button type="button" className="story-nav is-prev" aria-label={story.nav.prev} aria-disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft aria-hidden="true" /></button>
    <article className={'letter-story' + (light ? ' is-light' : '')} style={{ '--story-bg': scene.tone ? `var(--cover-${scene.tone})` : 'var(--surface)' }}
      onClick={onTap} onTouchStart={event => { touch.current = event.touches[0].clientX }}
      onTouchEnd={event => {
        const dx = event.changedTouches[0].clientX - (touch.current ?? event.changedTouches[0].clientX)
        touch.current = null
        if (!showList && Math.abs(dx) > 48) { swiped.current = true; go(index + (dx < 0 ? 1 : -1)) }
      }}>
      <div className="story-bars" aria-hidden="true">{story.scenes.map((s, i) => <span key={s.key}><span className={i === index ? 'is-current' : i < index ? 'is-done' : ''} /></span>)}</div>
      <p className="sr-only" aria-live="polite">{story.nav.position(index + 1, story.scenes.length)}</p>
      <button type="button" ref={closeButton} className="icon-button story-close" aria-label={t('Kapat')} onClick={onClose}><X aria-hidden="true" /></button>
      <div key={scene.key} className="story-scene">
        <Scene scene={scene} letter={letter} onGo={onGo} onList={() => setShowList(true)} onReplay={() => go(0)} />
      </div>
      {showList && <FullList list={story.list} onBack={() => setShowList(false)} />}
    </article>
    <button type="button" ref={nextButton} className="story-nav is-next" aria-label={story.nav.next} aria-disabled={index === last} onClick={() => go(index + 1)}><ChevronRight aria-hidden="true" /></button>
  </div>
}
