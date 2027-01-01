// Ana sayfanın sonu: bekleyenlerden ya da uzun süredir ara verilenlerden bir öneri ve yarım kalanlar.
import { useState } from 'react'
import { TABS } from '../constants/tabs'
import { Chip, ItemCover } from '../components/ui'
import { formatDate } from '../utils/format'
import { progressPercent, progressSummary } from '../utils/progress'
import { daysSince, firstKind, lastProgress, onDate, PAUSED_DAYS, startedOn, suggestionsFor, unfinishedItems, waitingItems } from '../utils/upNext'
import { lang, t } from '../i18n/index.js'

const SHORT = 3
const inSentence = text => lang === 'en' ? text.replace(/^(Just now|Today|Yesterday)$/, word => word.toLowerCase()) : text
function waitingText(value) {
  const days = daysSince(value)
  if (!days) return t('Bugün ekledin.')
  if (days < 7) return t('{date} eklemiştin.', { date: inSentence(formatDate(value)) })
  return t('{date} eklemiştin, {n} gündür bekliyor.', { date: onDate(value, lang), n: days })
}
function continueText(item) {
  const days = daysSince(lastProgress(item))
  return days >= PAUSED_DAYS ? t('{n} gündür ara verdin, kaldığın yerden devam et.', { n: days }) : t('Kaldığın yerden devam et.')
}

export default function UpNext({ items, primary, onOpen, onContinue }) {
  const [chosen, setChosen] = useState(null), [turn, setTurn] = useState(0), [all, setAll] = useState(false)
  const kind = chosen || firstKind(items), list = suggestionsFor(items, kind), pick = list[turn % list.length], unfinished = unfinishedItems(items)
  if (!unfinished.length && !['film', 'dizi', 'kitap'].some(key => waitingItems(items, key).length)) return null
  return <section className="home-tile up-next" aria-labelledby="up-next-title">
    <div className="home-tile-head">
      <h2 id="up-next-title">{kind === 'kitap' ? t('Bugün ne okusam?') : t('Bugün ne izlesem?')}</h2>
      <div className="chip-row" role="group" aria-label={t('İçerik türü')}>{['film', 'dizi', 'kitap'].map(key => <Chip key={key} selected={kind === key} onClick={() => { setChosen(key); setTurn(0) }}>{TABS[key].label}</Chip>)}</div>
    </div>
    <div className="up-next-body">
      <div className="up-next-pick">
        {pick ? <>
          <ItemCover key={pick.id} item={pick} className="up-next-cover" />
          <div className="up-next-text">
            <h3>{pick.title}</h3>
            {pick.creator && <p className="up-next-creator">{pick.creator}</p>}
            {pick.status === 'devam' ? <>
              {progressSummary(pick) && <p>{progressSummary(pick)}</p>}
              <p>{continueText(pick)}</p>
            </> : <p>{waitingText(pick.added_at)}</p>}
            <div className="up-next-actions">
              {pick.status === 'devam'
                ? <button type="button" className={primary ? 'btn-save' : 'btn-cancel'} aria-label={t('{title}, devam et', { title: pick.title })} onClick={() => onContinue(pick)}>{t('Devam et')}</button>
                : <button type="button" className={primary ? 'btn-save' : 'btn-cancel'} onClick={() => onOpen(pick)}>{t('Koleksiyonda aç')}</button>}
              {list.length > 1 && <button type="button" className="btn-cancel" onClick={() => setTurn(value => value + 1)}>{t('Başka öner')}</button>}
            </div>
          </div>
        </> : <p className="up-next-none">{t('Bu türde bekleyen içeriğin yok.')}</p>}
      </div>
      {unfinished.length > 0 && <div className="up-next-unfinished">
        <h3>{t('Yarım kalanlar')}</h3>
        <ul>{(all ? unfinished : unfinished.slice(0, SHORT)).map(item => {
          const percent = progressPercent(item), started = startedOn(item)
          return <li key={item.id}>
            <ItemCover item={item} className="up-next-thumb" />
            <span className="up-next-row"><strong>{item.title}</strong>
              <small>{[progressSummary(item), started && t('{date} başladın', { date: inSentence(formatDate(started)) })].filter(Boolean).join(' · ') || TABS[item.category].label}</small>
              {percent != null && <span className="up-next-bar" role="img" aria-label={t('%{n} tamamlandı', { n: percent })}><span style={{ width: percent + '%' }} /></span>}
            </span>
            <button type="button" className="chip" aria-label={t('{title}, devam et', { title: item.title })} onClick={() => onContinue(item)}>{t('Devam et')}</button>
          </li>
        })}</ul>
        {!all && unfinished.length > SHORT && <button type="button" className="home-link-button" onClick={() => setAll(true)}>{t('Hepsini göster ({n})', { n: unfinished.length })}</button>}
      </div>}
    </div>
  </section>
}
