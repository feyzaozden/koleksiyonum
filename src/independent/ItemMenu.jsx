import { CircleCheck, CirclePlay, ListMinus, ListPlus, Pencil, Search, Trash2 } from 'lucide-react'
import { HeartIcon } from '../components/AnimatedIcons'
import OverflowMenu from '../components/OverflowMenu'
import { lang, t } from '../i18n/index.js'

// Kartın "⋯" menüsü. Sıra: Düzenle, Bitirdim, Favoriler, fragman ve IMDb (film/dizi), çalma listesi (müzik), Sil.
export default function ItemMenu({ item, onEdit, onDelete, onFinish, onPlaylist, onRemoveFromPlaylist, onFavorite, favoriteBusy=false }) {
  const screen = ['film', 'dizi'].includes(item.category)
  return <OverflowMenu label={t('{title} için seçenekler', { title: item.title })}>{(run, close) => <>
    <button type="button" onClick={run(onEdit)}><Pencil aria-hidden="true" />{t('Düzenle')}</button>
    {onFinish && item.category !== 'muzik' && item.status !== 'bitti' && <button type="button" onClick={run(onFinish)}><CircleCheck aria-hidden="true" />{item.category === 'dizi' ? t('Diziyi bitirdim') : t('Bitirdim')}</button>}
    {onFavorite && <button type="button" disabled={favoriteBusy} onClick={run(() => onFavorite(item, !item.featured_at))}><HeartIcon filled={Boolean(item.featured_at)} />{item.featured_at ? t('Favorilerden çıkar') : t('Favorilere ekle')}</button>}
    {screen && <a href={'https://www.youtube.com/results?search_query=' + encodeURIComponent([item.title, item.year, lang === 'en' ? 'trailer' : 'fragman'].filter(Boolean).join(' '))} target="_blank" rel="noreferrer" onClick={close}><CirclePlay aria-hidden="true" />{t('Fragman izle')}</a>}
    {screen && <a href={`https://www.imdb.com/find?q=${encodeURIComponent(item.title)}&s=tt`} target="_blank" rel="noreferrer" onClick={close}><Search aria-hidden="true" />{t('IMDb’de ara')}</a>}
    {onPlaylist && <button type="button" onClick={run(onPlaylist)}><ListPlus aria-hidden="true" />{t('Çalma listesine ekle')}</button>}
    {onRemoveFromPlaylist && <button type="button" onClick={run(onRemoveFromPlaylist)}><ListMinus aria-hidden="true" />{t('Listeden çıkar')}</button>}
    <button type="button" className="delete" onClick={run(onDelete)}><Trash2 aria-hidden="true" />{t('Sil')}</button>
  </>}</OverflowMenu>
}
