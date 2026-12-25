// Yılın özeti: tam ekran oda ve ajanda. Tasarım tuvalindeki şablon (generated/) aynen çalışır; veri kişinin kendi yılıdır.
// Şablonun CSS'i sitenin geri kalanına karışmasın diye her şey bir shadow root içinde kurulur.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/700.css'
import { DCLogic, mountTemplate } from './dcRuntime.js'
import { t } from '../i18n/index.js'

// Müzik açık depoda durmaz (lisansı izin vermiyor); yönetici Profilim'den yükler, sunucu veritabanından verir.
const musicUrl = '/api/collection/year-summary/music'

const SIZE = { desktop: [1200, 700], mobile: [390, 844] }
// Telefon ve dar ekranlarda dikey oda; geniş ekranda masaüstü oda.
const pickVariant = () => (window.innerWidth <= 760 || (window.innerWidth < window.innerHeight && window.innerWidth < 900)) ? 'mobile' : 'desktop'

const HOST_CSS = `
:host{all:initial;position:fixed;inset:0;z-index:2147483000;display:block;background:#0D0A08;color:#F4EDE2;font-family:'Onest Variable',system-ui,sans-serif}
.ys-wrap{position:absolute;left:50%;top:50%;transform-origin:0 0}
.ys-wrap .ph{border-radius:0}
.ys-close{position:absolute;left:16px;top:16px;z-index:10;width:44px;height:44px;border-radius:50%;border:1px solid rgb(255 255 255 / .2);background:rgb(20 14 10 / .6);color:#F4EDE2;display:grid;place-items:center;cursor:pointer;padding:0}
.ys-close:hover{background:rgb(20 14 10 / .85)}
.ys-close:focus-visible{outline:3px solid #FFE3A0;outline-offset:3px}
.ys-close[hidden]{display:none}
.ys-badge{position:absolute;left:50%;top:14px;transform:translateX(-50%);z-index:10;padding:6px 12px;border-radius:999px;background:#FFE3A0;color:#2A1B5E;font:600 12px/1.2 'Onest Variable',system-ui,sans-serif;white-space:nowrap;pointer-events:none}
.ys-status{position:absolute;inset:0;display:grid;place-items:center;font:500 15px/1.4 'Onest Variable',system-ui,sans-serif;color:#C9BBA8}
`
const CLOSE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'

/** summary: { year, preview, data }; intro: açılış bileti gösterilsin mi; onIntroSeen: bilet görüldüğünde; onClose */
export default function YearSummaryView({ summary, intro, onIntroSeen, onClose }) {
  const host = useRef(null)
  const closeRef = useRef(onClose), seenRef = useRef(onIntroSeen)
  closeRef.current = onClose; seenRef.current = onIntroSeen
  useEffect(() => {
    const root = host.current.shadowRoot || host.current.attachShadow({ mode: 'open' })
    root.innerHTML = ''
    const variant = pickVariant(), [w, h] = SIZE[variant]
    const style = document.createElement('style'); style.textContent = HOST_CSS
    const wrap = document.createElement('div'); wrap.className = 'ys-wrap'; wrap.style.width = w + 'px'; wrap.style.height = h + 'px'
    const status = document.createElement('div'); status.className = 'ys-status'; status.setAttribute('role', 'status'); status.textContent = t('Ajandan hazırlanıyor…')
    const close = document.createElement('button'); close.type = 'button'; close.className = 'ys-close'; close.setAttribute('aria-label', t('Yılın özetini kapat')); close.innerHTML = CLOSE_ICON
    close.addEventListener('click', () => closeRef.current())
    root.append(style, status, wrap, close)
    if (summary.preview) { const badge = document.createElement('div'); badge.className = 'ys-badge'; badge.textContent = t('Önizleme: yılın şimdiye kadarki hâli'); root.append(badge) }
    const fit = () => { const s = Math.min(window.innerWidth / w, window.innerHeight / h); wrap.style.transform = `scale(${s}) translate(-50%, -50%)` }
    fit(); window.addEventListener('resize', fit)
    let unmount = null, logic = null, alive = true
    // Esc önce açık ay kartını kapatır, kart yoksa özeti.
    const onKey = event => {
      if (event.key !== 'Escape') return
      if (logic?.state?.openMonth >= 0) logic.setState({ openMonth: -1 })
      else closeRef.current()
    }
    document.addEventListener('keydown', onKey)
    const lastFocus = document.activeElement
    const load = variant === 'mobile' ? import('./generated/mobile.js') : import('./generated/desktop.js')
    load.then(mod => {
      if (!alive) return
      const css = document.createElement('style'); css.textContent = mod.css; root.insertBefore(css, wrap)
      // Şablonun mantığı belgeyi document üzerinden arar; burada shadow root'ta arasın.
      const doc = new Proxy(document, { get(target, key) { if (key === 'getElementById') return id => root.getElementById(id); const v = Reflect.get(target, key); return typeof v === 'function' ? v.bind(target) : v } })
      const Logic = mod.createLogic(DCLogic, doc)
      logic = new Logic({ data: summary.data, intro: Boolean(intro), musicUrl, onIntroSeen: () => seenRef.current?.() })
      unmount = mountTemplate(wrap, mod.html, logic, () => {
        // Telefonda kitap açıkken üstte kendi "odaya dön" düğmesi var; kapatma düğmesi odada görünür.
        close.hidden = variant === 'mobile' && logic.state.mScr === 'book' && logic.state.intro === 'off'
      })
      status.remove()
      close.focus({ preventScroll: true })
    }).catch(() => { if (alive) status.textContent = t('Yılın özeti yüklenemedi. Tekrar dene.') })
    const scroll = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      alive = false
      window.removeEventListener('resize', fit); document.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = scroll
      logic?.destroy?.(); unmount?.(); root.innerHTML = ''
      lastFocus?.focus?.({ preventScroll: true })
    }
  }, [summary, intro])
  return createPortal(<div ref={host} role="dialog" aria-modal="true" aria-label={t('{year} özetin', { year: summary.year })} />, document.body)
}
