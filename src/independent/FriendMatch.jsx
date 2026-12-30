// Arkadaş profilindeki küçük satır: zevk uyumu, ortak içerik sayısı ve arkadaş olunan tarih.
// "Ortak içerikler" ikisinin de sevdiği ve farklı puanladığı içerikleri açar. Yalnızca arkadaşlarda görünür.
import { useEffect, useId, useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { request } from './client'
import { TABS } from '../constants/tabs'
import { DateText, ItemCover, Rating } from '../components/ui'
import { t, tn } from '../i18n/index.js'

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

  const find = list => list.map(entry => ({ ...entry, item: items.find(item => String(item.id) === entry.id) })).filter(entry => entry.item)
  const groups = [[t('İkiniz de sevdiniz'), find(match.loved)], [t('Farklı düşündünüz'), find(match.apart)]].filter(([, list]) => list.length)
  return <section className="friend-match" aria-label={t('{name} ile ortak noktaların', { name })}>
    <div className="friend-match-row">
      <dl className="friend-match-facts">
        {match.percent != null && <div><dt>{t('zevk uyumu')}</dt><dd>{t('%{n}', { n: match.percent })}</dd></div>}
        <div><dt>{tn(match.shared, 'ortak içerik')}</dt><dd>{match.shared}</dd></div>
        {match.since && <div><dt>{t('arkadaş oldunuz')}</dt><dd><DateText value={match.since} /></dd></div>}
      </dl>
      {groups.length > 0 && <button type="button" className="btn-cancel friend-match-toggle" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={() => setOpen(value => !value)}>
        {t('Ortak içerikler')}{open ? <ChevronUp aria-hidden="true" /> : <ChevronDown aria-hidden="true" />}
      </button>}
    </div>
    {open && <div id={panelId} className="friend-match-panel">
      <div className="friend-match-groups">{groups.map(([title, list]) => <div key={title}>
        <h3>{title}</h3>
        <ul>{list.map(({ item, mine, theirs }) => <li key={item.id}>
          <ItemCover item={item} className="friend-match-cover" />
          <span className="friend-match-title"><strong title={item.title}>{item.title}</strong><span>{TABS[item.category]?.label}</span></span>
          <span className="friend-match-scores">
            <span>{t('Sen')}</span><Rating value={mine} />
            <span title={name}>{name}</span><Rating value={theirs} />
          </span>
        </li>)}</ul>
      </div>)}</div>
      {match.percent != null && <p>{t('Uyum, ikinizin de puan verdiği {n} içeriğe göre hesaplanır.', { n: match.rated })}</p>}
    </div>}
  </section>
}
