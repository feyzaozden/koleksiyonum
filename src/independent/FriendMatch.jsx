// Arkadaş profilindeki küçük satır: zevk uyumu, ortak içerik sayısı ve arkadaş olunan tarih.
// "Ortak içerikler" ikisinde de olan bütün içerikleri açar: sevilenler, farklı puanlananlar ve diğerleri. Yalnızca arkadaşlarda görünür.
import { useEffect, useId, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import { DateText, ItemCover, Rating } from '../components/ui'
import { t, tn } from '../i18n/index.js'

const FIRST = 3, NEEDED = 5

/** Bir başlık altındaki içerikler: önce 3 tanesi, gerisi "Daha fazla gör" ile. */
function MatchGroup({ title, list, name }) {
  const [all, setAll] = useState(false)
  return <div>
    <h3>{title} <span>{list.length}</span></h3>
    <ul>{(all ? list : list.slice(0, FIRST)).map(({ item, mine, theirs }) => <li key={item.id}>
      <ItemCover item={item} className="friend-match-cover" />
      <span className="friend-match-title"><strong title={item.title}>{item.title}</strong><span>{TABS[item.category]?.label}</span></span>
      <span className="friend-match-scores">
        <span>{t('Sen')}</span>{mine != null ? <Rating value={mine} /> : <em>{t('Puan yok')}</em>}
        <span title={name}>{name}</span>{theirs != null ? <Rating value={theirs} /> : <em>{t('Puan yok')}</em>}
      </span>
    </li>)}</ul>
    {!all && list.length > FIRST && <button type="button" className="btn-cancel friend-match-more" onClick={() => setAll(true)}>{t('Daha fazla gör')}</button>}
  </div>
}

export default function FriendMatch({ userId, name, items }) {
  const [match, setMatch] = useState(null), [open, setOpen] = useState(false), panelId = useId()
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
  const rest = list.filter(entry => !loved.includes(entry) && !apart.includes(entry))
  const groups = [[t('İkiniz de sevdiniz'), loved], [t('Farklı düşündünüz'), apart], [loved.length || apart.length ? t('Diğer ortak içerikler') : t('İkinizde de var'), rest]].filter(([, group]) => group.length)
  return <section className="friend-match" aria-label={t('{name} ile ortak noktaların', { name })}>
    <div className="friend-match-row">
      <dl className="friend-match-facts">
        <div><dt>{t('zevk uyumu')}</dt><dd>{match.percent != null ? t('%{n}', { n: match.percent }) : '—'}</dd></div>
        <div><dt>{tn(match.shared, 'ortak içerik')}</dt><dd>{match.shared}</dd></div>
        {match.since && <div><dt>{t('arkadaş oldunuz')}</dt><dd><DateText value={match.since} /></dd></div>}
      </dl>
      {groups.length > 0 && <button type="button" className="btn-cancel friend-match-toggle" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(value => !value)}>
        {t('Ortak içerikler')}{open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
      </button>}
    </div>
    {match.percent == null && <p className="friend-match-note">{t('Zevk uyumunun çıkması için ikinizin de puan verdiği en az {needed} içerik gerekiyor. Şu an: {n}.', { needed: NEEDED, n: match.rated })}</p>}
    {open && <div id={panelId} className="friend-match-panel">
      <div className="friend-match-groups">{groups.map(([title, group]) => <MatchGroup key={title} title={title} list={group} name={name} />)}</div>
      {match.percent != null && <p>{t('Uyum, ikinizin de puan verdiği {n} içeriğe göre hesaplanır.', { n: match.rated })}</p>}
    </div>}
  </section>
}
