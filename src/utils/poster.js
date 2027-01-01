const POSTER = /^\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/
/** Kitap kapağı Open Library kapak numarasıdır ("/123.jpg"); film ve dizi posteri TMDB yoludur. large: büyük gösterilen kapak. */
export function posterUrl(item, large = false) {
  if (!POSTER.test(item?.poster_path || '')) return null
  if (item.category === 'kitap') return /^\/\d+\.jpg$/.test(item.poster_path) ? 'https://covers.openlibrary.org/b/id/' + item.poster_path.slice(1, -4) + (large ? '-L.jpg' : '-M.jpg') : null
  return 'https://image.tmdb.org/t/p/' + (large ? 'w342' : 'w185') + item.poster_path
}
