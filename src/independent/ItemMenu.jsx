import { useEffect, useId, useRef, useState } from 'react'
import { CircleCheck, CirclePlay, Heart, HeartOff, ListMinus, ListPlus, MoreHorizontal, Pencil, Search, Trash2 } from 'lucide-react'
import { lang, t } from '../i18n/index.js'

// Kartın "⋯" menüsü. Sıra: Düzenle, Bitirdim, Favoriler, fragman ve IMDb (film/dizi), çalma listesi (müzik), Sil.
export default function ItemMenu({ item, onEdit, onDelete, onFinish, onPlaylist, onRemoveFromPlaylist, onFavorite, favoriteBusy=false }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null), button = useRef(null), id = useId()
  useEffect(() => {
    if (!open) return
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false) }
    const escape = event => { if (event.key === 'Escape') { setOpen(false); button.current?.focus() } }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  const run = action => () => { action(); setOpen(false) }
  const screen = ['film', 'dizi'].includes(item.category)
  return <div className="item-overflow" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <button type="button" ref={button} className="item-overflow-toggle" aria-label={t('{title} için seçenekler', { title: item.title })} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}><MoreHorizontal aria-hidden="true" /></button>
    {open && <div className="item-overflow-panel" id={id}>
      <button type="button" onClick={run(onEdit)}><Pencil aria-hidden="true" />{t('Düzenle')}</button>
      {onFinish && item.category !== 'muzik' && item.status !== 'bitti' && <button type="button" onClick={run(onFinish)}><CircleCheck aria-hidden="true" />{item.category === 'dizi' ? t('Diziyi bitirdim') : t('Bitirdim')}</button>}
      {onFavorite && <button type="button" disabled={favoriteBusy} onClick={run(() => onFavorite(item, !item.featured_at))}>{item.featured_at ? <HeartOff aria-hidden="true" /> : <Heart aria-hidden="true" />}{item.featured_at ? t('Favorilerden çıkar') : t('Favorilere ekle')}</button>}
      {screen && <a href={'https://www.youtube.com/results?search_query=' + encodeURIComponent([item.title, item.year, lang === 'en' ? 'trailer' : 'fragman'].filter(Boolean).join(' '))} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}><CirclePlay aria-hidden="true" />{t('Fragman izle')}</a>}
      {screen && <a href={`https://www.imdb.com/find?q=${encodeURIComponent(item.title)}&s=tt`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}><Search aria-hidden="true" />{t('IMDb’de ara')}</a>}
      {onPlaylist && <button type="button" onClick={run(onPlaylist)}><ListPlus aria-hidden="true" />{t('Çalma listesine ekle')}</button>}
      {onRemoveFromPlaylist && <button type="button" onClick={run(onRemoveFromPlaylist)}><ListMinus aria-hidden="true" />{t('Listeden çıkar')}</button>}
      <button type="button" className="delete" onClick={run(onDelete)}><Trash2 aria-hidden="true" />{t('Sil')}</button>
    </div>}
  </div>
}
