// Yılın özetini açan yer: zil, profil kartı, e-postadaki #yilin-ozeti bağlantısı ve yeni yıldaki ilk giriş.
// İlk girişte açılış bileti bir kez gösterilir; sonra özet yıl boyunca zilden ve profilden açılır.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { OPEN_EVENT, readYearSummary, writeYearSummary } from './yearSummaryClient.js'

const YearSummaryView = lazy(() => import('./YearSummaryView.jsx'))
const HASH = '#yilin-ozeti'

export default function YearSummaryHost({ user }) {
  const [view, setView] = useState(null)
  const busy = useRef(false)
  const show = useCallback(async ({ preview = false, auto = false } = {}) => {
    if (busy.current) return
    busy.current = true
    try {
      if (preview) { const { summary } = await readYearSummary('preview'); setView({ summary, intro: true }); return }
      const { summary } = await writeYearSummary('open')
      setView({ summary, intro: auto || !summary.intro_seen })
    } catch { /* özet henüz yoksa ya da yüklenemezse sessizce açılmaz */ }
    finally { busy.current = false }
  }, [])
  useEffect(() => {
    if (!user?.id) { setView(null); return }
    const controller = new AbortController()
    readYearSummary('status', controller.signal).then(status => {
      if (controller.signal.aborted || !status.available) return
      if (location.hash === HASH || !status.intro_seen) show({ auto: !status.intro_seen })
    }).catch(() => {})
    const onOpen = event => show(event.detail || {})
    const onHash = () => { if (location.hash === HASH) show() }
    window.addEventListener(OPEN_EVENT, onOpen); window.addEventListener('hashchange', onHash)
    return () => { controller.abort(); window.removeEventListener(OPEN_EVENT, onOpen); window.removeEventListener('hashchange', onHash) }
  }, [user?.id, show])
  const close = () => {
    setView(null)
    if (location.hash === HASH) history.replaceState(null, '', location.pathname + location.search)
  }
  const introSeen = () => { if (!view?.summary.preview) writeYearSummary('intro-seen').catch(() => {}) }
  if (!view) return null
  return <Suspense fallback={null}><YearSummaryView summary={view.summary} intro={view.intro} onIntroSeen={introSeen} onClose={close} /></Suspense>
}
