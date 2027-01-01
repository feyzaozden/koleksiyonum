import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'

/** "⋯" düğmesi ve açılan menüsü. İçerik bir fonksiyondur: run(eylem) menüyü kapatıp eylemi çalıştırır. */
export default function OverflowMenu({ label, disabled = false, children }) {
  const [open, setOpen] = useState(false)
  const root = useRef(null), button = useRef(null), panel = useRef(null), id = useId()
  useEffect(() => {
    if (!open) return
    const outside = event => { if (!root.current?.contains(event.target)) setOpen(false) }
    // Esc yalnızca menüyü kapatır; menü bir penceredeyse pencere açık kalır.
    const escape = event => { if (event.key === 'Escape') { event.preventDefault(); setOpen(false); button.current?.focus() } }
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape)
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape) }
  }, [open])
  // Kayan listenin sonundaki menü kesilmesin.
  useLayoutEffect(() => { if (open) panel.current?.scrollIntoView({ block: 'nearest' }) }, [open])
  // Odak önce düğmeye döner; açılan pencere kapanınca da oraya gelir.
  const run = action => () => { button.current?.focus({ preventScroll: true }); setOpen(false); action() }
  return <div className="item-overflow" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}>
    <button type="button" ref={button} className="item-overflow-toggle" disabled={disabled} aria-label={label} aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)}><MoreHorizontal aria-hidden="true" /></button>
    {open && <div className="item-overflow-panel" id={id} ref={panel}>{children(run, () => setOpen(false))}</div>}
  </div>
}
