// Durum değiştiren ikonlar (kaynak: "Animated State Icons" çizimleri). Örnekteki gibi kendi kendine dönmezler;
// düğmenin gerçek durumuna göre değişirler. Hareketler styles/components/icons.css içinde, ek kütüphane gerekmez.
function Icon({ className, children }) {
  return <svg className={'lucide state-icon ' + className} width="24" height="24" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
}
const on = (name, value) => name + (value ? ' is-on' : '')

/** Yükleniyor halkası onay işaretine dönüşür. */
export const SuccessIcon = () => <Icon className="icon-success"><circle cx="20" cy="20" r="16" /><path d="M12 20l6 6 10-12" /></Icon>

/** Üç çizgi, menü açılınca çarpıya dönüşür. */
export const MenuCloseIcon = ({ open }) => <Icon className={on('icon-menu', open)}><path d="M8 11h24" /><path d="M8 20h24" /><path d="M8 29h24" /></Icon>

/** Oynat ve duraklat. */
export const PlayPauseIcon = ({ playing }) => <Icon className={on('icon-play', playing)}><path d="M14 10l16 10-16 10z" /><g><path d="M14 11v18" /><path d="M26 11v18" /></g></Icon>

/** Kilit: open olunca halkasının bir ucu açılır. */
export const LockIcon = ({ open }) => <Icon className={on('icon-lock', open)}><rect x="8" y="18" width="24" height="17" rx="3" /><path d="M13 18v-5a7 7 0 0 1 14 0v5" pathLength="100" /><circle cx="20" cy="26.5" r="1.5" /></Icon>

/** Kopyala: kopyalanınca kâğıdın üstüne onay işareti çizilir. */
export const CopiedIcon = ({ copied }) => <Icon className={on('icon-copied', copied)}><path d="M9 13H8a2 2 0 0 0-2 2v19a2 2 0 0 0 2 2h14" /><rect x="13" y="5" width="21" height="25" rx="2" /><path d="M19 13h9M19 20h6" /><path d="M18 18l4 4 7-9" pathLength="100" /></Icon>

/** Zil: üstüne gelince ve basınca çalar. */
export const BellIcon = ({ className = '' }) => <Icon className={'icon-bell ' + className}><path d="M30 16a10 10 0 0 0-20 0c0 9-4 12-4 12h28s-4-3-4-12" /><path d="M16.5 34a4 4 0 0 0 7 0" /></Icon>

/** Kalp: favoriyse doludur. */
export const HeartIcon = ({ filled }) => <Icon className={on('icon-heart', filled)}><path d="M20 34S6 26 6 16a8 8 0 0 1 14-5 8 8 0 0 1 14 5c0 10-14 18-14 18z" /></Icon>

/** Gönder: gönderilince kâğıt uçak uçar, sonra yerine döner. */
export const SendIcon = ({ sent }) => <Icon className={on('icon-send', sent)}><g><path d="M35 5L5 15l12 7 7 13z" /><path d="M35 5L17 22" /></g></Icon>

/** Göz: crossed olunca soluklaşır ve üstüne çizgi gelir. */
export const EyeIcon = ({ crossed }) => <Icon className={on('icon-eye', crossed)}><path d="M4 20s6-10 16-10 16 10 16 10-6 10-16 10S4 20 4 20z" /><circle cx="20" cy="20" r="5" /><path d="M6 34L34 6" pathLength="100" /></Icon>

const point = (radius, step) => { const angle = (step * 36 - 90) * Math.PI / 180; return (12 + radius * Math.cos(angle)).toFixed(2) + ' ' + (12.6 + radius * Math.sin(angle)).toFixed(2) }
const facets = side => [0, 2, 4, 6, 8].map(step => 'M12 12.6L' + point(10, step) + 'L' + point(4.7, step + side) + 'Z').join('')
const STAR = 'M' + Array.from({ length: 10 }, (_, step) => point(step % 2 ? 4.7 : 10, step)).join('L') + 'Z'
const LIGHT = facets(-1), DARK = facets(1)

/** Puan yıldızı: köşeleri yumuşak, ışık alan ve gölgede kalan yüzleri olan yıldız. */
export function RatingStar() {
  return <svg className="rating-star" viewBox="0 0 24 24" aria-hidden="true"><path className="rating-star-base" d={STAR} /><path className="rating-star-light" d={LIGHT} /><path className="rating-star-dark" d={DARK} /></svg>
}
