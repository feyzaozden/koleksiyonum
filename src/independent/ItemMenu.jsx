import { useEffect, useId, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'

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
  return <div className="item-overflow" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <button type="button" ref={button} className="item-overflow-toggle" aria-label={`${item.title} işlemleri`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}><MoreHorizontal aria-hidden="true" /></button>
    {open && <div className="item-overflow-panel" id={id}>
      {onFavorite && <button type="button" disabled={favoriteBusy} onClick={() => { onFavorite(item, !item.featured_at); setOpen(false) }}>{item.featured_at ? 'Favorilerden çıkar' : 'Favorilere ekle'}</button>}
      {onPlaylist && <button type="button" onClick={() => { onPlaylist(); setOpen(false) }}>Çalma listesine ekle</button>}
      {onRemoveFromPlaylist && <button type="button" onClick={() => { onRemoveFromPlaylist(); setOpen(false) }}>Listeden çıkar</button>}
      {onFinish && item.category !== 'muzik' && item.status !== 'bitti' && <button type="button" onClick={() => { onFinish(); setOpen(false) }}>{item.category === 'dizi' ? 'Diziyi bitirdim' : 'Bitirdim'}</button>}
      {item.category !== 'muzik' && <a className="imdb" href={`https://www.imdb.com/find?q=${encodeURIComponent(item.title)}&s=tt`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>IMDb’de ara</a>}
      <a className="yt" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(item.category === 'muzik' ? [item.creator, item.title].filter(Boolean).join(' ') : item.title + ' fragman trailer')}`} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>YouTube’da ara</a>
      <button type="button" className="edit" onClick={() => { onEdit(); setOpen(false) }}>Düzenle</button>
      <button type="button" className="delete" onClick={() => { onDelete(); setOpen(false) }}>Sil</button>
    </div>}
  </div>
}
