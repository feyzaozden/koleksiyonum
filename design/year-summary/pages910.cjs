// Sayfa 9: "Hangi hikâye sensin?" kişilik testi, retro bir bilgisayar ekranında; sorular tek tek gelir
// Sayfa 10: sonuç kazı kazan kartının altında; 6 hikâye türü, her biri kendi kapağıyla. Sonuç yalnızca cevaplardan çıkar.
module.exports = ({ hand, W, H }) => {
  const f = v => (+v).toFixed(1)
  const ink = '#1C1A1A'
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 6; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const gstar = (x, y, s, rot) => `<svg width="${s}" height="${s}" viewBox="0 0 40 40" aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; z-index: 6; transform: rotate(${rot}deg); filter: drop-shadow(0 3px 2px rgb(60 40 0 / .35)); pointer-events: none; overflow: visible">
<defs><linearGradient id="gs${x}${y}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF2B0"/><stop offset=".45" stop-color="#E7B53C"/><stop offset="1" stop-color="#9C6A14"/></linearGradient></defs>
<path d="M20 2 C22 10 24 14 38 15 C27 20 26 24 30 38 C24 30 16 30 10 38 C14 24 13 20 2 15 C16 14 18 10 20 2 Z" fill="url(#gs${x}${y})" stroke="#9C6A14" stroke-width=".8" stroke-linejoin="round"/>
<path d="M20 6 C21 12 22 15 30 16" stroke="#FFFBE0" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-opacity=".8"/></svg>`
  const bubble = (x, y, txt, rot = 0, bg = '#FFB3D1') => `<div style="position: absolute; left: ${x}px; top: ${y}px; z-index: 6; transform: rotate(${rot}deg); padding: 5px 12px 6px; border-radius: 10px; background: ${bg}; font: 500 12px/1 Onest, sans-serif; color: ${ink}; box-shadow: 0 2px 4px rgb(0 0 0 / .12); pointer-events: none">${txt}<span style="position: absolute; left: 12px; bottom: -6px; width: 12px; height: 8px; background: ${bg}; clip-path: polygon(0 0, 100% 0, 10% 100%)"></span></div>`

  // ---------- Test verisi ----------
  const T = { G: 'Gizem', M: 'Macera', R: 'Romantik', B: 'Bilim kurgu', D: 'Dram', K: 'Komedi' }
  const Q = [
    ['Bir hikâyenin en sevdiğin anı?', [['Final sahnesi', 'D', 'R'], ['İlk cümle', 'M', 'B'], ['Bölüm sonundaki merak', 'G', 'M'], ['Beklenmedik bir sürpriz', 'B', 'K']]],
    ['Bir hikâyede kim olurdun?', [['Baş kahraman', 'M', 'R'], ['Kahramanın sırdaşı', 'R', 'D'], ['Gizemli yabancı', 'G', 'B'], ['Herkesi güldüren', 'K', 'M']]],
    ['Bir hikâye seni ne zaman kaybeder?', [['Yavaş başlarsa', 'M', 'K'], ['Sonunu baştan tahmin edersem', 'G', 'B'], ['Sonu kötü bağlanırsa', 'R', 'D'], ['Hiç gülümsetmezse', 'K', 'R']]],
    ['Hikâyen nerede geçsin?', [['Yağmurlu bir şehir', 'G', 'D'], ['Uzak bir gezegen', 'B', 'G'], ['Küçük bir sahil kasabası', 'R', 'K'], ['Eski bir köşk', 'D', 'G']]],
    ['Bir içeriği bitirince ilk ne yaparsın?', [['Teorileri okurum', 'B', 'G'], ['Hemen sıradakine geçerim', 'K', 'M'], ['Günlerce düşünürüm', 'D', 'R'], ['Birine anlatırım', 'M', 'K']]],
    ['Duygusal bir sahnede sen?', [['Hemen ağlarım', 'R', 'D'], ['Belli etmem', 'B', 'G'], ['Gülerim', 'K', 'M'], ['Sessizce düşünürüm', 'D', 'B']]]
  ]
  const quizMeta = Q.map(([q, opts]) => ({ q, o: opts.map(o => ({ t: o[0], p: o[1], s: o[2] })) }))

  // ---------- Sayfa 9 ----------
  const optCols = ['#FFC8DD', '#CDB4F6', '#B8EBD8', '#FFE58F']
  const chevL = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>'
  const dots = i => `<span style="display: flex; gap: 4px">${Q.map((_, k) => `<span style="width: 7px; height: 7px; border-radius: 50%; border: 1.2px solid ${ink}; background: ${k < i ? '#E8478E' : k === i ? '#FFC8DD' : '#fff'}; box-sizing: border-box"></span>`).join('')}</span>`
  const qBlocks = Q.map(([q, opts], i) => `<div class="qv" style="display: {{q${i}D}}">
<div style="display: flex; align-items: center; gap: 7px; height: 22px">
<button onClick="{{qBack}}" class="w98 wico" aria-label="Önceki soru">${chevL}</button>
<span style="font: 700 10px/1 Onest, sans-serif; color: #8A2B5C">soru ${i + 1}/${Q.length}</span>${dots(i)}</div>
<div class="qtext" style="display: flex; align-items: center">${q}</div>
<div class="qopts">${opts.map((o, j) => `<button onClick="{{q${i}o${j}}}" aria-pressed="{{q${i}s${j}}}" class="qopt" style="background: ${optCols[j]}; animation-delay: ${.5 + j * .12}s">${o[0]}</button>`).join('')}</div>
</div>`).join('')

  const screen = `<div class="scr" style="left: 37px; top: 151px; width: 266px; height: 180px">
<div class="scr-bar"><span style="display: flex; align-items: center; gap: 5px"><svg width="10" height="10" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.5-9.5-9C.8 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3 2-1.8 3.5-3 5.5-3C21 5 23.2 8.6 21.5 12 19 16.5 12 21 12 21z" fill="#fff"/></svg>hikaye.exe</span>
<span style="display: flex; gap: 3px">${['–', '□', '×'].map(c => `<span class="w98" style="width: 13px; height: 11px; font: 700 8px/9px Onest, sans-serif; text-align: center; color: ${ink}">${c}</span>`).join('')}</span></div>
<div class="scr-nav">${['ana sayfa', 'test', 'sonuç', 'arkadaşlar'].map((t, i) => `<span style="padding: 2px 6px; border-radius: 3px; border: 1px solid ${i === 1 ? '#E8478E' : '#C9A3BC'}; background: ${i === 1 ? '#E8478E' : '#fff'}; color: ${i === 1 ? '#fff' : '#8A2B5C'}">${t}</span>`).join('')}</div>
<div class="scr-body">
<div class="qv" style="display: {{qsD}}; text-align: center; padding-top: 10px">
<div class="qtitle">Hangi hikâye sensin?</div>
<div style="margin-top: 6px; font: 500 10.5px/1.35 Onest, sans-serif; color: #6E3A58">${Q.length} soru · cevaplarına göre<br>bir hikâye türü çıkacak</div>
<button onClick="{{qStart}}" class="w98 wbtn" style="margin-top: 12px">Başla</button></div>
${qBlocks}
<div class="qv" style="display: {{qdD}}; text-align: center; padding-top: 6px">
<div style="display: flex; align-items: center; gap: 7px; height: 22px"><button onClick="{{qBack}}" class="w98 wico" aria-label="Önceki soru">${chevL}</button>${dots(Q.length)}</div>
<div class="qtitle" style="margin-top: 6px">Sonucun hazır!</div>
<div style="margin-top: 6px; font: 500 11px/1.35 Onest, sans-serif; color: #6E3A58">yan sayfadaki kartı kazı,<br>hangi hikâye olduğunu gör</div>
<div class="qarrow" style="margin-top: 8px; font: 900 22px/1 'Arial Black', Impact, sans-serif; color: #E8478E">→</div></div>
</div></div>`

  const keys = (() => {
    let s = ''
    const rows = [[14, 0], [13, 6], [12, 10], [11, 14]]
    rows.forEach(([n, off], r) => { for (let k = 0; k < n; k++) s += `<rect x="${f(14 + off + k * 18.2)}" y="${8 + r * 8.2}" width="15.6" height="6.4" rx="1.6" fill="url(#keyG)" stroke="#B9BCC4" stroke-width=".5"/>` })
    s += `<rect x="78" y="${8 + 4 * 8.2}" width="112" height="6.4" rx="1.6" fill="url(#keyG)" stroke="#B9BCC4" stroke-width=".5"/>`
    for (let k = 0; k < 3; k++) for (let r = 0; r < 4; r++) s += `<rect x="${f(272 + k * 9)}" y="${8 + r * 8.2}" width="7.4" height="6.4" rx="1.4" fill="url(#keyG)" stroke="#B9BCC4" stroke-width=".5"/>`
    return s
  })()
  const computer = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="position: absolute; inset: 0; z-index: 2; pointer-events: none">
<defs><linearGradient id="caseG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDFDFD"/><stop offset=".55" stop-color="#ECEDF0"/><stop offset="1" stop-color="#CFD2D8"/></linearGradient>
<linearGradient id="caseSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".08" stop-color="#fff" stop-opacity="0"/><stop offset=".92" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>
<linearGradient id="bezG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9BDC6"/><stop offset="1" stop-color="#9DA2AC"/></linearGradient>
<linearGradient id="neckG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9CCD2"/><stop offset=".5" stop-color="#F6F7F9"/><stop offset="1" stop-color="#B5B9C1"/></linearGradient>
<linearGradient id="keyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E4E6EA"/></linearGradient>
<filter id="pcSh" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="5"/></filter></defs>
<ellipse cx="170" cy="402" rx="118" ry="9" fill="#5A4A3A" fill-opacity=".25" filter="url(#pcSh)"/>
<path d="M150 370 H190 L196 396 H144 Z" fill="url(#neckG)"/>
<ellipse cx="170" cy="398" rx="62" ry="6" fill="url(#neckG)"/><ellipse cx="170" cy="397" rx="58" ry="4.4" fill="#F6F7F9"/>
<rect x="22" y="138" width="296" height="234" rx="22" fill="#000" fill-opacity=".18" filter="url(#pcSh)" transform="translate(0 6)"/>
<rect x="22" y="138" width="296" height="234" rx="22" fill="url(#caseG)"/>
<rect x="22" y="138" width="296" height="234" rx="22" fill="url(#caseSide)"/>
<rect x="23" y="139" width="294" height="232" rx="21" fill="none" stroke="#fff" stroke-width="1.4"/>
<rect x="31" y="145" width="278" height="192" rx="6" fill="url(#bezG)"/>
<rect x="35" y="149" width="270" height="184" rx="3" fill="#2A2630"/>
<g fill="#B5B9C1">${Array.from({ length: 7 }, (_, k) => `<circle cx="${148 + k * 7}" cy="356" r="1.5"/>`).join('')}</g>
<rect x="282" y="352" width="18" height="7" rx="3.5" fill="#DADDE2" stroke="#B5B9C1" stroke-width=".8"/><circle cx="291" cy="355.5" r="1.6" fill="#7CD992"/>
<g transform="translate(26 404)"><path d="M6 0 H282 Q288 0 288 6 V42 Q288 46 284 46 H4 Q0 46 0 42 V6 Q0 0 6 0 Z" fill="#000" fill-opacity=".15" filter="url(#pcSh)" transform="translate(0 4)"/>
<path d="M6 0 H282 Q288 0 288 6 V42 Q288 46 284 46 H4 Q0 46 0 42 V6 Q0 0 6 0 Z" fill="#F3F4F6" stroke="#D6D9DE"/>${keys}</g>
</svg>`

  const title9 = `<div style="position: absolute; left: 52px; top: 2px; z-index: 5; font: 900 46px/1 'Arial Black', Impact, sans-serif; letter-spacing: -2.5px; color: ${ink}">hangi</div>
<div class="bbox" style="position: absolute; left: 44px; top: 48px; width: 268px; height: 46px; z-index: 4"><span style="position: absolute; inset: 0; display: grid; place-items: center; font: 400 44px/1 Georgia, 'Times New Roman', serif; letter-spacing: -1px; color: #FBF6EC">hikâye</span></div>
<div style="position: absolute; right: 22px; top: 88px; z-index: 5; font: 900 46px/1 'Arial Black', Impact, sans-serif; letter-spacing: -2.5px; color: ${ink}">sensin?</div>
<svg width="18" height="22" viewBox="0 0 12 15" aria-hidden="true" style="position: absolute; left: 268px; top: 70px; z-index: 7; shape-rendering: crispEdges; filter: drop-shadow(1px 1px 0 rgb(0 0 0 / .2))"><path d="M4 0h2v5h1V4h2v1h1v1h1v1h1v5h-1v2H4v-2H3v-1H2V9H1V7h2v1h1z" fill="#FFB3D1" stroke="#1C1A1A" stroke-width=".8"/></svg>`

  const page9 = `<div class="paper left" style="color: ${ink}; background: #FAF7EE">
<span style="position: absolute; inset: 0; background-image: radial-gradient(circle, rgb(28 26 26 / .1) 1px, transparent 1.4px); background-size: 17px 17px; pointer-events: none"></span>
${title9}
${bubble(212, 10, 'kişilik testi', 3)}
${gstar(14, 38, 30, -14)}${gstar(290, 126, 30, 16)}
${computer}
${screen}
${bubble(14, 106, '6 soru', -6, '#FFB3D1')}
${pnum(9, '#8A2B5C')}
</div>`

  // ---------- Sayfa 10: 6 kapak ----------
  const cw = 190, ch = 246
  const svgC = (inner, defs) => `<svg width="${cw}" height="${ch}" viewBox="0 0 ${cw} ${ch}" aria-hidden="true" style="position: absolute; inset: 0"><defs>${defs}</defs>${inner}</svg>`
  const rain = Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 37) % 190} ${(i * 53) % 230} l-4 12" stroke="#9FB8E8" stroke-opacity=".45" stroke-width="1"/>`).join('')
  const starsC = (n, c, seed = 1) => Array.from({ length: n }, (_, i) => `<circle cx="${(i * 47 * seed + 11) % 186 + 2}" cy="${(i * 29 * seed + 7) % 150 + 4}" r="${.6 + (i % 3) * .5}" fill="${c}" fill-opacity="${.5 + (i % 2) * .4}"/>`).join('')
  const ctitle = (txt, top, style) => `<div style="position: absolute; left: 12px; right: 12px; top: ${top}px; text-align: center; ${style}">${txt}</div>`
  const covers = {
    G: { name: 'Gizem', title: 'Çözülmemiş Son', desc: 'Her hikâyenin arkasındaki sırrı merak ediyorsun. Son sahneye kadar ipuçlarını topluyor, kimseye belli etmeden tahmin yürütüyorsun.',
      html: svgC(`<rect width="190" height="246" fill="url(#gzBg)"/>${rain}
<circle cx="150" cy="100" r="15" fill="#F6EED2"/><circle cx="150" cy="100" r="34" fill="#F6EED2" fill-opacity=".12"/>
<path d="M0 190 V150 h22 v-24 h18 v34 h14 v-46 h24 v52 h12 v-30 h20 v40 h16 v-58 h22 v62 h14 v-28 h28 V190 Z" fill="#0A1226"/>
${[[30, 140], [64, 128], [104, 142], [140, 120]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="5" fill="#FFD98A" fill-opacity=".8"/>`).join('')}
<path d="M44 246 V120" stroke="#1A1F2E" stroke-width="4"/><path d="M36 120 h16 l-3 -10 h-10 Z" fill="#1A1F2E"/><circle cx="44" cy="122" r="30" fill="url(#lampG)"/>
<rect x="0" y="190" width="190" height="56" fill="#0E1730"/><path d="M20 214 h40 M90 226 h60 M30 236 h30" stroke="#FFD98A" stroke-opacity=".35" stroke-width="2"/>
<g transform="translate(118 168) rotate(-30)"><circle r="20" fill="#BFD8FF" fill-opacity=".25" stroke="url(#gzGold)" stroke-width="5"/><rect x="-4" y="22" width="8" height="30" rx="3" fill="#5A3A22"/><path d="M-10 -8 a14 14 0 0 1 12 -8" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" fill="none" stroke-linecap="round"/></g>`,
        `<linearGradient id="gzBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E1A3A"/><stop offset="1" stop-color="#2E4674"/></linearGradient><radialGradient id="lampG"><stop offset="0" stop-color="#FFE39A" stop-opacity=".8"/><stop offset="1" stop-color="#FFE39A" stop-opacity="0"/></radialGradient><linearGradient id="gzGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#D9A846"/><stop offset="1" stop-color="#8A6424"/></linearGradient>`) +
        ctitle('bir gizem hikâyesi', 14, "font: 700 8px/1 Onest, sans-serif; letter-spacing: .2em; color: #BFD0F2") + ctitle('Çözülmemiş<br>Son', 26, "font: italic 700 24px/1.04 Georgia, serif; color: #F2D08A; text-shadow: 0 2px 6px rgb(0 0 0 / .5)") },
    M: { name: 'Macera', title: 'Haritada Olmayan Yer', desc: 'Yeni bir şey denemek seni hep heyecanlandırıyor. Senin için en güzel hikâye, henüz başlamamış olan.',
      html: svgC(`<rect width="190" height="246" fill="url(#mcBg)"/><circle cx="95" cy="150" r="46" fill="#FFF2B0" fill-opacity=".9"/>
<path d="M0 170 L40 118 L70 150 L104 96 L150 160 L190 124 V246 H0 Z" fill="#8E4A9E"/><path d="M104 96 L116 114 L108 112 L100 120 L94 110 Z" fill="#fff" fill-opacity=".8"/>
<path d="M0 196 L50 150 L96 188 L140 146 L190 184 V246 H0 Z" fill="#3F6E8E"/><path d="M0 222 Q60 196 110 214 T190 206 V246 H0 Z" fill="#2A4A5E"/>
<path d="M30 236 C60 220 70 200 100 204 C130 208 132 186 150 178" fill="none" stroke="#FFF2B0" stroke-width="2.4" stroke-dasharray="4 5" stroke-linecap="round"/>
<path d="M144 172 l12 12 M156 172 l-12 12" stroke="#E8476A" stroke-width="3.4" stroke-linecap="round"/>
<g transform="translate(36 196)"><circle r="16" fill="#FFF8E6" stroke="#8A5428" stroke-width="2"/><path d="M0 -12 L4 0 L0 12 L-4 0 Z" fill="#E8476A"/><path d="M-12 0 L0 -3 L12 0 L0 3 Z" fill="#2A4A5E"/></g>`,
        `<linearGradient id="mcBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF7A45"/><stop offset=".6" stop-color="#FFB45C"/><stop offset="1" stop-color="#FFD27A"/></linearGradient>`) +
        ctitle('bir macera hikâyesi', 14, "font: 700 8px/1 Onest, sans-serif; letter-spacing: .2em; color: #7A2A10") + ctitle('Haritada<br>Olmayan Yer', 26, "font: 900 23px/1.02 'Arial Black', Impact, sans-serif; color: #fff; text-shadow: 2px 2px 0 #B8461E") },
    R: { name: 'Romantik', title: 'Kış Ortasında Bir Mektup', desc: 'Hikâyelerin kalbiyle bağ kuruyorsun. Güzel bir son, sana günlerce iyi geliyor.',
      html: svgC(`<rect width="190" height="246" fill="url(#rmBg)"/>${starsC(40, '#fff', 3)}${Array.from({ length: 24 }, (_, i) => `<circle cx="${(i * 41) % 186 + 2}" cy="${150 + (i * 23) % 90}" r="${1.2 + i % 3}" fill="#fff" fill-opacity=".7"/>`).join('')}
<g transform="translate(95 170) rotate(-8)"><rect x="-58" y="-36" width="116" height="74" rx="4" fill="#000" fill-opacity=".18" transform="translate(3 5)"/><rect x="-58" y="-36" width="116" height="74" rx="4" fill="#FFF6EC"/><path d="M-58 -36 L0 6 L58 -36" fill="none" stroke="#E7C9C0" stroke-width="2"/><path d="M-58 38 L-12 0 M58 38 L12 0" stroke="#EFD9D0" stroke-width="1.6"/>
<path d="M0 18 C-16 6 -14 -8 -5 -6 C-2 -5 0 -2 0 0 C0 -2 2 -5 5 -6 C14 -8 16 6 0 18 Z" fill="#C8323C" transform="translate(0 -2)"/></g>`,
        `<linearGradient id="rmBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7A8BF"/><stop offset="1" stop-color="#D9436A"/></linearGradient>`) +
        ctitle('bir romantik hikâye', 14, "font: 700 8px/1 Onest, sans-serif; letter-spacing: .2em; color: #7A1F3A") + ctitle('Kış Ortasında<br>Bir Mektup', 24, `${hand}; font-size: 33px; font-weight: 700; line-height: .95; color: #5A0F2A`) },
    B: { name: 'Bilim kurgu', title: "2027'den Gelen Sinyal", desc: "Aklın hep 'ya şöyle olsaydı' sorusunda. Sıradan bir hikâyede bile başka bir dünya görebiliyorsun.",
      html: svgC(`<rect width="190" height="246" fill="url(#bkBg)"/>${starsC(46, '#E8FFF6', 2)}
<circle cx="124" cy="128" r="34" fill="url(#plG)"/><ellipse cx="124" cy="128" rx="58" ry="12" fill="none" stroke="#B8F0E0" stroke-width="3" transform="rotate(-18 124 128)"/><path d="M90 126 a34 34 0 0 0 68 0" fill="#000" fill-opacity=".18"/>
<path d="M0 214 Q95 186 190 214 V246 H0 Z" fill="#160A2E"/>
<g transform="translate(46 204)"><path d="M0 0 L-10 14 M0 0 L10 14" stroke="#9FA8C8" stroke-width="2.4"/><path d="M-20 -18 A22 22 0 0 0 16 -2 Z" fill="#C9D0E8" transform="rotate(-20)"/><circle cx="-2" cy="-10" r="2.6" fill="#E8476A"/></g>
${[16, 28, 40].map(r => `<path d="M${42 + r * .7} ${190 - r * .7} a${r} ${r} 0 0 1 ${r * .5} ${r * .2}" stroke="#7DF0C8" stroke-width="2" fill="none" stroke-opacity="${1 - r / 60}" transform="rotate(-30 46 196)"/>`).join('')}`,
        `<linearGradient id="bkBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1A0B3A"/><stop offset="1" stop-color="#0E5E6E"/></linearGradient><radialGradient id="plG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFC8DD"/><stop offset=".5" stop-color="#B57BE0"/><stop offset="1" stop-color="#4A2A8A"/></radialGradient>`) +
        ctitle('bir bilim kurgu hikâyesi', 14, "font: 700 8px/1 Onest, sans-serif; letter-spacing: .2em; color: #9FF0D8") + ctitle("2027'den<br>Gelen Sinyal", 26, "font: 400 27px/1 Impact, 'Arial Narrow', sans-serif; letter-spacing: .02em; color: #7DF0C8; text-shadow: 0 0 10px rgb(125 240 200 / .6)") },
    D: { name: 'Dram', title: 'Sessiz Kalan Sahne', desc: 'Bir hikâyeyi bitirince hemen bırakmıyorsun. Sessiz sahneler, sende en uzun kalanlar.',
      html: svgC(`<rect width="190" height="246" fill="url(#drBg)"/>
<path d="M95 60 L40 246 H150 Z" fill="url(#spotG)"/>
<path d="M0 0 H28 C24 80 34 160 18 246 H0 Z" fill="#7A1626"/><path d="M190 0 H162 C166 80 156 160 172 246 H190 Z" fill="#7A1626"/>
<path d="M8 0 C6 90 14 170 4 246 M182 0 C184 90 176 170 186 246" stroke="#4A0C16" stroke-width="5" fill="none"/>
<ellipse cx="95" cy="226" rx="50" ry="8" fill="#FFF2D0" fill-opacity=".35"/>
<g fill="#1A1012"><rect x="76" y="178" width="38" height="6" rx="2"/><rect x="76" y="150" width="5" height="34"/><rect x="109" y="150" width="5" height="34"/><rect x="76" y="148" width="38" height="5" rx="2"/><rect x="78" y="184" width="4" height="40"/><rect x="108" y="184" width="4" height="40"/></g>`,
        `<linearGradient id="drBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A0A12"/><stop offset="1" stop-color="#4A1A22"/></linearGradient><linearGradient id="spotG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF2D0" stop-opacity=".55"/><stop offset="1" stop-color="#FFF2D0" stop-opacity=".08"/></linearGradient>`) +
        ctitle('bir dram hikâyesi', 14, "font: 700 8px/1 Onest, sans-serif; letter-spacing: .2em; color: #E8B8B8") + ctitle('Sessiz Kalan<br>Sahne', 26, "font: 700 21px/1.08 Georgia, serif; color: #FFF2D0") },
    K: { name: 'Komedi', title: 'Bitmeyen Bir Bölüm Daha', desc: "Hikâyeleri de hayatı da hafif yaşıyorsun. Yanında kimse sıkılmıyor, 'bir bölüm daha' hep senin fikrin.",
      html: svgC(`<rect width="190" height="246" fill="#FFE45C"/><rect width="190" height="246" fill="url(#htK)"/>
${Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return `<path d="M95 168 L${f(95 + Math.cos(a) * 160)} ${f(168 + Math.sin(a) * 160)} L${f(95 + Math.cos(a + .2) * 160)} ${f(168 + Math.sin(a + .2) * 160)} Z" fill="#FFF3A6" fill-opacity=".7"/>` }).join('')}
<g transform="translate(95 182)">${[[-26, -40, 15], [-8, -50, 16], [12, -46, 15], [28, -36, 13], [-16, -30, 14], [6, -32, 15], [-34, -26, 11], [34, -24, 11]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFF8E6" stroke="#E8C877" stroke-width="1.4"/>`).join('')}
<path d="M-40 -24 H40 L30 52 H-30 Z" fill="#fff" stroke="#1C1A1A" stroke-width="2.4" stroke-linejoin="round"/>${[-28, -12, 4, 20].map(x => `<path d="M${x} -24 h9 l-2 76 h-8 Z" fill="#E8476A"/>`).join('')}
<path d="M-40 -24 H40" stroke="#1C1A1A" stroke-width="2.4"/><path d="M-14 8 q14 12 28 0" stroke="#1C1A1A" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="-12" cy="-4" r="3" fill="#1C1A1A"/><circle cx="12" cy="-4" r="3" fill="#1C1A1A"/></g>`,
        `<pattern id="htK" width="8" height="8" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.4" fill="#F2A93B" fill-opacity=".45"/></pattern>`) +
        ctitle('bir komedi hikâyesi', 14, "font: 700 8px/1 Onest, sans-serif; letter-spacing: .2em; color: #8A5A12") + ctitle('Bitmeyen Bir<br>Bölüm Daha', 26, "font: 900 23px/1.02 'Arial Black', Impact, sans-serif; color: #1C1A1A; text-shadow: 2px 2px 0 #fff") }
  }
  const coverBlocks = Object.entries(covers).map(([k, c]) => `<div style="display: {{cv${k}D}}">
<div class="rcover">${c.html}</div>
<div style="position: absolute; left: 0; right: 0; top: 262px; display: flex; justify-content: center"><span style="padding: 5px 14px 6px; border-radius: 999px; background: #1C1A1A; color: #FFE3EE; font: 700 13px/1 Onest, sans-serif">${c.name}</span></div>
<div style="position: absolute; left: 6px; right: 6px; top: 292px; text-align: center; font: 500 12px/1.4 Onest, sans-serif; color: ${ink}">${c.desc}</div></div>`).join('')

  const page10 = `<div class="paper right" style="color: ${ink}; background-color: #FFE6F0; background-image: linear-gradient(rgb(255 255 255 / .9) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / .9) 1px, transparent 1px); background-size: 17px 17px">
<div style="position: absolute; left: 22px; top: 6px; z-index: 5; font: 900 44px/1 'Arial Black', Impact, sans-serif; letter-spacing: -2.5px; color: ${ink}">sonucun</div>
${bubble(236, 18, 'kazı ve gör', -4, '#fff')}
${gstar(12, 46, 26, -10)}${gstar(296, 60, 22, 18)}${gstar(286, 250, 26, -16)}
<div style="position: absolute; left: 30px; top: 66px; width: 280px; height: 366px; z-index: 3">
<sc-if value="{{rNotDone}}" hint-placeholder-val="{{ true }}"><div style="position: absolute; inset: 16px 30px 40px; border: 2px dashed #E8478E; border-radius: 14px; background: rgb(255 255 255 / .55); display: grid; place-items: center; text-align: center; padding: 20px; box-sizing: border-box">
<div><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#E8478E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 22h14M5 2h14M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>
<div style="margin-top: 10px; font: 700 15px/1.3 Onest, sans-serif; color: #8A2B5C">Önce 9. sayfadaki<br>soruları cevapla</div>
<div style="margin-top: 6px; font: 500 12px/1.35 Onest, sans-serif; color: #6E3A58">sonucun bu kartın altında seni bekliyor</div></div></div></sc-if>
<sc-if value="{{rDone}}" hint-placeholder-val="{{ false }}">${coverBlocks}
<canvas id="yoScratch" width="560" height="732" aria-hidden="true" style="position: absolute; left: 0; top: 0; width: 280px; height: 366px; z-index: 8; border-radius: 16px; touch-action: none; cursor: grab; display: {{scrD}}; opacity: {{scrOp}}; transition: opacity .6s ease; background: {{scrBg}}"></canvas>
<div style="position: absolute; left: 0; right: 0; top: 150px; z-index: 9; text-align: center; pointer-events: none; display: {{scrLblD}}"><div style="font: 900 26px/1 'Arial Black', Impact, sans-serif; color: #3A2A44">kazı ve gör</div><div style="margin-top: 6px; font: 500 12px/1 Onest, sans-serif; color: #5A4A64">parmağınla ya da farenle</div></div>
</sc-if>
</div>
<sc-if value="{{rDone}}" hint-placeholder-val="{{ false }}"><div style="position: absolute; left: 0; right: 0; top: 436px; z-index: 9; display: flex; justify-content: center; gap: 8px">
<button onClick="{{revealNow}}" class="linkbtn" style="display: {{revealD}}">Kazımadan aç</button>
<button onClick="{{retake}}" class="linkbtn" style="display: {{retakeD}}">Tekrar çöz</button></div></sc-if>
${pnum(10, '#8A2B5C')}
</div>`

  const css = `.bbox{background:#1C1A1A;box-shadow:0 3px 0 rgb(0 0 0 / .15)}
.bbox::before{content:"";position:absolute;inset:0;opacity:.35;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)'/%3E%3C/svg%3E")}
.w98{background:#D9D9DE;border:0;box-shadow:inset -1.5px -1.5px 0 #6E6E78,inset 1.5px 1.5px 0 #fff,inset -3px -3px 0 #A9A9B2;color:#1C1A1A;cursor:pointer;padding:0}
.w98:active{box-shadow:inset 1.5px 1.5px 0 #6E6E78,inset -1.5px -1.5px 0 #fff}
.wico{width:24px;height:20px;display:grid;place-items:center;flex:none}
.wbtn{padding:7px 26px;font:600 12px/1 Onest,sans-serif;outline:1.5px solid #1C1A1A;outline-offset:2px}
.w98:focus-visible,.qopt:focus-visible,.linkbtn:focus-visible{outline:2px solid #E8478E;outline-offset:2px}
.scr{position:absolute;z-index:4;overflow:hidden;border-radius:2px;background:linear-gradient(180deg,#FFE9F2,#FFD3E6)}
.scr::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgb(0 0 0 / .035) 0 1px,transparent 1px 3px),radial-gradient(120% 90% at 50% 40%,transparent 60%,rgb(60 0 30 / .18));z-index:5}
.scr-bar{height:17px;display:flex;align-items:center;justify-content:space-between;padding:0 4px 0 6px;background:linear-gradient(90deg,#E8478E,#B57BE0);font:700 9px/1 Onest,sans-serif;color:#fff}
.scr-nav{display:flex;gap:4px;padding:4px 6px;font:600 7.5px/1 Onest,sans-serif;border-bottom:1px solid #F2B8D2;background:#FFF5F9}
.scr-body{position:relative;padding:4px 9px 0}
.qv{animation:qfade .25s ease both}
@keyframes qfade{from{opacity:0}}
.qtitle{font:900 17px/1.1 'Arial Black',Impact,sans-serif;letter-spacing:-.5px;color:#C2185B}
.qtext{margin-top:4px;min-height:30px;font:800 13px/1.15 Onest,sans-serif;color:#1C1A1A;animation:qwrite .55s steps(18) .1s both}
@keyframes qwrite{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}
.qopts{margin-top:5px;display:grid;grid-template-columns:1fr 1fr;gap:5px}
.qopt{height:31px;padding:2px 6px;border:1.5px solid #1C1A1A;border-radius:8px;box-shadow:2px 2px 0 #1C1A1A;font:600 10.5px/1.15 Onest,sans-serif;color:#1C1A1A;cursor:pointer;animation:qpop .3s cubic-bezier(.3,1.5,.5,1) both;transition:transform .15s ease,box-shadow .15s ease}
.qopt:hover{transform:translate(-1px,-1px);box-shadow:3px 3px 0 #1C1A1A}
.qopt[aria-pressed=true]{box-shadow:inset 0 0 0 2px #fff,2px 2px 0 #E8478E;border-color:#E8478E}
@keyframes qpop{from{opacity:0;transform:translateY(6px) scale(.94)}}
.qarrow{animation:qarr 1s ease-in-out infinite}
@keyframes qarr{50%{transform:translateX(6px)}}
.rcover{position:absolute;left:45px;top:6px;width:190px;height:246px;border-radius:3px 8px 8px 3px;overflow:hidden;box-shadow:0 10px 16px rgb(120 30 70 / .3),inset 3px 0 0 rgb(255 255 255 / .2),inset 7px 0 0 rgb(0 0 0 / .12)}
.linkbtn{height:28px;padding:0 12px;border:1.5px solid #1C1A1A;border-radius:999px;background:#fff;font:600 12px/1 Onest,sans-serif;color:#1C1A1A;cursor:pointer;box-shadow:2px 2px 0 #1C1A1A}`

  return { page9, page10, css, quizMeta, types: T }
}
