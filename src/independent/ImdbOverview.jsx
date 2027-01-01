import { useEffect, useState } from 'react'
import { TABS } from '../constants/tabs'
import { formatRating } from '../utils/format'
import { loadFriends, loadFriendItems } from './friendCollections'
import { MusicCover } from './MusicSearch'
import { ItemCover, Rating, SearchField } from '../components/ui'
import { MenuSelect } from '../components/FilterBar'
import ItemNote from '../components/ItemNote'
import { t } from '../i18n/index.js'

function groupKey(item) {
  if (item.source && item.source_id != null) return JSON.stringify(['source', item.category, item.source, String(item.source_id)])
  if (item.music_recording_id) return JSON.stringify(['mb', item.music_recording_id])
  if (item.youtube_source_id || item.youtube_id) return JSON.stringify(['yt', item.youtube_source_id || item.youtube_id])
  return JSON.stringify(['title', item.category, item.title.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr')])
}

export default function ImdbOverview({ items, user }) {
  const [shared, setShared] = useState([])
  const [category, setCategory] = useState('')
  const [owner, setOwner] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    loadFriends(controller.signal).then(friends => loadFriendItems(friends, controller.signal))
      .then(result => {
        if (controller.signal.aborted) return
        setShared(result)
        setStatus('ready')
      }).catch(() => { if (!controller.signal.aborted) setStatus('error') })
    return () => controller.abort()
  }, [attempt])
  const all = [...items.map(item => ({ ...item, owner: user })), ...shared]
  const people = new Map()
  const groups = new Map()
  for (const item of all) {
    if (item.rating == null && !item.note) continue
    people.set(item.owner.id, item.owner)
    if (category && item.category !== category) continue
    if (owner && item.owner.id !== user.id && item.owner.id !== owner) continue
    const key = groupKey(item)
    if (!groups.has(key)) groups.set(key, { key, item, titles: new Set([item.title]), entries: new Map() })
    else {
      const group = groups.get(key)
      group.titles.add(item.title)
      if (!group.item.poster_path && item.poster_path) group.item = { ...group.item, poster_path: item.poster_path }
      if (!group.item.music_release_id && item.music_release_id) group.item = { ...group.item, music_release_id: item.music_release_id }
      if (!group.item.youtube_id && item.youtube_id) group.item = { ...group.item, youtube_id: item.youtube_id }
    }
    groups.get(key).entries.set(item.owner.id, item)
  }
  const query = search.trim().toLocaleLowerCase('tr')
  const ranked = [...groups.values()].filter(({ item, titles }) => !query ||
    [...titles, item.creator].some(value => value?.toLocaleLowerCase('tr').includes(query))
  ).map(group => {
    const entries = [...group.entries.values()].sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1))
    const scores = entries.filter(item => item.rating != null).map(item => Number(item.rating))
    return {
      ...group,
      entries,
      scoreCount: scores.length,
      average: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null,
    }
  }).sort((a, b) => {
    if ((a.average != null) !== (b.average != null)) return a.average != null ? -1 : 1
    if (a.average != null && b.average !== a.average) return b.average - a.average
    if (b.scoreCount !== a.scoreCount) return b.scoreCount - a.scoreCount
    if (b.entries.length !== a.entries.length) return b.entries.length - a.entries.length
    return a.item.title.localeCompare(b.item.title, 'tr')
  })
  return <section className="workspace-subpage workspace-rank" aria-label={t('Sıralama')}>
    {/* Koleksiyonum ile aynı düzen: solda tür sekmeleri ve altında arama, sağda kişi seçimi */}
    <div className="library-toolbar rank-toolbar" role="group" aria-label={t('Sıralama filtreleri')}>
      <div className="type-tabs" role="group" aria-label={t('Türe göre filtrele')}>
        {[['', t('Tümü')], ...Object.entries(TABS).map(([key, tab]) => [key, tab.label])].map(([key, label]) =>
          <button type="button" key={key} className="type-tab" aria-pressed={category === key} onClick={() => setCategory(key)}>{label}</button>)}
      </div>
      <SearchField className="library-search" value={search} onChange={setSearch} label={t('Sıralamada içerik ara')} placeholder={t('Sıralamada ara')} />
      <MenuSelect className="rank-person" label={t('Kişi')} value={owner} onChange={setOwner} options={[
        { value: '', label: t('Ben ve arkadaşlarım') },
        { value: user.id, label: t('Sadece ben') },
        ...[...people.values()].filter(person => person.id !== user.id).map(person => ({ value: person.id, label: t('Ben ve {name}', { name: person.display_name || person.username }) })),
      ]} />
    </div>
    {status === 'loading' && <p role="status">{t('Arkadaşlarının koleksiyonları yükleniyor…')}</p>}
    {status === 'error' && <p role="alert">{t('Arkadaşlarının listesi yüklenemedi.')}{' '}<button type="button" className="btn-cancel" onClick={() => { setStatus('loading'); setAttempt(value => value + 1) }}>{t('Tekrar dene')}</button></p>}
    <ol className="rank-list">{ranked.map(({ key, item, entries, average }, index) => {
      const music = item.category === 'muzik'
      const scored = average != null
      return <li className="rank-card" key={key}>
        <span className={'rank-number' + (scored && index < 3 ? ' is-top' : '')}>{scored ? index + 1 : '—'}</span>
        {music && (item.youtube_id || item.music_release_id) ? <MusicCover releaseId={item.music_release_id} youtubeId={item.youtube_id} /> : <ItemCover item={item} className={music ? 'rank-cover is-square' : 'rank-cover'} />}
        <div className="rank-body">
          <div className="rank-heading">
            <div>
              <h2 className="rank-title" title={item.title}>{item.title}</h2>
              <p className="rank-meta" title={[TABS[item.category]?.label, item.creator, item.year].filter(Boolean).join(' · ')}>{[TABS[item.category]?.label, item.creator, item.year].filter(Boolean).join(' · ')}</p>
            </div>
            {scored && <span className="rank-score" title={t('Ortalama puan: {score}', { score: formatRating(average) })}><Rating value={average} /></span>}
          </div>
          <ul className="rank-notes">{entries.map(entry => <li className="rank-note" key={entry.owner.id}>
            <strong>@{entry.owner.username}</strong>
            <Rating value={entry.rating} />
            {entry.note && <ItemNote note={entry.note} title={item.title + ' · @' + entry.owner.username} spoiler={entry.note_spoiler} own={entry.owner.id === user.id} />}
          </li>)}</ul>
        </div>
      </li>
    })}</ol>
    {status === 'ready' && !ranked.length && <p className="rank-empty">{query ? t('Aramana uyan içerik bulunamadı.') : t('Bu görünümde puanlı veya notlu içerik yok.')}</p>}
  </section>
}
