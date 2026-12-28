import { recordError } from './errorLog.js'

// Saatte bir: e-postası 7 gündür doğrulanmayan boş kayıtları siler, kullanıcı adı yeniden kullanılabilir.
export function startAccountCleanup(pool, { every = 3600000, log = console } = {}) {
  let running = false
  const tick = async () => {
    if (running) return
    running = true
    try {
      const removed = (await pool.query('SELECT accounts.purge_unverified() AS removed')).rows[0]?.removed
      if (removed) log.log(`Unverified sign-ups removed: ${removed}`)
    } catch (error) { await recordError(pool, { source: 'Doğrulanmamış kayıt temizliği', error, log }) }
    finally { running = false }
  }
  tick()
  const timer = setInterval(tick, every)
  timer.unref?.()
  return () => clearInterval(timer)
}
