import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { t } from '../i18n/index.js'

// Notun tamamı: kart uzamasın diye ortada açılan pencerede okunur.
function NoteDialog({ title, note, onClose }) {
  const dialog = useRef(null), headingId = useId()
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return createPortal(<dialog ref={dialog} className="note-dialog" aria-labelledby={headingId}
    onCancel={event => { event.preventDefault(); onClose() }}
    onClick={event => { if (event.target === event.currentTarget) onClose() }}>
    <div className="note-dialog-head">
      <div className="note-dialog-title"><small>{t('Not')}</small><h2 id={headingId}>{title}</h2></div>
      <button type="button" className="icon-button" aria-label={t('Not penceresini kapat')} onClick={onClose}><X aria-hidden="true" /></button>
    </div>
    <p className="note-dialog-body">{note}</p>
  </dialog>, document.body)
}

// title verilirse "Devamını göster" notu pencerede açar; verilmezse not yerinde genişler.
export default function ItemNote({ note, title = null }) {
  const paragraph = useRef(null), toggle = useRef(null)
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)
  const popup = Boolean(title)
  useEffect(() => {
    const element = paragraph.current
    let active = true
    function measure() {
      if (!active) return
      // Measure the collapsed height even when the reader has expanded the note.
      element.classList.add('item-note-clamped')
      setOverflows(element.scrollHeight > element.clientHeight + 1)
      if (expanded && !popup) element.classList.remove('item-note-clamped')
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    document.fonts?.ready.then(measure)
    return () => { active = false; observer.disconnect() }
  }, [note, expanded, popup])
  const close = () => { setExpanded(false); requestAnimationFrame(() => toggle.current?.focus({ preventScroll: true })) }
  return <div className="item-note-block">
    <p ref={paragraph} id={id} className={'item-note' + (expanded && !popup ? '' : ' item-note-clamped')}>{note}</p>
    {overflows && (popup
      ? <button ref={toggle} type="button" className="item-note-toggle" aria-haspopup="dialog" onClick={() => setExpanded(true)}>{t('Devamını göster')}</button>
      : <button type="button" className="item-note-toggle" aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(value => !value)}>{expanded ? t('Daha az göster') : t('Devamını göster')}</button>)}
    {popup && expanded && <NoteDialog title={title} note={note} onClose={close} />}
  </div>
}
