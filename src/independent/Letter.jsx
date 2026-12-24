// Aylık mektup: Ana sayfadaki zarf kartı ve açılan mektup penceresi.
import { useEffect, useRef, useState } from 'react'
import { Mail } from 'lucide-react'
import { DateText } from '../components/ui'
import { letterLabel, letterTeaser, letterTitle } from '../utils/letterText'
import { LetterStory } from './LetterStory'
import { writeLetter } from './letterClient'
import { t } from '../i18n/index.js'

/** Zarf çizimi; small = karttaki küçük hâli. */
function Envelope({ small = false }) {
  return <span className={'letter-envelope' + (small ? ' is-small' : '')} aria-hidden="true">
    <span className="letter-envelope-back" />
    <span className="letter-envelope-front" />
    <span className="letter-envelope-flap" />
    <span className="letter-envelope-seal" />
  </span>
}

/** Ana sayfanın en üstündeki kutu: zarf, başlık, kısa özet ve "Mektubu aç". */
export function LetterCard({ letter, onOpen }) {
  if (!letter) return null
  const opened = Boolean(letter.opened_at)
  return <section className="letter-card" aria-labelledby="letter-card-title">
    <Envelope small />
    <div className="letter-card-body">
      <p className="letter-card-meta"><DateText value={letter.created_at} /> · {t('Aylık mektup')}</p>
      <h2 id="letter-card-title">{letterTitle(letter.period)}</h2>
      <p className="letter-card-teaser">{letterTeaser(letter)}</p>
    </div>
    <button type="button" className={(opened ? 'btn-cancel' : 'btn-save') + ' letter-card-button'} onClick={() => onOpen(letter)}>
      <Mail aria-hidden="true" />{opened ? t('Tekrar oku') : t('Mektubu aç')}
    </button>
  </section>
}

/** Mektup penceresi. İlk açılışta önce kapalı zarf görünür; "Zarfı aç" deyince kapak açılır, sahneler yukarı çıkar. */
export function LetterDialog({ letter, name, onOpened, onGo, onClose }) {
  const dialog = useRef(null), sealButton = useRef(null), closeRef = useRef(onClose)
  closeRef.current = onClose
  const [stage, setStage] = useState(letter.opened_at ? 'letter' : 'envelope')
  useEffect(() => {
    const element = dialog.current, opener = document.activeElement
    element.showModal()
    if (stage === 'envelope') sealButton.current?.focus()
    return () => { if (element.open) element.close(); if (opener?.isConnected) opener.focus() }
    // Pencere bir kez açılır; aşama değişince yeniden açılmaz.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  function unseal() {
    setStage('opening')
    // Önizleme kaydedilmez; açıldı bilgisi yalnızca gerçek mektupta yazılır.
    if (!letter.preview) writeLetter('open', { id: letter.id }).then(data => onOpened?.(data.letter)).catch(() => {})
  }
  return <dialog ref={dialog} className={'letter-dialog is-' + stage} aria-label={letterLabel(letter.period)}
    onCancel={event => { event.preventDefault(); closeRef.current() }}
    onClick={event => { if (event.target === dialog.current) closeRef.current() }}>
    <div className="letter-stage">
      {stage !== 'letter' && <div className="letter-sealed">
        <Envelope />
        {stage === 'envelope' && <div className="letter-sealed-actions">
          <button type="button" className="btn-save" ref={sealButton} onClick={unseal}>{t('Zarfı aç')}</button>
          <button type="button" className="btn-cancel" onClick={onClose}>{t('Kapat')}</button>
        </div>}
      </div>}
      {stage !== 'envelope' && <LetterStory letter={letter} name={name} onGo={onGo} onClose={onClose}
        onAnimationEnd={event => { if (event.target === event.currentTarget) setStage('letter') }} />}
    </div>
  </dialog>
}
