import MovieSearchView from './MovieSearchView'
import { getMovies } from '../lib/movieApi'

export default function MovieSearch(props) {
  return <MovieSearchView {...props} getMovies={getMovies} />
}