import { BookOpen } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { request } from './client'
import { t } from '../i18n/index.js'

const coverUrl = (cover, size) => 'https://covers.openlibrary.org/b/id/' + cover + '-' + size + '.jpg'

// Kitap araması (Open Library): seçilen kitabın adı, yazarı ve yılı forma dolar, kapağı kitaba eklenir. Bilgiler sonra elle değiştirilebilir.
export default function BookSearch({ onSelect, disabled, initialQuery = '' }) {
  const queryId = useId()
  const [query, setQuery] = useState(initialQuery.slice(0, 100))
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')
  const [picked, setPicked] = useState('')
  const [retry, setRetry] = useState(0)
  const input = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    setResults([]); setSearched(false); setError('')
    if (query.trim().length < 2) { setLoading(false); return }
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const data = await request('/api/collection/catalog?' + new URLSearchParams({ category: 'kitap', q: query.trim() }), controller.signal)
        if (!controller.signal.aborted) { setResults(data.results); setSearched(true) }
      } catch (err) {
        if (!controller.signal.aborted) setError(err.message || t('Arama yapılamadı. Tekrar dene.'))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 400)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query, retry])

  function choose(book) {
    onSelect(book)
    setQuery('')
    setPicked(book.title + (book.cover ? t(' forma aktarıldı, kapağı eklendi.') : t(' forma aktarıldı. Bu kitabın kapağı yok.')))
    input.current?.focus({ preventScroll: true })
  }

  return <section className="movie-search" aria-label={t('Kitap arama')} onKeyDown={event => event.stopPropagation()}>
    <div className="movie-search-heading"><label htmlFor={queryId}>{t('Kitap ara')}</label></div>
    <input ref={input} id={queryId} type="search" placeholder={t('Kitap ya da yazar adı yaz…')} maxLength={100}
      autoComplete="off" value={query} disabled={disabled} onChange={event => { setQuery(event.target.value); setPicked('') }} />
    <div role="status" aria-live="polite">
      {loading ? t('Kitaplar aranıyor…') : picked}
      {!loading && searched && !results.length && t('Kitap bulunamadı. Başka bir yazımla dene ya da bilgileri aşağıya elle yaz.')}
    </div>
    {error && <div className="auth-error" role="alert">{error} <button type="button" className="movie-search-switch" disabled={disabled} onClick={() => setRetry(value => value + 1)}>{t('Tekrar dene')}</button></div>}
    {results.length > 0 && <ul className="movie-search-results" aria-label={t('Bulunan kitaplar')}>
      {results.map(book => <li key={book.id}>
        <button type="button" className="movie-search-result" disabled={disabled} onClick={() => choose(book)}>
          {book.cover ? <img src={coverUrl(book.cover, 'S')} alt="" loading="lazy" onError={event => { event.currentTarget.style.visibility = 'hidden' }} />
            : <span className="movie-search-poster" aria-hidden="true"><BookOpen /></span>}
          <span className="movie-search-result-text"><strong>{book.title}</strong>
            <small>{[book.creator, book.year].filter(Boolean).join(' · ') || t('Yazar bilgisi yok')}{book.cover ? '' : t(' · Kapak yok')}</small>
          </span><span className="movie-search-pick">{t('Seç')}</span>
        </button>
      </li>)}
    </ul>}
  </section>
}
