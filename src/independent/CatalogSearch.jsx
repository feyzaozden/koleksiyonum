import MovieSearchView from '../components/MovieSearchView'
import { request } from './client'

async function getMovies(params, signal, category) {
  const query = new URLSearchParams({ ...params, category })
  const data = await request('/api/collection/catalog?' + query, signal)
  if (params.id) return category === 'dizi' ? { series: data } : { movie: data }
  return { results: data.results.map(item => ({
    ...item, poster: item.poster_path && 'https://image.tmdb.org/t/p/w185' + item.poster_path,
  })) }
}

export default function CatalogSearch(props) {
  return <MovieSearchView {...props} getMovies={getMovies} />
}