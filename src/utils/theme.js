// Görünüm: Açık / Koyu / Sistem. Varsayılan Sistem: data-theme yazılmaz, tokens.css cihazın ayarını izler.
// Seçim tarayıcıda saklanır; giriş sayfası (backend/pages/auth.js) aynı kaydı okur.
import { useSyncExternalStore } from 'react'

export const THEME_KEY = 'koleksiyonum-theme'
const MODES = ['light', 'dark', 'system']
const listeners = new Set()

function readStored() {
  try { const value = localStorage.getItem(THEME_KEY); return MODES.includes(value) ? value : 'system' } catch { return 'system' }
}
let current = typeof localStorage !== 'undefined' ? readStored() : 'system'

function apply(mode) {
  if (typeof document === 'undefined') return
  if (mode === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = mode
}
apply(current)

export function setTheme(mode) {
  if (!MODES.includes(mode) || mode === current) return
  current = mode
  try { if (mode === 'system') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, mode) } catch { /* saklanamazsa yalnızca bu açılışta geçerli */ }
  apply(mode)
  listeners.forEach(listener => listener())
}

// Başka sekmede seçilirse bu sekme de uyar.
if (typeof window !== 'undefined') window.addEventListener('storage', event => {
  if (event.key !== THEME_KEY) return
  current = readStored(); apply(current); listeners.forEach(listener => listener())
})

const subscribe = listener => { listeners.add(listener); return () => listeners.delete(listener) }
export const useTheme = () => useSyncExternalStore(subscribe, () => current, () => 'system')
