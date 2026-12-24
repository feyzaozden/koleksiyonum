import { Film, Tv } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { lang, t } from '../i18n/index.js'


export default function MovieSearchView({ getMovies, category = 'film', onSelect, onPendingChange, onManual, disabled, initialQuery = '', posterMode = false, allowManual = true }) {
  const isSeries = category === 'dizi'
  const queryId = useId()
  const label = isSeries ? t('Dizi') : 'Film'
  const lower = lang === 'en' ? label.toLowerCase() : label
  const plural = lang === 'en' ? (isSeries ? 'series' : 'films') : (isSeries ? 'Diziler' : 'Filmler')
  const [manual, setManual] = useState(false)
  const [query, setQuery] = useState(initialQuery.slice(0, 100))
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState('')
  const [selecting, setSelecting] = useState(false)
  const [retry, setRetry] = useState(0)
  const selection = useRef(null)
  const searchInput = useRef(null)

  useEffect(() => {
    onPendingChange?.(selecting)
    return () => onPendingChange?.(false)
  }, [selecting, onPendingChange])
  useEffect(() => () => selection.current?.abort(), [])

  useEffect(() => {
    const controller = new AbortController()
    setResults([])
    setSearched(false)
    setError('')
    if (manual || query.trim().length < 2) { setLoading(false); return }
    setLoading(true)
    const timer = setTimeout(async () => {
      try {
        const data = await getMovies({ q: query.trim() }, controller.signal, category)
        if (!controller.signal.aborted) { setResults(data.results); setSearched(true) }
      } catch (e) {
        if (!controller.signal.aborted) setError(e.message || t('Arama yapılamadı. Tekrar dene.'))
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 400)
    return () => { clearTimeout(timer); controller.abort() }
  }, [query, manual, retry, category, getMovies])

  async function choose(movie) {
    selection.current?.abort()
    const controller = new AbortController()
    selection.current = controller
    setSelecting(true)
    setError('')
    try {
      const data = await getMovies({ id: String(movie.id) }, controller.signal, category)
      if (controller.signal.aborted) return
      const item = isSeries ? data.series : data.movie
      onSelect(item)
      setQuery('')
      setSelected(posterMode ? '' : `${item.title}${item.year ? ` (${item.year})` : ''} forma aktarıldı.`)
      searchInput.current?.focus({ preventScroll: true })
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message || t('{label} bilgileri alınamadı.', { label, lower }))
    } finally {
      if (!controller.signal.aborted) setSelecting(false)
    }
  }

  return <section className="movie-search" aria-label={t('{label} arama', { label })} onKeyDown={(e) => e.stopPropagation()}>
    <div className="movie-search-heading">
      <label htmlFor={queryId}>{manual ? (isSeries ? t('Dizini elle ekle') : t('Filmini elle ekle')) : t('{label} ara', { label, lower })}</label>
      {!posterMode && allowManual && <button type="button" className="movie-search-switch" disabled={disabled || selecting} onClick={() => {
        setManual(!manual); setQuery(''); setSelected(''); onManual?.()
      }}>{manual ? t('{label} aramaya dön', { label, lower }) : t('Kendim eklemek istiyorum')}</button>}
    </div>
    {!manual && <>
      <input ref={searchInput} id={queryId} type="search" placeholder={isSeries ? t('Dizi adı yaz… Örn. Leyla ile Mecnun') : t('Film adı yaz… Örn. Yıldızlararası')} maxLength={100}
        autoComplete="off" value={query} disabled={disabled || selecting} onChange={(e) => { setQuery(e.target.value); setSelected('') }} />
      <div role="status" aria-live="polite">
        {selecting ? t('{label} bilgileri alınıyor…', { label, lower }) : loading ? t('{plural} aranıyor…', { plural }) : selected}
        {!loading && searched && !results.length && (allowManual ? t('{label} bulunamadı. Özgün adıyla arayabilir veya elle ekleyebilirsin.', { label, lower }) : t('{label} bulunamadı. Özgün adıyla aramayı dene.', { label, lower }))}
      </div>
      {error && <div className="auth-error" role="alert">{error} <button type="button" className="movie-search-switch" disabled={selecting || disabled} onClick={() => setRetry((value) => value + 1)}>{t('Tekrar dene')}</button></div>}
      {results.length > 0 && <ul className="movie-search-results" aria-label={isSeries ? t('Bulunan diziler') : t('Bulunan filmler')}>
        {results.map((movie) => <li key={movie.id}>
          <button type="button" className="movie-search-result" disabled={disabled || selecting} onClick={() => choose(movie)}>
            {movie.poster ? <img src={movie.poster} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} /> : <span className="movie-search-poster" data-type={isSeries ? 'series' : 'film'} aria-hidden="true">{isSeries ? <Tv /> : <Film />}</span>}
            <span className="movie-search-result-text"><strong>{movie.title}</strong>
              <small>{movie.year || t('Yıl bilgisi yok')}{movie.originalTitle && movie.originalTitle !== movie.title ? ` · ${movie.originalTitle}` : ''}</small>
            </span><span className="movie-search-pick">{t('Seç')}</span>
          </button>
        </li>)}
      </ul>}
    </>}
  </section>
}
