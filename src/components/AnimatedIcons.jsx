// Kullanıcı eylemiyle hareket eden ikonlar. Hareketler styles/components/icons.css içinde; sayfa açılırken oynamaz.
import { Eye, Pause, Play } from 'lucide-react'

/** İki ikon aynı yerde durur; on değişince biri küçülüp dönerek kaybolur, öteki belirir. */
export function IconSwap({ on, off: Off, active: Active }) {
  return <span className={'icon-swap' + (on ? ' is-on' : '')} aria-hidden="true"><Off /><Active /></span>
}

export function PlayPauseIcon({ playing }) {
  return <IconSwap on={playing} off={Play} active={Pause} />
}

/** Göz: crossed olunca üstüne çizgi çizilir, kalkınca çizgi silinir. */
export function EyeIcon({ crossed }) {
  return <Eye aria-hidden="true" className={'icon-eye' + (crossed ? ' is-crossed' : '')}><path className="icon-eye-line" d="m3 3 18 18" /></Eye>
}

const point = (radius, step) => { const angle = (step * 36 - 90) * Math.PI / 180; return (12 + radius * Math.cos(angle)).toFixed(2) + ' ' + (12.6 + radius * Math.sin(angle)).toFixed(2) }
const facets = side => [0, 2, 4, 6, 8].map(step => 'M12 12.6L' + point(10, step) + 'L' + point(4.7, step + side) + 'Z').join('')
const STAR = 'M' + Array.from({ length: 10 }, (_, step) => point(step % 2 ? 4.7 : 10, step)).join('L') + 'Z'
const LIGHT = facets(-1), DARK = facets(1)

/** Puan yıldızı: köşeleri yumuşak, ışık alan ve gölgede kalan yüzleri olan yıldız. */
export function RatingStar() {
  return <svg className="rating-star" viewBox="0 0 24 24" aria-hidden="true"><path className="rating-star-base" d={STAR} /><path className="rating-star-light" d={LIGHT} /><path className="rating-star-dark" d={DARK} /></svg>
}
