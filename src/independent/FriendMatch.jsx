// Arkadaş profilinde "Arkadaşlar" düğmesinin yanındaki küçük düğme: "%89 uyum · 3 ortak içerik".
// Basınca pencerede ikisinde de olan bütün içerikler açılır: sevilenler, farklı puanlananlar ve diğerleri. Yalnızca arkadaşlarda görünür.
import { useEffect, useId, useRef, useState } from 'react'
import { HeartHandshake, X } from 'lucide-react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import { ItemCover, Rating } from '../components/ui'
import { t, tn } from '../i18n/index.js'

const FIRST = 3, NEEDED = 3, CLEAR = 5

/** Puan; puan yoksa ve içerik bitmediyse durumu (İzlenecek, İzleniyor…). */
function Score({ value, status, category }) {
  if (value != null) return <Rating value={value} />
  return <em>{(status !== 'bitti' && TABS[category]?.statusLabels?.[status]) || t('Puan yok')}</em>
}

/** Bir başlık altındaki içerikler: önce 3 tanesi, gerisi "Daha fazla gör" ile. */
function MatchGroup({ title, list, name }) {
  const [all, setAll] = useState(false)
  return <div>
    <h3>{title} <span>{list.length}</span></h3>
    <ul>{(all ? list : list.slice(0, FIRST)).map(({ item, mine, theirs, my_status, their_status }) => <li key={item.id}>
      <ItemCover item={item} className="friend-match-cover" />
      <span className="friend-match-title"><strong title={item.title}>{item.title}</strong><span>{TABS[item.category]?.label}</span></span>
      <span className="friend-match-scores">
        <span>{t('Sen')}</span><Score value={mine} status={my_status} category={item.category} />
        <span title={name}>{name}</span><Score value={theirs} status={their_status} category={item.category} />
      </span>
    </li>)}</ul>
    {!all && list.length > FIRST && <button type="button" className="btn-cancel friend-match-more" onClick={() => setAll(true)}>{t('Daha fazla gör')}</button>}
  </div>
}

export default function FriendMatch({ userId, name, items }) {
  const [match, setMatch] = useState(null), [open, setOpen] = useState(false), headingId = useId(), dialog = useRef(null)
  useEffect(() => {
    if (!open) return
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    return () => { element.close(); if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [open])
  useEffect(() => {
    const controller = new AbortController()
    // Ek bilgi olduğu için yüklenemezse satır görünmez; profil çalışmaya devam eder.
    request('/api/collection/social/match?' + new URLSearchParams({ user_id: userId }), controller.signal)
      .then(value => { if (!controller.signal.aborted) setMatch(value) }).catch(() => {})
    return () => controller.abort()
  }, [userId])
  if (!match) return null

  const list = (match.items || []).map(entry => ({ ...entry, item: items.find(item => String(item.id) === entry.id) })).filter(entry => entry.item)
  const both = entry => entry.mine != null && entry.theirs != null
  const loved = list.filter(entry => both(entry) && entry.mine >= 8 && entry.theirs >= 8)
  const apart = list.filter(entry => both(entry) && Math.abs(entry.mine - entry.theirs) >= 3)
  const waiting = list.filter(entry => entry.waiting)
  const rest = list.filter(entry => !loved.includes(entry) && !apart.includes(entry) && !entry.waiting)
  const groups = [[t('İkiniz de sevdiniz'), loved], [t('Farklı düşündünüz'), apart], [loved.length || apart.length ? t('Diğer ortak içerikler') : t('İkinizde de var'), rest], [t('Listede bekleyenler'), waiting]].filter(([, group]) => group.length)
  if (!list.length) return null
  const summary = [match.percent != null && t('%{n} uyum', { n: match.percent }), tn(match.shared, '{n} ortak içerik', { n: match.shared })].filter(Boolean).join(' · ')
  return <>
    <button type="button" className="friend-badge is-outline profile-friends-button" aria-haspopup="dialog" onClick={() => setOpen(true)}><HeartHandshake aria-hidden="true" />{summary}</button>
    {open && <dialog ref={dialog} className="profile-friends-dialog" aria-labelledby={headingId}
      onCancel={event => { event.preventDefault(); setOpen(false) }}
      onClick={event => { if (event.target === event.currentTarget) setOpen(false) }}>
      <div className="profile-friends-head">
        <div className="profile-friends-heading"><h2 id={headingId}>{t('Ortak içerikler')}</h2><p title={name}>{name} · {summary}</p></div>
        <button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label={t('Kapat')}><X aria-hidden="true" /></button>
      </div>
      <div className="profile-friends-scroll">
        <p className="friend-match-note">{match.percent == null ? t('Zevk uyumunun çıkması için ikinizin de puan verdiği en az {needed} içerik gerekiyor. Şu an: {n}.', { needed: NEEDED, n: match.rated })
          : match.rated < CLEAR ? t('Şimdilik {n} ortak puana göre; puan verdikçe netleşir.', { n: match.rated })
          : t('Uyum, ikinizin de puan verdiği {n} içeriğe göre hesaplanır.', { n: match.rated })}</p>
        <div className="friend-match-groups">{groups.map(([title, group]) => <MatchGroup key={title} title={title} list={group} name={name} />)}</div>
      </div>
    </dialog>}
  </>
}
