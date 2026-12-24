// Kart bulunup vurgulanana kadar kısa aralıklarla dener (liste ve yorum özeti geç gelebilir).
export function focusCard(selector, openComments) {
  let tries = 0
  const timer = setInterval(() => {
    const card = document.querySelector(selector)
    const toggle = card?.querySelector('button[aria-label^="Yorumlar ("]')
    if (card && (!openComments || toggle || tries > 20)) {
      document.querySelectorAll('.item-card.is-focused').forEach(element => element.classList.remove('is-focused'))
      card.classList.add('is-focused'); card.scrollIntoView({ block: 'center' })
      if (openComments && toggle?.getAttribute('aria-expanded') === 'false') toggle.click()
    }
    if ((card && (!openComments || toggle || tries > 20)) || ++tries > 50) clearInterval(timer)
  }, 100)
  return () => clearInterval(timer)
}
