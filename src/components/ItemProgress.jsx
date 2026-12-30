import { useEffect, useRef, useState } from 'react'
import { progressError, progressPatch } from '../utils/progress'
import { datesFromForm, displayDate, localToday } from '../utils/itemDates'
import DateField from './DateField'
import { t } from '../i18n/index.js'

export function ProgressDialog({ item, finish, onClose, onSave }) {
  const dialog = useRef(null)
  const locked = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState(() => structuredClone(item.progress || {}))
  const [endDate, setEndDate] = useState(displayDate(localToday()))
  const isSeries = item.category === 'dizi'
  // Bitirirken yalnızca tarih sorulur; kalınan yer "İlerleme ekle" penceresindedir.
  const validation = finish ? '' : progressError(draft, item.category)
  useEffect(() => {
    const previous = document.activeElement
    const element = dialog.current
    element.showModal()
    return () => { element.close(); if (previous?.isConnected) previous.focus() }
  }, [])
  function number(key, label, optional = false) {
    return <label className="progress-field">{label}{optional ? t(' (isteğe bağlı)') : ''}
      <input type="text" inputMode="numeric" maxLength={7} value={draft[key] ?? ''} disabled={busy}
        onChange={(event) => { if (/^\d*$/.test(event.target.value)) setDraft({ ...draft, [key]: event.target.value === '' ? null : Number(event.target.value) }) }} />
    </label>
  }
  async function save(event) {
    event.preventDefault()
    if (locked.current) return
    locked.current = true; setBusy(true); setError('')
    try {
      let patch
      if (!finish) patch = progressPatch(item, draft)
      else {
        if (!endDate) throw new Error(t('Bitiş tarihini gir.'))
        const dates = datesFromForm({ start_date: displayDate(item.start_date), end_date: endDate })
        patch = { status: 'bitti', end_date: dates.end_date, ...(!isSeries && draft.total ? { progress: { ...draft, position: draft.total } } : {}) }
      }
      await onSave(item.id, patch)
      onClose()
    } catch (err) { setError(err.message || t('İlerleme kaydedilemedi.')) }
    finally { locked.current = false; setBusy(false) }
  }
  return <dialog className="delete-dialog progress-dialog" ref={dialog} aria-labelledby="progress-title" onCancel={(event) => { event.preventDefault(); if (!locked.current) onClose() }}>
    <form onSubmit={save}>
      <h2 id="progress-title">{finish ? t('Bitti olarak işaretle') : t('İlerlemeyi güncelle')}</h2>
      <p>{item.title}</p>
      <fieldset disabled={busy}>
        {finish ? null : isSeries ? <>
          <div className="progress-fields">{number('season', t('Bulunduğun sezon'))}{number('position', t('Bulunduğun bölüm'))}</div>
          {number('seasons', t('Toplam sezon'), true)}
          <label className="progress-field">{t('Bu sezonun toplam bölüm sayısı (isteğe bağlı)')}
            <input type="text" inputMode="numeric" maxLength={7} disabled={!draft.season} value={draft.episodes?.[draft.season] ?? ''}
              onChange={(event) => {
                if (!/^\d*$/.test(event.target.value)) return
                const episodes = { ...draft.episodes }
                if (event.target.value) episodes[draft.season] = Number(event.target.value)
                else delete episodes[draft.season]
                setDraft({ ...draft, episodes })
              }} />
          </label>
          <button className="btn-cancel" type="button" disabled={!draft.season || (draft.seasons != null && draft.season >= draft.seasons)}
            onClick={() => setDraft({ ...draft, season: draft.season + 1, position: 1 })}>{t('Sonraki sezona geç')}</button>
        </> : <div className="progress-fields">
          {number('position', item.category === 'kitap' ? t('Kaldığın sayfa') : t('Kaldığın dakika'))}
          {number('total', item.category === 'kitap' ? t('Toplam sayfa') : t('Toplam dakika'), true)}
        </div>}
        {finish && <div className="progress-field">
          <span>{t('Bitiş tarihi')}</span>
          <DateField label={t('Bitiş tarihi')} value={endDate} onChange={setEndDate} min={item.start_date} calendarMin="" max={localToday()} />
          {item.start_date && <small>{t('Kayıtlı başlangıç tarihi:')}{' '}{displayDate(item.start_date)}</small>}
        </div>}
      </fieldset>
      {(validation || error) && <p className="auth-error" role="alert">{validation || error}</p>}
      <div className="modal-actions">
        <button className="btn-cancel" type="button" disabled={busy} onClick={onClose}>{t('Vazgeç')}</button>
        <button className="btn-save" disabled={busy || Boolean(validation)}>{busy ? t('Kaydediliyor…') : finish ? t('Evet, bitirdim') : t('Kaydet')}</button>
      </div>
    </form>
  </dialog>
}

export default function ItemProgress({ item, isOwner, onSave, bar = true }) {
  const [mode, setMode] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [undo, setUndo] = useState(null)
  const locked = useRef(false)
  const p = item.progress || {}
  const series = item.category === 'dizi'
  const lastEpisode = p.episodes?.[p.season] != null && p.position >= p.episodes[p.season]
  useEffect(() => {
    if (!undo) return
    const timer = setTimeout(() => setUndo(null), 10000)
    return () => clearTimeout(timer)
  }, [undo])
  async function advance(revert = false) {
    if (locked.current) return
    locked.current = true; setBusy(true); setError('')
    try {
      const patch = revert ? undo : progressPatch(item, { ...p, position: p.position + 1 })
      await onSave(item.id, patch)
      setUndo(revert ? null : { progress: p, status: item.status })
    } catch (err) { setError(err.message || t('İlerleme kaydedilemedi.')) }
    finally { locked.current = false; setBusy(false) }
  }
  // Özet metni kartta gösterilir (progressSummary); burada yalnızca eylem ve ilerleme çubuğu var.
  if (!isOwner && item.status === 'bitti') return null
  return <div className="item-progress">
    {isOwner && item.status !== 'bitti' && <button type="button" className="progress-primary" disabled={busy} onClick={() => {
      if (series && p.position != null && !lastEpisode) advance()
      else { setUndo(null); setMode('edit') }
    }}>{p.position == null ? t('İlerleme ekle') : series && !lastEpisode ? t('Bölümü bitirdim') : t('İlerlemeyi güncelle')}</button>}
    {bar && item.status !== 'bitti' && !series && p.position != null && p.total > 0 && <progress value={p.position} max={p.total} aria-label={t('{title} ilerlemesi', { title: item.title })} />}
    {undo && <span className="progress-undo" role="status">{t('Bölüm güncellendi.')}{' '}<button type="button" disabled={busy} onClick={() => advance(true)}>{t('Geri al')}</button></span>}
    {error && <p className="auth-error" role="alert">{error}</p>}
    {mode && <ProgressDialog item={item} finish={mode === 'finish'} onClose={() => setMode(null)} onSave={onSave} />}
  </div>
}
