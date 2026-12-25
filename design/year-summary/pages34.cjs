// Sayfa 3 (yılın sayıları) ve sayfa 4 (her ayın içerikleri, sihirli hediye kutuları)
module.exports = ({ hand, W, H }) => {
  let sd = 991
  const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646 }
  const f = v => (+v).toFixed(1)
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 6; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const star = (x, y, s, rot, cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; transform: rotate(${rot}deg); filter: drop-shadow(0 1.5px 1px rgb(0 0 0 / .35)); z-index: 5; overflow: visible"><path d="M12 1.5 l3.1 6.6 7.2 .9 -5.3 5 1.4 7.1 -6.4 -3.6 -6.4 3.6 1.4 -7.1 -5.3 -5 7.2 -.9 Z" fill="url(#gstar)" stroke="#A97B1E" stroke-width=".6" stroke-linejoin="round"/></svg>`
  const tape = (txt, style) => `<span class="dymo" style="${style}">${txt}</span>`
  const washi = (style, c1, c2) => `<span class="washi" style="${style}; background: repeating-linear-gradient(45deg, ${c1} 0 7px, ${c2} 7px 14px)"></span>`

  // Gazeteden kesilmiş harfler
  const ransomPal = [['#111', '#FFF'], ['#FFE45C', '#111'], ['#FFFFFF', '#C2185B'], ['#2E6FD8', '#FFF'], ['#F6F1E4', '#111'], ['#E8476A', '#FFF'], ['#36B37E', '#111'], ['#FF8C42', '#111']]
  const ransomFont = ["700 26px Georgia, serif", "900 25px 'Arial Black', Impact, sans-serif", "700 27px 'Courier New', monospace", "italic 700 26px 'Times New Roman', serif", "700 30px 'Caveat', cursive", "400 27px Impact, 'Arial Narrow', sans-serif"]
  const ransom = (word, x, y) => `<div style="position: absolute; left: ${x}px; top: ${y}px; display: flex; gap: 3px; align-items: center; z-index: 4">${[...word].map((c, i) => {
    const [bg, fg] = ransomPal[Math.floor(r() * ransomPal.length)]
    return `<span style="display: inline-grid; place-items: center; min-width: 26px; height: 34px; padding: 0 3px; background: ${bg}; color: ${fg}; font: ${ransomFont[(i * 5 + word.length) % ransomFont.length]}; transform: rotate(${f((r() - .5) * 12)}deg) translateY(${f((r() - .5) * 5)}px); box-shadow: 0 2px 2px rgb(0 0 0 / .3); clip-path: polygon(0 ${f(r() * 8)}%, ${f(30 + r() * 20)}% 0, 100% ${f(r() * 10)}%, ${f(96 + r() * 4)}% 100%, ${f(r() * 30)}% ${f(92 + r() * 8)}%)">${c}</span>`
  }).join('')}</div>`

  // Tırtıklı rozet sticker
  const badge = () => {
    let d = ''
    for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2, rr = i % 2 ? 62 : 70; d += (i ? ' L' : 'M') + f(75 + Math.cos(a) * rr) + ' ' + f(75 + Math.sin(a) * rr) }
    return `<svg width="150" height="150" viewBox="0 0 150 150" aria-hidden="true" style="position: absolute; left: 0; top: 0; overflow: visible; filter: drop-shadow(0 4px 4px rgb(80 0 30 / .35))">
<defs><radialGradient id="bdg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF3A0"/><stop offset=".6" stop-color="#FFD23F"/><stop offset="1" stop-color="#F2A93B"/></radialGradient><path id="arcTop" d="M28 75 A47 47 0 0 1 122 75"/></defs>
<path d="${d} Z" fill="url(#bdg)" stroke="#E0952A" stroke-width="1.2"/>
<circle cx="75" cy="75" r="54" fill="#FFF8E6"/><circle cx="75" cy="75" r="50" fill="none" stroke="#E8476A" stroke-width="1.6" stroke-dasharray="3 3.5"/>
<text font-family="'Courier New', monospace" font-weight="700" font-size="10" letter-spacing="3" fill="#C2185B"><textPath href="#arcTop" startOffset="50%" text-anchor="middle">TEBRİKLER</textPath></text>
</svg>`
  }

  // Sinema bileti
  const ticket = `<div style="position: absolute; left: 10px; top: 248px; width: 168px; height: 84px; transform: rotate(-7deg); z-index: 3; filter: drop-shadow(0 3px 3px rgb(80 0 30 / .35))">
<div style="position: absolute; inset: 0; background: radial-gradient(circle at 0 50%, transparent 9px, #E94F4F 9.5px) left / 51% 100% no-repeat, radial-gradient(circle at 100% 50%, transparent 9px, #E94F4F 9.5px) right / 51% 100% no-repeat; border-radius: 6px"></div>
<span style="position: absolute; left: 6px; right: 6px; top: 6px; bottom: 6px; border: 1.5px solid rgb(255 236 200 / .7); border-radius: 4px"></span>
<span style="position: absolute; left: 118px; top: 8px; bottom: 8px; border-left: 2px dashed rgb(255 236 200 / .8)"></span>
<div style="position: absolute; left: 18px; top: 12px; font: 700 9px/1 'Courier New', monospace; letter-spacing: .25em; color: #FFECC8">SİNEMA BİLETİ</div>
<div style="position: absolute; left: 16px; top: 22px; font: 900 44px/1 'Arial Black', Impact, sans-serif; color: #FFF6E4; text-shadow: 2px 2px 0 #9E1F2C; font-size: {{y.filmFs}}px">{{y.film}}</div>
<div style="position: absolute; left: {{y.filmLblX}}px; top: 40px; ${hand}; font-size: 22px; font-weight: 700; color: #FFF6E4">film</div>
<div style="position: absolute; left: 126px; top: 14px; width: 34px; text-align: center; font: 700 8px/1.3 'Courier New', monospace; color: #FFECC8; letter-spacing: .1em">SIRA<br><b style="font-size: 14px">26</b><br>NO<br><b style="font-size: 14px">{{y.film}}</b></div>
</div>`
  // Retro televizyon
  const tv = `<svg width="136" height="118" viewBox="0 0 136 118" aria-hidden="true" style="position: absolute; left: 190px; top: 236px; transform: rotate(5deg); z-index: 3; overflow: visible; filter: drop-shadow(0 4px 3px rgb(80 0 30 / .35))">
<defs><linearGradient id="tvBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ED3C5"/><stop offset="1" stop-color="#2A9D8F"/></linearGradient><radialGradient id="tvScreen" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#4C3A7A"/><stop offset="1" stop-color="#1B1236"/></radialGradient></defs>
<path d="M52 22 L34 2 M84 22 L104 4" stroke="#2B2B2B" stroke-width="2.6" stroke-linecap="round"/><circle cx="34" cy="2" r="3.5" fill="#E8476A"/><circle cx="104" cy="4" r="3.5" fill="#FFD23F"/>
<rect x="4" y="20" width="128" height="88" rx="16" fill="url(#tvBody)" stroke="#1F6F66" stroke-width="2"/>
<rect x="14" y="30" width="86" height="66" rx="12" fill="url(#tvScreen)" stroke="#173F3A" stroke-width="3"/>
<path d="M22 40 q20 -6 40 -4" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round" fill="none"/>
${Array.from({ length: 6 }, (_, i) => `<path d="M16 ${46 + i * 8} H98" stroke="#fff" stroke-opacity=".05"/>`).join('')}
<text x="57" y="72" text-anchor="middle" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="{{y.diziFs}}" fill="#FFE45C" style="filter: drop-shadow(0 0 4px rgb(255 228 92 / .7))">{{y.dizi}}</text><text x="57" y="89" text-anchor="middle" font-family="'Caveat', cursive" font-weight="700" font-size="16" fill="#FFF6E4">dizi</text>
<circle cx="116" cy="46" r="7" fill="#FFF6E4" stroke="#1F6F66" stroke-width="1.5"/><path d="M116 46 l4 -4" stroke="#1F6F66" stroke-width="1.6"/>
<circle cx="116" cy="66" r="5" fill="#FFF6E4" stroke="#1F6F66" stroke-width="1.5"/>
${[0, 1, 2].map(i => `<rect x="108" y="${78 + i * 5}" width="16" height="2.4" rx="1" fill="#1F6F66"/>`).join('')}
<path d="M24 108 l-6 8 M112 108 l6 8" stroke="#1F6F66" stroke-width="4" stroke-linecap="round"/>
</svg>
`
  // Kitap yığını
  const bookCols = [['#2E6FD8', '#FFE45C'], ['#F6F1E4', '#E8476A'], ['#36B37E', '#FFF6E4'], ['#9B5DE5', '#FFD23F']]
  const books = `<svg width="150" height="104" viewBox="0 0 150 104" aria-hidden="true" style="position: absolute; left: 14px; top: 352px; transform: rotate(-3deg); z-index: 3; overflow: visible; filter: drop-shadow(0 4px 3px rgb(80 0 30 / .35))">
${bookCols.map(([c, s], i) => { const y = 78 - i * 24, x = 8 + [0, 12, 4, 16][i], w = 124 - [0, 14, 6, 22][i]; return `<rect x="${x}" y="${y}" width="${w}" height="22" rx="3" fill="${c}" stroke="#1E1424" stroke-opacity=".35"/><rect x="${x + w - 8}" y="${y + 3}" width="6" height="16" rx="1" fill="#FBF4E4"/><path d="M${x + w - 8} ${y + 7} h6 M${x + w - 8} ${y + 11} h6 M${x + w - 8} ${y + 15} h6" stroke="#CFC6B4" stroke-width=".8"/><rect x="${x + 12}" y="${y + 7}" width="${w * .42}" height="8" rx="2" fill="${s}"/><path d="M${x + 4} ${y} v22" stroke="#000" stroke-opacity=".15" stroke-width="3"/>` }).join('')}
<g transform="rotate(8 126 20)"><circle cx="126" cy="20" r="21" fill="#FFF8E6" stroke="#E8476A" stroke-width="1.6" stroke-dasharray="3 3"/><text x="126" y="23" text-anchor="middle" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="{{y.kitapFs}}" fill="#C2185B">{{y.kitap}}</text><text x="126" y="35" text-anchor="middle" font-family="'Caveat', cursive" font-weight="700" font-size="12" fill="#3A0F26">kitap</text></g>
</svg>`

  // Plak ve kılıfı
  const vinyl = `<svg width="150" height="110" viewBox="0 0 150 110" aria-hidden="true" style="position: absolute; left: 178px; top: 350px; transform: rotate(-4deg); z-index: 3; overflow: visible; filter: drop-shadow(0 4px 3px rgb(80 0 30 / .35))">
<defs><radialGradient id="vin" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#333"/><stop offset=".3" stop-color="#111"/><stop offset=".31" stop-color="#2A2A2A"/><stop offset="1" stop-color="#0B0B0B"/></radialGradient>
<pattern id="sleeve" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#FF8FB1"/><rect width="5" height="12" fill="#FFD23F"/></pattern></defs>
<g class="spinrec" style="transform-origin: 92px 50px"><circle cx="92" cy="50" r="46" fill="url(#vin)"/>${[38, 32, 26].map(rr => `<circle cx="92" cy="50" r="${rr}" fill="none" stroke="#fff" stroke-opacity=".08"/>`).join('')}<path d="M70 18 A38 38 0 0 1 124 30" stroke="#fff" stroke-opacity=".22" stroke-width="3" fill="none"/><circle cx="92" cy="50" r="14" fill="#E8476A"/><circle cx="92" cy="50" r="2.5" fill="#111"/></g>
<rect x="2" y="2" width="92" height="96" rx="3" fill="url(#sleeve)" stroke="#B83A6A" stroke-opacity=".5"/>
<circle cx="48" cy="50" r="30" fill="#FFF6E4"/><circle cx="48" cy="50" r="30" fill="none" stroke="#B83A6A" stroke-width="1.4" stroke-dasharray="2 3"/>
<text x="48" y="54" text-anchor="middle" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="{{y.muzikFs}}" fill="#B83A6A">{{y.muzik}}</text><text x="48" y="70" text-anchor="middle" font-family="'Caveat', cursive" font-weight="700" font-size="15" fill="#3A0F26">müzik</text>
</svg>
`

  const page3 = `<div class="paper left" style="background: radial-gradient(circle, rgb(255 255 255 / .28) 1.3px, transparent 1.7px) 0 0 / 9px 9px, repeating-conic-gradient(from 0deg at 28% 30%, #FF7FA8 0 9deg, #FF9DBC 9deg 18deg); color: #3A0F26">
<span style="position: absolute; inset: 0; background: radial-gradient(70% 60% at 28% 30%, rgb(255 240 200 / .45), transparent 70%), linear-gradient(transparent 60%, rgb(150 20 70 / .18))"></span>
${ransom('YILIN', 20, 20)}${ransom('SAYILARI', 40, 60)}
<div style="position: absolute; left: 16px; top: 104px; width: 150px; height: 150px; z-index: 3; transform: rotate(-8deg)">${badge()}
<div style="position: absolute; left: 0; right: 0; top: 46px; text-align: center; font: 900 54px/1 'Arial Black', Impact, sans-serif; color: #C2185B; text-shadow: 2px 2px 0 #FFD23F; font-size: {{y.totalFs}}px">{{y.total}}</div>
<div style="position: absolute; left: 0; right: 0; top: 102px; text-align: center; ${hand}; font-size: 19px; font-weight: 700; color: #3A0F26">içeriklik bir yıl</div></div>
<div style="position: absolute; left: 184px; top: 118px; width: 136px; padding: 10px 10px 12px; background: #FFF8EC; box-shadow: 0 3px 5px rgb(80 0 30 / .3); transform: rotate(4deg); z-index: 3; clip-path: polygon(0 4%, 12% 0, 30% 3%, 52% 0, 78% 4%, 100% 0, 98% 40%, 100% 72%, 97% 100%, 70% 97%, 44% 100%, 18% 96%, 0 100%, 3% 60%); ${hand}; line-height: 1.05">
<span style="display: block; font-size: 20px; font-weight: 700; color: #C2185B">{{y.busyTop}}</span><span style="display: block; font-size: 36px; font-weight: 700; color: #1F4D3A">{{y.busyMonth}}</span><span style="display: block; font-size: 17px; color: #6B4A55">{{y.busySub}}</span></div>
${washi('left: 226px; top: 106px; width: 56px; height: 18px; transform: rotate(-6deg)', '#7FD3B4', '#C9F0E1')}
<svg width="60" height="40" viewBox="0 0 60 40" aria-hidden="true" style="position: absolute; left: 150px; top: 196px; z-index: 4; overflow: visible"><path d="M52 4 C44 26 26 32 8 26 M8 26 l9 -3 M8 26 l6 8" fill="none" stroke="#3A0F26" stroke-width="2" stroke-linecap="round"/></svg>
${tape('{{y.avgText}}', 'left: 164px; top: 214px; transform: rotate(-4deg); font-size: 10px')}
${ticket}${tv}${books}${vinyl}
${star(296, 22, 26, 12, 'twk')}${star(10, 96, 18, -16)}${star(170, 96, 16, 20, 'twk')}${star(300, 330, 18, -8)}${star(150, 428, 16, 14, 'twk')}
${pnum(3, '#3A0F26')}
</div>`

  // ---- Sayfa 4: sihirli hediye kutuları ----
  const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
  const filmCount = [7, 0, 6, 8, 7, 9, 11, 12, 8, 9, 0, 10]
  const films = ['Dune: Çöl Gezegeni', '', 'The Bear', 'Aftersun', 'Saatleri Ayarlama Enstitüsü', 'Past Lives', 'Blonde', 'Severance', 'Tutunamayanlar', 'Perfect Days', '', 'Kırmızı Saçlı Kadın']
  const covers = [['#D9944E', '#5E3216'], ['#9AB7D3', '#2E4A6E'], ['#5FB4C9', '#1E4E66'], ['#E59A8A', '#7A3446'], ['#C9B48A', '#4A3A22'], ['#7FC49A', '#1F5A3E'], ['#E8A23A', '#5E1E0E'], ['#6E7FE0', '#2A1E66'], ['#C7A45E', '#4E3A14'], ['#F07A6A', '#7A1E2E'], ['#7BA65E', '#24401A'], ['#E8476A', '#5E0E24']]
  const wraps = [
    ['radial-gradient(circle, rgb(255 255 255 / .6) 2px, transparent 2.5px) 0 0 / 10px 10px, #E8476A', '#FFD23F'],
    ['repeating-linear-gradient(45deg, #F6C445 0 6px, #FFDF85 6px 12px)', '#2E6FD8'],
    ['radial-gradient(circle, #FFE08A 1.6px, transparent 2.1px) 0 0 / 9px 9px, #2E6FD8', '#FF8FB1'],
    ['repeating-linear-gradient(90deg, #36B37E 0 5px, #6BD3A4 5px 10px)', '#FFF6E4'],
    ['linear-gradient(90deg, rgb(255 255 255 / .28) 50%, transparent 50%) 0 0 / 12px 12px, linear-gradient(rgb(255 255 255 / .28) 50%, transparent 50%) 0 0 / 12px 12px, #9B5DE5', '#FFE45C'],
    ['repeating-linear-gradient(-45deg, #FF8C42 0 5px, #FFB27A 5px 10px)', '#7A2CBF'],
    ['radial-gradient(circle, #fff 1.4px, transparent 1.9px) 0 0 / 8px 8px, #00A6A6', '#E8476A'],
    ['repeating-linear-gradient(0deg, #FF8FB1 0 4px, #FFC2D6 4px 8px)', '#36B37E'],
    ['linear-gradient(90deg, rgb(0 0 0 / .12) 50%, transparent 50%) 0 0 / 14px 14px, linear-gradient(rgb(0 0 0 / .12) 50%, transparent 50%) 0 0 / 14px 14px, #FFD23F', '#C2185B'],
    ['radial-gradient(circle, #FFD23F 1.6px, transparent 2.1px) 0 0 / 10px 10px, #C2185B', '#FFF6E4'],
    ['repeating-linear-gradient(45deg, #6E7FE0 0 6px, #9AA6F0 6px 12px)', '#FFD23F'],
    ['radial-gradient(circle, rgb(255 255 255 / .7) 2px, transparent 2.5px) 0 0 / 11px 11px, #36B37E', '#E8476A']
  ]
  const kraft = ['repeating-linear-gradient(90deg, rgb(90 60 30 / .08) 0 1px, transparent 1px 5px), linear-gradient(160deg, #D2AE84, #B48A5E)', '#7A5A3A']
  const gifts = months.map((m, i) => { const empty = !filmCount[i]; return { m, n: filmCount[i], empty, film: films[i], cover: `linear-gradient(160deg, ${covers[i][0]}, ${covers[i][1]})`, wrap: empty ? kraft[0] : wraps[i][0], rib: empty ? kraft[1] : wraps[i][1], x: 10 + (i % 3) * 104, y: 98 + Math.floor(i / 3) * 88 } })
  const burstStars = Array.from({ length: 8 }, (_, k) => { const a = k / 8 * Math.PI * 2, d = 34 + (k % 2) * 10; return `<span class="bstar" style="--dx: ${f(Math.cos(a) * d)}px; --dy: ${f(Math.sin(a) * d - 10)}px; background: ${['#FFE45C', '#FFFFFF', '#FF8FB1', '#7FD3B4'][k % 4]}"></span>` }).join('')
  const giftTpl = `<sc-for list="{{gifts}}" as="g"><button onClick="{{g.toggle}}" aria-label="{{g.label}}" aria-expanded="{{g.exp}}" class="gbox" style="left: {{g.x}}px; top: {{g.y}}px">
<span class="gglow" style="opacity: {{g.glowOp}}"></span>
<span class="gposter" style="background: {{g.cover}}; transform: {{g.posterT}}; opacity: {{g.posterOp}}"><span class="gptitle">{{g.film}}</span></span>
<span class="gbody" style="background: {{g.wrap}}"><span class="grib" style="background: {{g.rib}}"></span></span>
<span class="glid" style="background: {{g.wrap}}; transform: {{g.lidT}}"><span class="grib" style="background: {{g.rib}}"></span><span class="gbow" style="color: {{g.rib}}"></span></span>
<span class="gburst" style="animation: {{g.burst}}">${burstStars}</span>
<span class="gnote" style="transform: {{g.noteT}}; opacity: {{g.noteOp}}">mola<br>ayı</span>
<span class="gtag"><b>{{g.m}}</b> <span style="opacity: {{g.infoOp}}">· {{g.countText}}</span></span>
<span class="gtitle" style="opacity: {{g.infoOp}}">{{g.titleText}}</span>
</button></sc-for>`
  const page4 = `<div class="paper right" style="background: radial-gradient(60% 40% at 80% 10%, rgb(155 93 229 / .55), transparent 70%), radial-gradient(60% 45% at 10% 90%, rgb(0 166 166 / .45), transparent 70%), radial-gradient(40% 30% at 50% 50%, rgb(232 71 106 / .25), transparent 70%), #141B3C; color: #FFF6E4">
<span style="position: absolute; inset: 0; background: radial-gradient(circle, #FFE9A8 0 1px, transparent 1.5px) 0 0 / 23px 29px, radial-gradient(circle, #FFFFFF 0 .8px, transparent 1.2px) 11px 14px / 31px 23px; opacity: .55"></span>
<div style="position: absolute; left: 20px; top: 16px; z-index: 3; padding: 6px 14px 8px; background: #FFF8EC; color: #2A1E66; transform: rotate(-3deg); box-shadow: 0 3px 6px rgb(0 0 0 / .4); clip-path: polygon(0 6%, 20% 0, 50% 5%, 80% 0, 100% 6%, 98% 50%, 100% 94%, 70% 100%, 40% 95%, 10% 100%, 0 92%, 2% 50%); ${hand}; line-height: .95">
<span style="display: block; font-size: 27px; font-weight: 700">her ayın içerikleri</span></div>
${washi('left: 60px; top: 8px; width: 60px; height: 18px; transform: rotate(5deg)', '#FFD23F', '#FFF0A8')}
<div style="position: absolute; left: 24px; top: 66px; z-index: 3; ${hand}; font-size: 18px; color: #FFE9A8">kutulara dokun ✦ her ayın en sevdiğin içeriği</div>
<button onClick="{{openAll}}" class="dymo" style="left: 226px; top: 42px; transform: rotate(4deg); cursor: pointer; border: 0">{{openAllText}}</button>
${giftTpl}
${star(302, 74, 18, 14, 'twk')}${star(8, 96, 14, -10)}${star(300, 440, 16, 8, 'twk')}
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none; z-index: 1">${Array.from({ length: 7 }, (_, i) => `<path class="glint" style="animation-delay: -${(i * .5).toFixed(1)}s" d="${(() => { const x = 30 + (i * 53) % 290, y = 100 + (i * 97) % 340, s = 4 + i % 3 * 2; return `M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z` })()}" fill="#FFF6D6"/>`).join('')}</svg>
${pnum(4, '#FFE9A8')}
</div>`

  const css = `.gbox{position:absolute;width:96px;height:88px;padding:0;border:0;background:transparent;cursor:pointer;z-index:2;font:inherit}
.gbox:focus-visible{outline:2px solid #FFE45C;outline-offset:2px;border-radius:10px}
.gglow{position:absolute;left:8px;top:-12px;width:80px;height:70px;border-radius:50%;background:radial-gradient(closest-side,rgb(255 228 140 / .75),transparent);transition:opacity .6s ease}
.gposter{position:absolute;left:31px;top:6px;width:34px;height:48px;border-radius:2px 4px 4px 2px;box-shadow:0 3px 6px rgb(0 0 0 / .45),inset 2px 0 0 rgb(0 0 0 / .2);overflow:hidden;transition:transform .9s cubic-bezier(.2,1.4,.4,1) .15s,opacity .4s ease .15s}
.gptitle{position:absolute;left:3px;right:3px;bottom:3px;font:700 5.5px/1.15 Georgia,serif;color:rgb(255 255 255 / .92);text-transform:uppercase;letter-spacing:.03em}
.gposter::before{content:"";position:absolute;left:4px;right:4px;top:5px;height:1.5px;background:rgb(255 255 255 / .55)}
.gposter::after{content:"";position:absolute;left:50%;top:44%;width:12px;height:12px;margin:-6px;border-radius:50%;background:rgb(255 255 255 / .3)}
.gbody{position:absolute;left:22px;top:24px;width:52px;height:30px;border-radius:3px;box-shadow:inset -8px 0 0 rgb(0 0 0 / .16),inset 0 6px 0 rgb(0 0 0 / .12),0 4px 6px rgb(0 0 0 / .45)}
.gbody .grib{position:absolute;left:50%;top:0;bottom:0;width:8px;margin-left:-4px;box-shadow:inset -2px 0 0 rgb(0 0 0 / .15)}
.glid{position:absolute;left:18px;top:14px;width:60px;height:12px;border-radius:3px;box-shadow:inset 0 -3px 0 rgb(0 0 0 / .18),0 2px 3px rgb(0 0 0 / .35);transform-origin:50% 100%;transition:transform .7s cubic-bezier(.3,1.6,.5,1)}
.glid .grib{position:absolute;left:50%;top:0;bottom:0;width:8px;margin-left:-4px}
.gbow{position:absolute;left:50%;top:-11px;width:0;height:0}
.gbow::before,.gbow::after{content:"";position:absolute;top:0;width:14px;height:11px;border:3.5px solid currentColor;border-radius:50% 50% 40% 40%;box-sizing:border-box}
.gbow::before{right:0;transform:rotate(-20deg)}.gbow::after{left:0;transform:rotate(20deg)}
.gburst{position:absolute;left:48px;top:20px;width:0;height:0;opacity:0}
.bstar{position:absolute;left:-4px;top:-4px;width:8px;height:8px;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);transform:translate(var(--dx),var(--dy))}
@keyframes burst{0%{opacity:1;transform:scale(.2)}60%{opacity:1}100%{opacity:0;transform:scale(1.25)}}
.gtag{position:absolute;left:0;right:0;top:56px;text-align:center;font-family:'Caveat',cursive;font-size:15px;color:#FFF6E4;white-space:nowrap;line-height:1}
.gtag b{font-weight:700;color:#FFE45C}
.gtitle{position:absolute;left:0;right:0;top:70px;text-align:center;font:700 14px/1.05 'Caveat',cursive;color:#FFFFFF;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .4s ease .3s}
.gnote{position:absolute;left:24px;top:4px;width:48px;padding:5px 0 4px;background:#FFF8EC;color:#7A5A3A;font:700 13px/.95 'Caveat',cursive;text-align:center;box-shadow:0 2px 4px rgb(0 0 0 / .4);transition:transform .9s cubic-bezier(.2,1.4,.4,1) .15s,opacity .4s ease .15s}
.spinrec{animation:spinrec 6s linear infinite}
@keyframes spinrec{to{transform:rotate(360deg)}}`

  const meta = { months, filmCount, films, gifts: gifts.map(g => ({ m: g.m, n: g.n, empty: g.empty, film: g.film, cover: g.cover, wrap: g.wrap, rib: g.rib, x: g.x, y: g.y })) }
  return { page3, page4, css, meta }
}
