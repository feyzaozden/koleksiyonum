import { useEffect, useRef, useState } from 'react'
import { CircleCheck, Plus, X } from 'lucide-react'
import { formatRating } from '../utils/format'
import { ItemCover, Select } from '../components/ui'
import DateField from '../components/DateField'
import StarInput from '../components/StarInput'
import CatalogSearch from './CatalogSearch'
import MusicSearch from './MusicSearch'
import BookSearch from './BookSearch'

import { posterUrl } from '../utils/poster'
import { TABS } from '../constants/tabs'
import { datesFromForm, displayDate, itemYearError, localToday, parseDate } from '../utils/itemDates'
import { lang, locale, t } from '../i18n/index.js'

export default function ItemFormDialog({ category, item, onClose, onSave, onReload }) {
  const dialog = useRef(null)
  const saving = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)
  const [selecting, setSelecting] = useState(false)
  // Kitap kapağı: Open Library kapak numarası; null = kapak yok.
  const [cover, setCover] = useState(() => { const match = /^\/(\d+)\.jpg$/.exec(item?.category === 'kitap' ? item.poster_path || '' : ''); return match ? Number(match[1]) : null })

  const [form, setForm] = useState(() => {
    const initialStatus = category === 'muzik' ? 'bekliyor'
      : item?.end_date ? 'bitti'
      : item?.start_date && (!item?.status || item.status === 'bekliyor') ? 'devam'
      : item?.status || 'bekliyor'
    return {
      title: item?.title || '', creator: item?.creator || '', year: item?.year || '',
      status: initialStatus, note: item?.note || '', note_spoiler: Boolean(item?.note_spoiler), rating: item?.rating || null,
      start_date: displayDate(item?.start_date), end_date: displayDate(item?.end_date),
    }
  })
  useEffect(() => {
    const element = dialog.current, opener = document.activeElement, overflow = document.body.style.overflow
    element.showModal(); document.body.style.overflow = 'hidden'
    element.querySelector('input')?.focus({ preventScroll: true })
    return () => { element.close(); document.body.style.overflow = overflow; if (opener?.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  const set = (key, value) => setForm(previous => {
    // Durum değişince boşalan tarihler pencere açıkken saklanır; durum geri alınınca yerine döner
    // (Okundu → Okunuyor → Okundu yapınca girilmiş bitiş tarihi kaybolmaz).
    if (key === 'status') {
      const kept = { start_date: previous.start_date || previous.kept?.start_date || '', end_date: previous.end_date || previous.kept?.end_date || '' }
      if (value === 'bekliyor') return { ...previous, status: value, start_date: '', end_date: '', kept }
      if (value === 'devam') return { ...previous, status: value, start_date: kept.start_date, end_date: '', kept }
      // "Bitti"ye geçerken bitiş tarihi yoksa bugün önerilir; istenirse değiştirilir ya da silinir.
      return { ...previous, status: value, start_date: kept.start_date, end_date: kept.end_date || displayDate(localToday()), kept }
    }
    if (key === 'start_date') {
      const nextStatus = previous.end_date ? 'bitti' : value && previous.status === 'bekliyor' ? 'devam' : previous.status
      return { ...previous, start_date: value, status: nextStatus }
    }
    if (key === 'end_date') {
      const nextStatus = value ? 'bitti' : previous.end_date && previous.status === 'bitti' && previous.start_date ? 'devam' : previous.status
      return { ...previous, end_date: value, status: nextStatus }
    }
    return { ...previous, [key]: value }
  })
  let minimumEnd
  // Film ve dizi yalnızca katalogdan eklenir: başlık, yönetmen ve yıl seçilen kayıttan gelir.
  const catalogOnly = !item && ['film', 'dizi'].includes(category)
  // Elle eklenmiş ya da afişi olmayan katalog film/dizisi düzenlenirken katalogda aranıp posteri ve bilgileriyle bağlanabilir.
  const linkable = Boolean(item) && ['film', 'dizi'].includes(category) && (!item.source || (item.source === 'tmdb' && !posterUrl(item)))
  const catalogLocked = Boolean(selected || catalogOnly || ['tmdb','youtube','musicbrainz'].includes(item?.source))
  function choose(metadata) {
    setSelected(metadata)
    setForm(previous => ({ ...previous, title: metadata.title, creator: metadata.creator || '', year: metadata.year || '' }))
    setSelecting(false)
  }
  try { minimumEnd = parseDate(form.start_date) || undefined } catch { /* incomplete date */ }
  async function submit(event) {
    event.preventDefault()
    if (saving.current || selecting) return
    setError(null)
    try {
      const yearError = itemYearError(form.year)
      if (yearError) throw new Error(yearError)
      const dates = datesFromForm(form)
      const resolvedStatus = category === 'muzik' ? 'bekliyor'
        : dates.end_date ? 'bitti'
        : dates.start_date && form.status === 'bekliyor' ? 'devam'
        : form.status
      const payload = { category, title: form.title.trim(), creator: form.creator.trim() || null,
        year: form.year.trim() || null, status: resolvedStatus,
        note: form.note.trim() || null, note_spoiler: Boolean(form.note.trim()) && form.note_spoiler, rating: form.rating, ...dates }
      if (catalogOnly && !selected) throw new Error(category === 'dizi' ? t('Listeden bir dizi seç.') : t('Listeden bir film seç.'))
      if (!payload.title) throw new Error(t('Başlık gir.'))
      saving.current = true; setBusy(true)
      await onSave(payload, item, selected, category === 'kitap' ? cover : undefined)
      onClose()
    } catch (err) { setError(err) }
    finally { saving.current = false; setBusy(false) }
  }
  return <dialog ref={dialog} className="add-item-dialog" aria-labelledby="manual-item-title"
    onCancel={event => { event.preventDefault(); if (!saving.current) onClose() }}
    onClick={event => { if (event.target === event.currentTarget && !saving.current) { const rect = dialog.current.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose() } }}>
    <div className="add-item-dialog-heading"><h2 id="manual-item-title">{t(item ? '{label} düzenle' : '{label} ekle', { label: lang === 'en' ? TABS[category].label.toLowerCase() : TABS[category].label })}</h2><button type="button" className="icon-button" onClick={onClose} disabled={busy} aria-label={t('Kapat')}><X aria-hidden="true" /></button></div>
    <form className="add-form" onSubmit={submit}>
      {((!item && (catalogOnly || category === 'muzik')) || linkable || category === 'kitap') && <div className="catalog-box">
      {(catalogOnly || linkable) && !selected && <CatalogSearch category={category} allowManual={false} posterMode={linkable} initialQuery={linkable ? item.title : ''} onSelect={choose} onPendingChange={setSelecting} disabled={busy || selecting} />}
      {category === 'kitap' && <BookSearch disabled={busy} onSelect={book => { setForm(previous => ({ ...previous, title: book.title, creator: book.creator || '', year: book.year || '' })); if (book.cover) setCover(book.cover) }} />}
      {category === 'kitap' && cover && <div className="catalog-cover"><ItemCover item={{ category: 'kitap', poster_path: '/' + cover + '.jpg', title: form.title }} className="catalog-cover-image" alt={t('Kitap kapağı')} /><span>{t('Kitabın kapağı')}</span><button type="button" className="link-button" disabled={busy} onClick={() => setCover(null)}>{t('Kapağı kaldır')}</button></div>}
      {category==='muzik' && !selected && <MusicSearch disabled={busy} onSelect={song=>{setSelected(song);setForm(previous=>({...previous,title:song.title,creator:song.creator||'',year:song.year||''}))}}/>}
      {selecting && <p role="status">{t('İçerik bilgileri alınıyor…')}</p>}
      {selected && <p className="catalog-picked"><CircleCheck aria-hidden="true" /><span><strong>{selected.title}</strong>{' '}{t('seçildi.')}</span><button type="button" className="link-button" disabled={busy} onClick={() => { setSelected(null); if (linkable) setForm(previous => ({ ...previous, title: item.title || '', creator: item.creator || '', year: item.year || '' })) }}>{linkable ? t('Seçimi kaldır') : catalogOnly ? (category === 'dizi' ? t('Başka dizi seç') : t('Başka film seç')) : t('Seçimi kaldır, elle ekle')}</button></p>}
      <p className="catalog-hint">{linkable ? (selected ? t('Kaydedince poster eklenir; başlık, ') + TABS[category].creatorLabel.toLocaleLowerCase(locale) + t(' ve yıl katalogdan gelir. Notun, puanın ve tarihlerin korunur.') : t('Posteri yok mu? Katalogda arayıp doğru kaydı seç.')) : category === 'kitap' ? t('Seçince ad, yazar, yıl ve kapak dolar; istersen aşağıda değiştirebilirsin.') : catalogOnly ? t('Listeden seç; başlık, ') + TABS[category].creatorLabel.toLocaleLowerCase(locale) + t(' ve yıl kendiliğinden gelir.') : t('Seçince bilgiler kendiliğinden dolar. Bulamazsan aşağıya elle yaz.')}</p>
      </div>}
      <fieldset disabled={busy}>
        <div className="form-row form-row-title">
          <label>{t('Başlık')}<input readOnly={catalogLocked} required maxLength={300} value={form.title} onChange={e => set('title', e.target.value)} /></label>
          <label>{TABS[category].creatorLabel}<input readOnly={catalogLocked} maxLength={300} value={form.creator} onChange={e => set('creator', e.target.value)} /></label>
          <label>{t('Yıl')}<input readOnly={catalogLocked} inputMode="numeric" pattern="[0-9]{1,4}" maxLength={4} value={form.year} onChange={e => set('year', e.target.value.replace(/\D/g, ''))} /></label>
        </div>
        {category !== 'muzik' && <label>{t('Durum')}<Select value={form.status} onChange={e => set('status', e.target.value)}>{Object.entries(TABS[category].statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></label>}
        <label>{t('Not')}<textarea maxLength={3000} value={form.note} onChange={e => set('note', e.target.value)} /></label>
        <label className="discussion-anonymous"><input type="checkbox" checked={form.note_spoiler && Boolean(form.note.trim())} disabled={!form.note.trim()} onChange={e => set('note_spoiler', e.target.checked)} /><span>{t('Notum spoiler içeriyor')}</span></label>
        {category !== 'muzik' && <div className="form-row"><div className="form-date-group"><span className="form-date-label">{t('Başlangıç')}</span><DateField label={t('Başlangıç tarihi')} value={form.start_date} onChange={value => set('start_date', value)} max={localToday()} /></div><div className="form-date-group"><span className="form-date-label">{t('Bitiş')}</span><DateField label={t('Bitiş tarihi')} value={form.end_date} onChange={value => set('end_date', value)} min={minimumEnd} max={localToday()} /></div></div>}
        <div className="rating-row" role="group" aria-label={t('Puan, 10 üzerinden')}><span className="field-label">{t('Puan')}</span><StarInput name="manual-rating" value={form.rating} onChange={value => set('rating', value)} /><strong>{form.rating ? formatRating(form.rating) : t('Puan yok')}</strong>{form.rating != null && <button type="button" className="link-button" onClick={() => set('rating', null)}>{t('Puanı kaldır')}</button>}</div>
      </fieldset>
      {error && <div role="alert" className="auth-error"><p>{error.message}</p>{error.status === 401 && <a href="/auth#giris">{t('Giriş yap')}</a>}{item && [404, 409].includes(error.status) && <button type="button" className="btn-cancel" onClick={onReload}>{t('Vazgeç ve güncel listeyi yükle')}</button>}</div>}
      <div className="modal-actions"><button type="button" className="btn-cancel" onClick={onClose} disabled={busy}>{t('Vazgeç')}</button><button type="submit" className="btn-add" disabled={busy || selecting}>{busy ? t('Kaydediliyor…') : item ? t('Kaydet') : <><Plus aria-hidden="true" />{t('Ekle')}</>}</button></div>
    </form>
  </dialog>
}
