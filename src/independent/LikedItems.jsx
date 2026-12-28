import { ChevronDown } from 'lucide-react'
import { DateText, ItemCover } from '../components/ui'
import { TABS } from '../constants/tabs'
import EngagementBrowser from './EngagementBrowser'
import useEngagementList from './useEngagementList'
import { t } from '../i18n/index.js'

// Arkadaşların içeriklerinden beğendiklerim; satıra basınca içerik sahibinin profilinde açılır.
export default function LikedItems({ open, onToggle, disabled }) {
  const list = useEngagementList('liked', open)
  return <section className="profile-password" aria-label={t('Beğendiğim içerikler')}>
    <button type="button" className="password-toggle" aria-expanded={open} aria-controls="profile-liked-items" disabled={disabled} onClick={onToggle}><span>{t('Beğendiğim içerikler')}</span><ChevronDown aria-hidden="true" className="password-toggle-icon" /></button>
    {open && <div id="profile-liked-items" className="my-comments">
      <EngagementBrowser list={list} searchLabel={t('Beğendiklerinde ara')} empty={t('Henüz beğendiğin içerik yok.')} noMatch={t('Aramana uyan içerik yok.')}>
        <ul className="my-comments-list">{list.entries.map(entry => <li key={entry.id}>
          <a className="liked-item" href={'#kesfet/' + entry.owner_id + '/' + entry.id}>
            <ItemCover item={entry} className="liked-item-cover" />
            <span className="my-comment-meta"><strong>{entry.title}</strong>
              {entry.creator && <small>{entry.creator}</small>}
              <small>{[TABS[entry.category]?.label, entry.owner_name].filter(Boolean).join(' · ')}{entry.liked_at && <>{' · '}<DateText value={entry.liked_at} /></>}</small>
            </span>
          </a>
        </li>)}</ul>
      </EngagementBrowser>
    </div>}
  </section>
}
