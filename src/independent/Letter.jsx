// Aylık mektup: Ana sayfadaki zarf kartı ve açılan mektup penceresi.
import { useEffect, useRef, useState } from 'react'
import { Mail, X } from 'lucide-react'
import { DateText, ItemCover, Rating, StatusBadge } from '../components/ui'
import { letterLabel, letterTeaser, letterText, letterTitle } from '../utils/letterText'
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

function WaitingRow({ item }) {
  return <li className="letter-waiting-row">
    <ItemCover item={item} className={item.category === 'muzik' ? 'letter-waiting-cover is-square' : 'letter-waiting-cover'} />
    <span className="letter-waiting-title">{item.title}</span>
    <StatusBadge category={item.category} status={item.status} />
  </li>
}

/** Mektup penceresi. İlk açılışta önce kapalı zarf görünür; "Zarfı aç" deyince kapak açılır, mektup yukarı çıkar. */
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
  const text = letterText(letter, name)
  const data = letter.data || {}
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
      {stage !== 'envelope' && <article className="letter-paper" onAnimationEnd={event => { if (event.target === event.currentTarget) setStage('letter') }}>
        <button type="button" className="icon-button letter-close" aria-label={t('Kapat')} onClick={onClose}><X aria-hidden="true" /></button>
        <p className="letter-date">{letter.preview ? t('Örnek mektup: bu ayın şimdiye kadarki hâli') : <DateText value={letter.created_at} />}</p>
        <h2 className="letter-greeting">{text.greeting}</h2>
        {text.intro.length > 0 && <p>{text.intro.join(' ')}</p>}
        {!text.quiet && (data.top || data.longest) && <div className="letter-facts">
          {data.top && <div className="letter-fact"><small>{text.topLabel}</small><strong>{data.top.title}</strong><Rating value={data.top.rating} /></div>}
          {data.longest && <div className="letter-fact"><small>{text.longestLabel}</small><strong>{data.longest.title}</strong><span>{text.longestDays}</span></div>}
        </div>}
        {text.friends && <p>{text.friends.before}<strong>{text.friends.title}</strong>{text.friends.after}</p>}
        {text.waitingTitle && (text.quiet ? <p>{text.waitingTitle}</p> : <h3 className="letter-subtitle">{text.waitingTitle}</h3>)}
        {data.waiting?.length > 0 && <ul className="letter-waiting">{data.waiting.map(item => <WaitingRow key={item.id} item={item} />)}</ul>}
        {text.lastYear && <div className="letter-fact is-wide"><small>{text.lastYearLabel}</small><span>{text.lastYear}</span></div>}
        <p className="letter-sign">{text.sign}<br /><strong>koleksiyonum</strong></p>
        <div className="letter-actions">
          <button type="button" className="btn-save" onClick={onGo}>{text.action}</button>
          <button type="button" className="btn-cancel" onClick={onClose}>{t('Kapat')}</button>
        </div>
      </article>}
    </div>
  </dialog>
}
