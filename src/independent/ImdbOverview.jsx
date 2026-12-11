import { useEffect, useState } from 'react'
import { TABS } from '../constants/tabs'
import { loadFriends, loadFriendItems } from './friendCollections'
import { Chip, ItemCover, Rating, SearchField, Select } from '../components/ui'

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
    const key = JSON.stringify([item.category, item.title.toLocaleLowerCase('tr')])
    if (!groups.has(key)) groups.set(key, { key, item, entries: new Map() })
    groups.get(key).entries.set(item.owner.id, item)
  }
  const query = search.trim().toLocaleLowerCase('tr')
  const ranked = [...groups.values()].filter(({ item }) => !query ||
    [item.title, item.creator].some(value => value?.toLocaleLowerCase('tr').includes(query))
  ).map(group => {
    const entries = [...group.entries.values()]
    const scores = entries.filter(item => item.rating != null).map(item => Number(item.rating))
    return { ...group, entries, average: scores.length ? scores.reduce((sum, score) => sum + score, 0) / scores.length : null }
  }).sort((a, b) => (b.average ?? -1) - (a.average ?? -1))
  return <section className="workspace-home workspace-rank" aria-label="Sıralama">
    <div className="chip-row" role="group" aria-label="Türe göre filtrele">
      {[['', 'Tümü'], ...Object.entries(TABS).map(([key, tab]) => [key, tab.label])].map(([key, label]) =>
        <Chip key={key} selected={category === key} onClick={() => setCategory(key)}>{label}</Chip>)}
    </div>
    <div className="toolbar">
      <SearchField className="toolbar-search" value={search} onChange={setSearch} label="Sıralamada içerik ara" placeholder="İçerik ara…" />
      <Select aria-label="Kişiye göre filtrele" value={owner} onChange={event => setOwner(event.target.value)}>
        <option value="">Ben ve arkadaşlarım</option>
        <option value={user.id}>Sadece ben</option>
        {[...people.values()].filter(person => person.id !== user.id).map(person =>
          <option key={person.id} value={person.id}>Ben ve {person.display_name || person.username}</option>)}
      </Select>
    </div>
    {status === 'loading' && <p role="status">Arkadaşlarının koleksiyonları yükleniyor…</p>}
    {status === 'error' && <p role="alert">Arkadaşlarının listesi yüklenemedi. <button type="button" className="btn-cancel" onClick={() => { setStatus('loading'); setAttempt(value => value + 1) }}>Tekrar dene</button></p>}
    <ol className="rank-list">{ranked.map(({ key, item, entries, average }, index) => <li className="rank-card" key={key} data-type={TABS[item.category]?.type}>
      <span className={'rank-number' + (index < 3 ? ' is-top' : '')}>{index + 1}</span>
      <ItemCover item={item} className="rank-cover" />
      <div className="rank-body">
        <div className="rank-heading">
          <div>
            <h2 className="rank-title">{item.title}</h2>
            <p className="rank-meta">{[TABS[item.category]?.label, item.creator, item.year].filter(Boolean).join(' · ')}</p>
          </div>
          {average != null && <span className="rank-score" title={`Ortalama puan: ${average.toFixed(1)}`}><Rating value={average} /></span>}
        </div>
        <ul className="rank-notes">{entries.map(entry => <li className="rank-note" key={entry.owner.id}>
          <strong>@{entry.owner.username}</strong>
          <Rating value={entry.rating} />
          {entry.note && <p>{entry.note}</p>}
        </li>)}</ul>
      </div>
    </li>)}</ol>
    {status === 'ready' && !ranked.length && <p>{query ? 'Aramana uyan içerik bulunamadı.' : 'Bu görünümde puanlı veya notlu içerik yok.'}</p>}
  </section>
}
