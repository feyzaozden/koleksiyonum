// Sayfa 1 ve 2: yeni yıl kolajı (yırtık kitap sayfası, balon rakamlar, etiket şeritleri, yıldız stickerlar, disko topu, dantel kalp)
module.exports = ({ hand, W }) => {
  let sd = 77
  const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646 }
  const f = v => (+v).toFixed(1)
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 5; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const star = (x, y, s, rot, cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; transform: rotate(${rot}deg); filter: drop-shadow(0 1.5px 1px rgb(0 0 0 / .35)); z-index: 4; overflow: visible"><path d="M12 1.5 l3.1 6.6 7.2 .9 -5.3 5 1.4 7.1 -6.4 -3.6 -6.4 3.6 1.4 -7.1 -5.3 -5 7.2 -.9 Z" fill="url(#gstar)" stroke="#A97B1E" stroke-width=".6" stroke-linejoin="round"/><path d="M12 4 l1.6 3.6" stroke="#FFF6CF" stroke-width="1.2" stroke-linecap="round" opacity=".8"/></svg>`
  const tape = (txt, style) => `<span class="dymo" style="${style}">${txt}</span>`
  // Yırtık kenarlı kâğıt
  const torn = (pts) => `polygon(${pts.map(([x, y]) => `${f(x)}% ${f(y)}%`).join(', ')})`
  const jag = (x1, y1, x2, y2, n, amp) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x1 + (x2 - x1) * t + (i % 2 ? amp : -amp) * (r() * .8 + .2), y1 + (y2 - y1) * t + (r() - .5) * amp * 2] })
  const bookText = `Bazı yıllar takvimden çok daha uzun sürer. Bir film biter ama sahneleri günlerce peşimizden gelir; bir kitabın son sayfasını çeviririz ama karakterleri sofrada, otobüste, uykuya dalmadan hemen önce yanımızda oturmaya devam eder. Bu ajanda tam da o yüzden var. Her izlediğin, okuduğun, dinlediğin şey küçük bir iz bıraktı ve biz o izleri sayfa sayfa topladık. Kış akşamlarında yarım bıraktığın diziler, yaz tatilinde bir solukta bitirdiğin romanlar, yağmurlu bir pazar günü tekrar tekrar dinlediğin o albüm; hepsi burada, hepsi senin. Şimdi sayfaları çevirme zamanı. Yeni yıl yeni sayfalar, yeni sayfalar yeni hikâyeler demek. Hazırsan başlayalım. `
  const printed = `<div style="font: 7.4px/1.42 Georgia, 'Times New Roman', serif; color: rgb(43 37 32 / .62); text-align: justify; hyphens: auto">${bookText.repeat(4)}</div>`

  // Sulu boya disko topu
  const disco = (cx, cy, R) => {
    const pal = ['#E86A8A', '#F2A65A', '#F6D06B', '#7FC8A9', '#6FA8DC', '#8E7CC3', '#D8E9F3', '#F7C5D5', '#3D5A98', '#C0504D', '#A8C686', '#EEF1F4', '#5BB0C9', '#E9B4D2']
    let t = ''
    const rows = 16
    for (let i = 0; i < rows; i++) {
      const la1 = -90 + i * 180 / rows, la2 = la1 + 180 / rows, mid = (la1 + la2) / 2 * Math.PI / 180
      const n = Math.max(6, Math.round(40 * Math.cos(mid)))
      for (let j = 0; j < n; j++) {
        const lo1 = -180 + j * 360 / n + (i % 2) * 180 / n, lo2 = lo1 + 360 / n
        if (lo2 < -90 || lo1 > 90) continue
        const L1 = Math.max(-90, lo1), L2 = Math.min(90, lo2)
        const P = (la, lo) => { const a = la * Math.PI / 180, o = lo * Math.PI / 180; return [cx + R * Math.cos(a) * Math.sin(o), cy - R * Math.sin(a)] }
        const q = [P(la1, L1), P(la1, L2), P(la2, L2), P(la2, L1)]
        t += `<path d="M${q.map(p => p.map(f).join(' ')).join(' L')} Z" fill="${pal[Math.floor(r() * pal.length)]}" fill-opacity="${f(.55 + r() * .4)}"/>`
      }
    }
    return `<defs><radialGradient id="dLight" cx=".33" cy=".28" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#1B2347" stop-opacity=".45"/></radialGradient>
<filter id="wc" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3.5"/></filter>
<clipPath id="dClip"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath></defs>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="#F3F4F6"/>
<g clip-path="url(#dClip)"><g filter="url(#wc)" stroke="#F7F7F4" stroke-width="1.4">${t}</g></g>
<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#dLight)"/>
<circle cx="${cx}" cy="${cy}" r="${R - .8}" fill="none" stroke="#C9CED6" stroke-width="1.6"/>`
  }
  const glint = (x, y, s, d) => `<path class="glint" style="animation-delay: -${d}s" d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z" fill="#fff"/>`

  // Yaldızlı balon rakamlar
  const digits = { 2: 'M15 36 C15 13 57 12 57 36 C57 55 15 70 15 96 H59', 0: 'M37 14 C11 14 13 96 37 96 C61 96 63 14 37 14 Z', 7: 'M13 16 H60 L30 96' }
  const balloon = (d, x, y, rot, delay) => `<svg class="bob" width="74" height="168" viewBox="0 0 74 168" aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; --r: ${rot}deg; animation-delay: -${delay}s; z-index: 3; overflow: visible">
<path d="M37 104 q-6 22 4 40 q8 14 -2 26" fill="none" stroke="#E9D8C8" stroke-width="1.2" stroke-opacity=".9"/>
<path d="${digits[d]}" fill="none" stroke="#2A0F1E" stroke-opacity=".35" stroke-width="27" stroke-linecap="round" stroke-linejoin="round" transform="translate(4 6)" filter="url(#bshadow)"/>
<path d="${digits[d]}" fill="none" stroke="url(#rosegold)" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>
<path d="${digits[d]}" fill="none" stroke="#7A3A2A" stroke-opacity=".28" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" transform="translate(4 4)" filter="url(#bsoft)"/>
<path d="${digits[d]}" fill="none" stroke="#FFF1E6" stroke-opacity=".55" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" transform="translate(-4 -4)" filter="url(#bsoft)"/>
<path d="${digits[d]}" fill="none" stroke="#FFFFFF" stroke-opacity=".9" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(-6 -6)" stroke-dasharray="26 40 10 60"/>
<path d="M33 101 l4 7 l4 -7 Z" fill="#C98C72"/>
</svg>`

  // Dantel kalp
  const heart = 'M100 168 C24 112 2 74 20 42 C38 12 84 14 100 46 C116 14 162 12 180 42 C198 74 176 112 100 168 Z'
  const sc = (s) => `translate(100 92) scale(${s}) translate(-100 -92)`
  const lace = `<svg width="200" height="180" viewBox="0 0 200 180" aria-hidden="true" style="position: absolute; left: 0; top: 0; overflow: visible; filter: drop-shadow(0 3px 4px rgb(0 0 0 / .35))">
<defs><pattern id="laceHoles" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#F8F5EE"/><circle cx="4.5" cy="4.5" r="2" fill="#D9D3C6"/><circle cx="0" cy="0" r="1" fill="#D9D3C6"/><circle cx="9" cy="9" r="1" fill="#D9D3C6"/></pattern>
<pattern id="denim" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="6" height="6" fill="#4F7FB3"/><path d="M0 1 H6 M0 4 H6" stroke="#6E9CCB" stroke-width="1"/><path d="M2 0 V6" stroke="#3B6698" stroke-width=".6"/></pattern></defs>
<path d="${heart}" fill="#F8F5EE" stroke="#F8F5EE" stroke-width="20" stroke-dasharray=".1 9.5" stroke-linecap="round" transform="${sc(1.06)}"/>
<path d="${heart}" fill="url(#laceHoles)" transform="${sc(1.06)}"/>
<path d="${heart}" fill="none" stroke="#CFC7B6" stroke-width="1.2" stroke-dasharray="2 3" transform="${sc(.86)}"/>
<path d="${heart}" fill="url(#denim)" transform="${sc(.78)}"/>
<path d="${heart}" fill="none" stroke="#F8F5EE" stroke-width="1.4" stroke-dasharray="3 3" transform="${sc(.74)}"/>
</svg>`
  const word = (t, x, y, rot, size = 21) => `<span class="cutword" style="left: ${x}px; top: ${y}px; transform: rotate(${rot}deg); font-size: ${size}px; clip-path: ${torn([[0, 6], [4, 0], [30, 4], [62, 0], [100, 5], [97, 50], [100, 96], [70, 100], [38, 95], [6, 100], [0, 60], [3, 30]])}">${t}</span>`

  // ---- Sayfa 1 ----
  const tornLeft = torn([[0, 0], [62, 0], ...jag(62, 0, 48, 100, 18, 3.2), [0, 100]])
  const page1 = `<div class="paper left" style="background: radial-gradient(circle, #8DB6E6 0 16px, transparent 16.6px) 0 0 / 72px 72px, radial-gradient(circle, #8DB6E6 0 16px, transparent 16.6px) 36px 36px / 72px 72px, #12172A; color: #fff">
<div style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; clip-path: ${tornLeft}; background: #F3EBDD; padding: 14px 120px 14px 16px; box-sizing: border-box; overflow: hidden; z-index: 1; filter: drop-shadow(2px 0 2px rgb(0 0 0 / .4))">${printed}</div>
<span style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; clip-path: ${tornLeft}; z-index: 1; background: linear-gradient(90deg, transparent 50%, rgb(60 40 20 / .12)), radial-gradient(60% 40% at 30% 70%, rgb(160 110 60 / .12), transparent)"></span>
<svg width="${W}" height="250" viewBox="0 0 ${W} 250" aria-hidden="true" style="position: absolute; left: 0; top: 0; z-index: 2; overflow: visible">
<path d="M196 0 V40" stroke="#D9DDE4" stroke-width="1.4"/><rect x="190" y="38" width="12" height="8" rx="2" fill="#B8BEC8"/>
<g class="spin">${disco(196, 128, 82)}</g>
${glint(150, 92, 10, 0)}${glint(236, 160, 7, .7)}${glint(214, 76, 5, 1.3)}${glint(130, 176, 6, 1.9)}
</svg>
<div style="position: absolute; left: 14px; top: 34px; z-index: 3; padding: 10px 16px 8px; background: #FFF8EC; box-shadow: 0 3px 6px rgb(0 0 0 / .3); transform: rotate(-5deg); ${hand}; line-height: .9; text-align: center">
<span class="washi" style="left: 34px; top: -10px; width: 60px; height: 18px; transform: rotate(4deg); background: repeating-linear-gradient(45deg, #F2B6B6 0 7px, #FADADA 7px 14px)"></span>
<span style="display: block; font-size: 36px; font-weight: 700; color: #C2365A">Mutlu</span><span style="display: block; font-size: 36px; font-weight: 700; color: #C2365A">yıllar,</span><span style="display: block; font-size: {{y.nameFs}}px; font-weight: 700; color: #1F4D3A; margin-top: 4px">{{y.name}}!</span></div>
<div style="position: absolute; left: 22px; top: 238px; width: 200px; height: 180px; z-index: 3; transform: rotate(-5deg)">${lace}
${word('her içerik', 44, 52, -3)}${word('bir hikâye,', 54, 82, 2, 23)}${word('her hikâye', 40, 112, -2)}${word('bir anı.', 70, 140, 3, 19)}</div>
${tape('2026 BİTTİ', 'left: 196px; top: 236px; transform: rotate(5deg)')}
${tape('SIRADA NE VAR?', 'left: 190px; top: 262px; transform: rotate(-3deg)')}
${star(20, 160, 22, 12)}${star(286, 30, 26, -10, 'twk')}${star(252, 300, 18, 20)}${star(296, 352, 24, -16, 'twk')}${star(212, 412, 20, 8)}${star(14, 418, 18, -20, 'twk')}${star(124, 200, 14, 30)}${star(300, 214, 14, 0)}
${pnum(1, '#F3EBDD')}
</div>`

  // ---- Sayfa 2 ----
  const tornTop = torn([[0, 0], [100, 0], [100, 22], ...jag(100, 22, 0, 32, 20, 1.4)])
  const page2 = `<div class="paper right" style="background: radial-gradient(55% 40% at 18% 22%, #F08A5D, transparent 72%), radial-gradient(45% 45% at 85% 18%, #D9467E, transparent 70%), radial-gradient(60% 45% at 25% 85%, #7A2C6A, transparent 72%), radial-gradient(45% 40% at 88% 88%, #F4B45E, transparent 70%), radial-gradient(40% 30% at 60% 55%, #B5367A, transparent 70%), #4A1D3A; color: #fff">
<span class="noise" style="opacity: .25"></span>
${Array.from({ length: 26 }, (_, i) => `<span style="position: absolute; left: ${(i * 71) % 310 + 10}px; top: ${(i * 113) % 300 + 150}px; width: ${i % 3 ? 7 : 5}px; height: ${i % 3 ? 3 : 5}px; border-radius: ${i % 3 ? 1 : 50}px; background: ${['#FFE08A', '#8DB6E6', '#FFFFFF', '#7FD3B4', '#F7A8C4'][i % 5]}; transform: rotate(${(i * 47) % 180}deg); opacity: .85"></span>`).join('')}
<div style="position: absolute; inset: 0; clip-path: ${tornTop}; background: #F3EBDD; padding: 14px 18px; box-sizing: border-box; overflow: hidden; z-index: 1; filter: drop-shadow(0 2px 2px rgb(0 0 0 / .4))">${printed}</div>
<div style="position: absolute; left: 22px; top: 18px; z-index: 2; ${hand}; font-size: 22px; font-weight: 700; color: #A3303B; background: #F3EBDD; padding: 0 8px; transform: rotate(-3deg)">yeni yıl · yeni sayfalar</div>
<span style="position: absolute; left: 50%; top: 170px; width: 300px; height: 170px; margin-left: -150px; border-radius: 50%; background: radial-gradient(closest-side, rgb(255 225 200 / .45), transparent); z-index: 2"></span>
${balloon(2, 14, 176, -8, 0)}${balloon(0, 88, 160, 4, .8)}${balloon(2, 162, 178, -3, 1.6)}${balloon(7, 238, 164, 7, 2.3)}
<div style="position: absolute; left: 24px; top: 362px; z-index: 4; display: grid; gap: 7px; justify-items: start">
${tape('YENİ YILDA', 'position: relative; transform: rotate(-2deg)')}
${tape('YENİ HİKÂYELER', 'position: relative; transform: rotate(1.5deg); margin-left: 18px')}
${tape('SENİ BEKLİYOR', 'position: relative; transform: rotate(-1deg); margin-left: 6px')}
</div>
${star(26, 62, 24, -12, 'twk')}${star(300, 60, 20, 16)}${star(284, 300, 26, -6, 'twk')}${star(200, 410, 20, 22)}${star(122, 318, 16, -18)}${star(16, 300, 18, 8, 'twk')}${star(300, 410, 16, -4)}
${pnum(2, '#F3EBDD')}
</div>`

  const defs = `<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs>
<linearGradient id="gstar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0A8"/><stop offset=".45" stop-color="#E8B83E"/><stop offset=".7" stop-color="#C99228"/><stop offset="1" stop-color="#F4D06A"/></linearGradient>
<linearGradient id="rosegold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FDE6D6"/><stop offset=".25" stop-color="#E9A98C"/><stop offset=".5" stop-color="#B7705A"/><stop offset=".72" stop-color="#F5CDB6"/><stop offset="1" stop-color="#9E5A46"/></linearGradient>
<filter id="bshadow"><feGaussianBlur stdDeviation="3"/></filter><filter id="bsoft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
</defs></svg>`

  const css = `.dymo{position:absolute;z-index:4;display:inline-block;padding:4px 10px 3px;background:#111;color:#F4F4F0;font:700 12px/1.2 'Courier New',monospace;letter-spacing:.2em;text-shadow:0 1px 0 rgb(255 255 255 / .25),0 -1px 0 rgb(0 0 0 / .6);box-shadow:0 2px 3px rgb(0 0 0 / .35);border-radius:2px;white-space:nowrap}
.cutword{position:absolute;padding:2px 9px 4px;background:#F6F1E4;color:#141210;font-family:Georgia,'Times New Roman',serif;font-weight:700;line-height:1;white-space:nowrap;box-shadow:0 1px 2px rgb(0 0 0 / .3)}
.bob{transform:rotate(var(--r));animation:bob 4.2s ease-in-out infinite}
@keyframes bob{0%,100%{transform:translateY(0) rotate(var(--r))}50%{transform:translateY(-7px) rotate(calc(var(--r) * -.4))}}
.glint{transform-box:fill-box;transform-origin:50% 50%;animation:glint 2.4s ease-in-out infinite}
@keyframes glint{0%,100%{transform:scale(.2);opacity:0}45%{transform:scale(1);opacity:1}70%{transform:scale(.6);opacity:.6}}
.twk{animation:twk 3s ease-in-out infinite}
@keyframes twk{50%{filter:drop-shadow(0 0 6px rgb(255 220 120 / .9)) drop-shadow(0 1.5px 1px rgb(0 0 0 / .35))}}`
  return { page1, page2, defs, css, pnum }
}
