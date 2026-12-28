import { useEffect, useRef, useState } from 'react'
import { readDiscussion } from './discussionClient'

const initial = { q: '', category: '', place: '', sort: 'newest' }
const FIRST = 3, STEP = 10 // STEP: sunucudaki sayfa boyutuyla aynı
const empty = { entries: [], total: null, filtered: false }
const merge = (previous, incoming) => [...new Map([...previous, ...incoming].map(entry => [entry.id, entry])).values()]

/** op: 'mine' (yorumlarım) veya 'liked' (beğendiklerim). Yalnızca bölüm açıkken yüklenir; ilk 3 kayıt görünür. */
export default function useEngagementList(op, open) {
  const [query, setQuery] = useState(initial), [data, setData] = useState(empty), [shown, setShown] = useState(FIRST)
  const [busy, setBusy] = useState(false), [error, setError] = useState(''), [attempt, setAttempt] = useState(0), [term, setTerm] = useState('')
  const loading = useRef(null)
  // Her harfte istek gitmesin: yazma durunca aranır.
  useEffect(() => { const timer = setTimeout(() => setTerm(query.q.trim()), 300); return () => clearTimeout(timer) }, [query.q])
  const { category, place, sort } = query
  const fetchPage = (page, signal) => readDiscussion(op, Object.fromEntries(Object.entries({ q: term, category, place, sort, page }).filter(([, value]) => value)), signal)
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    loading.current = controller
    setBusy(true); setError('')
    fetchPage(1, controller.signal).then(result => {
      // filtered sonuçla birlikte saklanır: yeni sonuç gelene kadar eski listenin açıklaması değişmez.
      if (!controller.signal.aborted) { setData({ entries: result.entries, total: result.total, filtered: Boolean(term || category || place) }); setShown(FIRST) }
    }).catch(err => { if (!controller.signal.aborted) setError(err.message) }).finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [op, open, term, category, place, sort, attempt]) // eslint-disable-line react-hooks/exhaustive-deps
  async function more() {
    const { signal } = loading.current, wanted = shown + STEP
    setBusy(true); setError('')
    try {
      let { entries, total } = data
      while (entries.length < Math.min(wanted, total)) {
        const result = await fetchPage(Math.floor(entries.length / STEP) + 1, signal), next = merge(entries, result.entries)
        total = result.total
        if (next.length === entries.length) break
        entries = next
      }
      if (!signal.aborted) { setData(previous => ({ ...previous, entries, total })); setShown(wanted) }
    } catch (err) { if (!signal.aborted) setError(err.message) } finally { if (!signal.aborted) setBusy(false) }
  }
  return {
    query, busy, error, entries: data.entries.slice(0, shown), total: data.total, filtered: data.filtered, expanded: shown > FIRST,
    hasMore: data.total != null && Math.min(shown, data.entries.length) < data.total, more, less: () => setShown(FIRST),
    change: patch => setQuery(previous => ({ ...previous, ...patch })), clear: () => setQuery(initial), reload: () => setAttempt(value => value + 1),
    remove: id => setData(previous => ({ ...previous, entries: previous.entries.filter(entry => entry.id !== id), total: previous.total - 1 })),
  }
}
