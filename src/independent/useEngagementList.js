import { useEffect, useState } from 'react'
import { readDiscussion } from './discussionClient'

const initial = { q: '', category: '', place: '', sort: 'newest', page: 1 }

/** op: 'mine' (yorumlarım) veya 'liked' (beğendiklerim). Yalnızca bölüm açıkken yüklenir. */
export default function useEngagementList(op, open) {
  const [query, setQuery] = useState(initial), [data, setData] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [attempt, setAttempt] = useState(0)
  const [term, setTerm] = useState('')
  // Her harfte istek gitmesin: yazma durunca aranır.
  useEffect(() => { const timer = setTimeout(() => setTerm(query.q.trim()), 300); return () => clearTimeout(timer) }, [query.q])
  const { category, place, sort, page } = query
  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    setBusy(true); setError('')
    const params = Object.fromEntries(Object.entries({ q: term, category, place, sort, page }).filter(([, value]) => value))
    readDiscussion(op, params, controller.signal).then(result => {
      if (controller.signal.aborted) return
      // Son sayfadaki tek kayıt silindiyse bir önceki dolu sayfaya geçilir.
      if (page > result.pages) setQuery(previous => ({ ...previous, page: result.pages }))
      // filtered sonuçla birlikte saklanır: yeni sonuç gelene kadar eski listenin açıklaması değişmez.
      else setData({ ...result, filtered: Boolean(term || category || place) })
    }).catch(err => { if (!controller.signal.aborted) setError(err.message) }).finally(() => { if (!controller.signal.aborted) setBusy(false) })
    return () => controller.abort()
  }, [op, open, term, category, place, sort, page, attempt])
  return {
    query, busy, error, entries: data?.entries || [], total: data?.total ?? null, pages: data?.pages || 1, filtered: data?.filtered || false,
    change: patch => setQuery(previous => ({ ...previous, page: 1, ...patch })), clear: () => setQuery(initial), reload: () => setAttempt(value => value + 1),
  }
}
