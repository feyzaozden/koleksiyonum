// Hakkında, Sık sorulan sorular, İletişim ve Gizlilik sayfaları: seçili görünüm (Açık / Koyu) ve dil uygulamayla aynı tarayıcı kaydından gelir.
(() => {
  const read = key => { try { return localStorage.getItem(key) } catch { return null } }
  const write = value => { try { localStorage.setItem('koleksiyonum-lang', value) } catch { /* saklanamazsa yalnızca bu sayfada geçerli */ } }
  const theme = read('koleksiyonum-theme')
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme
  const english = new URLSearchParams(location.search).get('dil') === 'en', saved = read('koleksiyonum-lang')
  if (!english && saved === 'en') location.replace(location.pathname + '?dil=en' + location.hash)
  else if (english && !saved) write('en')
  document.addEventListener('click', event => {
    const link = event.target.closest?.('[data-lang]')
    if (link) write(link.dataset.lang)
  })
  // Açık kaynak kutusu, dışına basınca ya da Esc ile kapanır.
  document.addEventListener('pointerdown', event => { for (const box of document.querySelectorAll('.sources[open]')) if (!box.contains(event.target)) box.open = false })
  document.addEventListener('keydown', event => { if (event.key === 'Escape') for (const box of document.querySelectorAll('.sources[open]')) { box.open = false; box.querySelector('summary').focus() } })
})()
