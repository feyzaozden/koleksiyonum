import { useEffect, useState } from 'react'
import { TABS } from '../constants/tabs'
import { loadFriends, loadFriendItems } from './friendCollections'

export default function ImdbOverview({ items, user }) {
  const [shared, setShared] = useState([])
  const [category, setCategory] = useState('')
  const [owner, setOwner] = useState('')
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
    if ((category && item.category !== category) || (owner && item.owner.id !== owner)) continue
    const key = JSON.stringify([item.category, item.title.toLocaleLowerCase('tr')])
    if (!groups.has(key)) groups.set(key, { key, item, entries: new Map() })
    groups.get(key).entries.set(item.owner.id, item)
  }
  const ranked = [...groups.values()].map(group => {
    const entries = [...group.entries.values()]
    const scores = entries.filter(item => item.rating != null).map(item => Number(item.rating))
    return { ...group, entries, average: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null }
  }).sort((a, b) => (b.average ?? -1) - (a.average ?? -1))
  return <section className="workspace-home workspace-rank">
    <h1>IMDb</h1>
    <p>Senin ve arkadaşlarının puanlarıyla oluşan ortak liste.</p>
    <div className="imdb-filters">
      {[['', 'Tümü'], ...Object.entries(TABS).map(([key, tab]) => [key, tab.label])].map(([key, label]) =>
        <button type="button" key={key} className={'imdb-filter-btn' + (category === key ? ' active' : '')} aria-pressed={category === key} onClick={() => setCategory(key)}>{label}</button>)}
      <select className="imdb-user-select" aria-label="Kişiye göre filtrele" value={owner} onChange={event => setOwner(event.target.value)}>
        <option value="">Ben ve arkadaşlarım</option>
        {[...people.values()].map(person => <option key={person.id} value={person.id}>{person.display_name || person.username}</option>)}
      </select>
    </div>
    {status === 'loading' && <p role="status">Arkadaşlarının koleksiyonları yükleniyor…</p>}
    {status === 'error' && <p role="alert">Arkadaşlarının listesi yüklenemedi. <button type="button" onClick={() => { setStatus('loading'); setAttempt(value => value + 1) }}>Tekrar dene</button></p>}
    <div className="imdb-list">{ranked.map(({ key, item, entries, average }, index) => <article className="imdb-card" key={key}>
      <div className={'imdb-rank' + (index < 3 ? ' top3' : '')}>{index + 1}</div>
      <div className="imdb-body">
        <h2 className="imdb-title">{item.title}</h2>
        <p className="imdb-meta">{[TABS[item.category]?.label, item.creator, item.year].filter(Boolean).join(' · ')}</p>
        {average != null && <p>★ {average.toFixed(1)}/10</p>}
        {entries.map(entry => <p className="imdb-note-item" key={entry.owner.id}>@{entry.owner.username}{entry.rating != null && ' · ' + entry.rating + '/10'}{entry.note && ' · ' + entry.note}</p>)}
      </div>
    </article>)}</div>
    {status === 'ready' && !ranked.length && <p>Bu görünümde puanlı veya notlu içerik yok.</p>}
  </section>
}
