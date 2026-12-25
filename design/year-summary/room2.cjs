// Oda 3. tur: açık renkli desenli duvar kağıdı, kadife perde ve saçak, gür çelenk, ağaç örtüsü, masa üstü süsleri (yukarıdan bakış)
module.exports = ({ f, rnd, tuft, berries }) => {
  const R = (a, b) => a + rnd() * (b - a)

  // ---------- Duvar kağıdı: açık adaçayı zemin, krem ogee kafes, içinde küçük çiçek madalyonlar ----------
  const flower = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
${[0, 45, 90, 135].map((a, i) => `<ellipse rx="${i % 2 ? 3.2 : 4.4}" ry="${i % 2 ? 7.5 : 10}" fill="${i % 2 ? '#A8B89C' : '#93A688'}" fill-opacity="${i % 2 ? .45 : .55}" transform="rotate(${a})"/>`).join('')}
<path d="M-15 0 q7 -7 13 -1 M15 0 q-7 7 -13 1" stroke="#7F9475" stroke-opacity=".45" stroke-width="1.4" fill="none"/>
<circle r="3" fill="#C9A45A" fill-opacity=".75"/><circle r="1.2" fill="#FFF6DC" fill-opacity=".8"/></g>`
  const wallDefs = `<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2E3CF"/><stop offset=".6" stop-color="#D3D7BE"/><stop offset="1" stop-color="#C2C8AC"/></linearGradient>
<filter id="wrSh" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="6"/></filter>
<pattern id="damask" width="96" height="128" patternUnits="userSpaceOnUse">
<path d="M0 0 C0 34 48 30 48 64 C48 98 96 94 96 128 M96 0 C96 34 48 30 48 64 C48 98 0 94 0 128" fill="none" stroke="#FFFFFF" stroke-opacity=".75" stroke-width="2.2"/>
<path d="M0 0 C0 34 48 30 48 64 C48 98 96 94 96 128 M96 0 C96 34 48 30 48 64 C48 98 0 94 0 128" fill="none" stroke="#B89A55" stroke-opacity=".35" stroke-width=".8" transform="translate(1.6 0)"/>
${flower(48, 0)}${flower(48, 128)}${flower(0, 64)}${flower(96, 64)}
${[[48, 64], [0, 0], [96, 0], [0, 128], [96, 128]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#C9A45A" fill-opacity=".55"/><circle cx="${x}" cy="${y}" r="5.5" fill="none" stroke="#FFFFFF" stroke-opacity=".7" stroke-width="1"/>`).join('')}
${[[24, 30], [72, 30], [24, 98], [72, 98]].map(([x, y]) => `<g fill="#9DAF92" fill-opacity=".4"><ellipse cx="${x}" cy="${y - 4}" rx="1.6" ry="3.4"/><ellipse cx="${x}" cy="${y + 4}" rx="1.6" ry="3.4"/><ellipse cx="${x - 4}" cy="${y}" rx="3.4" ry="1.6"/><ellipse cx="${x + 4}" cy="${y}" rx="3.4" ry="1.6"/></g>`).join('')}
</pattern>
<linearGradient id="wallShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3A2A1A" stop-opacity=".28"/><stop offset=".35" stop-color="#3A2A1A" stop-opacity="0"/><stop offset=".7" stop-color="#3A2A1A" stop-opacity="0"/><stop offset="1" stop-color="#3A2A1A" stop-opacity=".3"/></linearGradient>`

  // ---------- Perde: kadife paneller, altın saçaklı fırfır (valans), püsküllü bağ ----------
  const curtainDefs = `<linearGradient id="velvetP" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5C1420"/><stop offset=".35" stop-color="#8E2433"/><stop offset=".6" stop-color="#A93342"/><stop offset="1" stop-color="#6A1825"/></linearGradient>
<linearGradient id="velvetV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
<linearGradient id="swagG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6A1825"/><stop offset=".55" stop-color="#A93342"/><stop offset="1" stop-color="#7A1C2A"/></linearGradient>
<linearGradient id="goldRope" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#D9A846"/><stop offset="1" stop-color="#8A6424"/></linearGradient>`
  const tassel = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})">
<circle r="5.5" fill="url(#goldRope)"/><path d="M-4 4 h8 l2 6 h-12 Z" fill="#C9962E"/>
<path d="M-6 10 h12 l3 28 q-9 4 -18 0 Z" fill="url(#goldRope)"/>
${[-5, -2.5, 0, 2.5, 5].map(d => `<path d="M${d} 12 L${d * 1.4} 38" stroke="#8A6424" stroke-opacity=".6" stroke-width=".8"/>`).join('')}
<path d="M-6 13 h12" stroke="#FFF0B8" stroke-width="1.4"/></g>`
  const panel = () => {
    const outline = 'M10 44 H92 C88 120 72 192 58 228 C72 272 84 318 90 364 H8 C12 300 13 262 14 228 C14 160 11 100 10 44 Z'
    let folds = ''
    for (let k = 0; k <= 6; k++) {
      const t = k / 6, xt = 10 + 82 * t, xm = 14 + 44 * t, xb = 8 + 82 * t
      folds += `<path d="M${f(xt)} 46 C${f(xt - 2)} 130 ${f(xm + 4)} 190 ${f(xm)} 228 C${f(xm - 2)} 280 ${f(xb - 4)} 320 ${f(xb)} 362" fill="none" stroke="#3E0C14" stroke-opacity=".45" stroke-width="${k % 2 ? 3 : 4.5}"/>`
      folds += `<path d="M${f(xt + 5)} 46 C${f(xt + 3)} 130 ${f(xm + 7)} 190 ${f(xm + 2.5)} 228 C${f(xm + 1)} 280 ${f(xb)} 320 ${f(xb + 5)} 362" fill="none" stroke="#E0606E" stroke-opacity=".3" stroke-width="2.2"/>`
    }
    return `<g><path d="${outline}" fill="#000" fill-opacity=".25" filter="url(#blur4)" transform="translate(3 4)"/>
<path d="${outline}" fill="url(#velvetP)"/><g clip-path="url(#cpanel)">${folds}</g><path d="${outline}" fill="url(#velvetV)"/>
<path d="M92 44 C88 120 72 192 58 228 C72 272 84 318 90 364" fill="none" stroke="#E8C877" stroke-width="3.2"/>
<path d="M89 44 C85 120 69 192 55 228 C69 272 81 318 87 364" fill="none" stroke="#F6DFA0" stroke-width="5" stroke-dasharray="1.2 2.6" stroke-opacity=".9"/>
<path d="M6 222 C20 232 46 234 66 224 C70 222 72 230 66 234 C46 244 20 242 6 232 Z" fill="url(#goldRope)"/>
<path d="M8 226 C24 236 46 236 64 228" stroke="#8A6424" stroke-width="1" stroke-dasharray="3 3" fill="none"/>
${tassel(64, 232)}</g>`
  }
  const swagOutline = 'M4 40 H286 V54 C262 104 196 104 145 72 C94 104 28 104 4 54 Z'
  let swagFolds = ''
  for (let k = 1; k <= 4; k++) {
    const d = k * 9
    swagFolds += `<path d="M4 ${46 + d * .2} C28 ${86 - 40 + d * 1.15} 94 ${86 - 40 + d * 1.15} 145 ${46 + d * .55} C196 ${86 - 40 + d * 1.15} 262 ${86 - 40 + d * 1.15} 286 ${46 + d * .2}" fill="none" stroke="#3E0C14" stroke-opacity=".38" stroke-width="3"/>`
    swagFolds += `<path d="M4 ${49 + d * .2} C28 ${89 - 40 + d * 1.15} 94 ${89 - 40 + d * 1.15} 145 ${49 + d * .55} C196 ${89 - 40 + d * 1.15} 262 ${89 - 40 + d * 1.15} 286 ${49 + d * .2}" fill="none" stroke="#E0606E" stroke-opacity=".28" stroke-width="2"/>`
  }
  const bz = (p0, p1, p2, p3, t) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3
  const swagLights = Array.from({ length: 14 }, (_, i) => {
    const left = i < 7, t = ((i % 7) + .5) / 7
    const x = left ? bz(4, 28, 94, 145, t) : bz(145, 196, 262, 286, t), y = (left ? bz(54, 104, 104, 72, t) : bz(72, 104, 104, 54, t)) + 9
    return `<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="url(#bulbGlow)" class="twinkle" style="animation-delay: -${(i % 5) * .32}s"/><circle cx="${f(x)}" cy="${f(y)}" r="2" fill="${["#FFE3A0", "#FFB86B", "#FFF6D6"][i % 3]}"/>`
  }).join("")
  const rosetteG = (x, y, r = 9) => `<g transform="translate(${x} ${y})">${Array.from({ length: 10 }, (_, i) => `<ellipse rx="${r * .38}" ry="${r * .7}" fill="url(#goldRope)" transform="rotate(${i * 36}) translate(0 ${-r * .55})"/>`).join('')}<circle r="${r * .45}" fill="#B8862E"/><circle r="${r * .25}" fill="#FFF0B8"/></g>`
  const curtains = `${panel()}<g transform="translate(290 0) scale(-1 1)">${panel()}</g>
<rect x="0" y="33" width="290" height="10" rx="5" fill="url(#brass)"/>
${[[0, 1], [290, -1]].map(([x, s]) => `<g transform="translate(${x} 38) scale(${s} 1)"><rect x="-3" y="-7" width="6" height="14" rx="2" fill="#B8862E"/><circle cx="-10" r="9" fill="url(#goldRope)"/><circle cx="-12" cy="-3" r="3" fill="#FFF0B8" fill-opacity=".85"/><circle cx="-19" r="2.6" fill="#C9962E"/></g>`).join('')}
<path d="${swagOutline}" fill="#000" fill-opacity=".25" filter="url(#blur4)" transform="translate(0 5)"/>
<path d="${swagOutline}" fill="url(#swagG)"/><g clip-path="url(#cswag)">${swagFolds}</g>
<path d="M4 54 C28 104 94 104 145 72 C196 104 262 104 286 54" fill="none" stroke="#E8C877" stroke-width="3.4"/>
<path d="M4 58 C28 110 94 110 145 77 C196 110 262 110 286 58" fill="none" stroke="#F6DFA0" stroke-width="9" stroke-dasharray="1.3 2.4"/>
${swagLights}
${rosetteG(145, 70, 12)}${tassel(145, 80, .9)}${rosetteG(8, 48)}${rosetteG(282, 48)}`
  const curtainClip = `<clipPath id="cpanel"><path d="M10 44 H92 C88 120 72 192 58 228 C72 272 84 318 90 364 H8 C12 300 13 262 14 228 C14 160 11 100 10 44 Z"/></clipPath><clipPath id="cswag"><path d="${swagOutline}"/></clipPath>`

  // ---------- Çelenk: gür, katmanlı yeşillik, okaliptüs, kozalak, kuru portakal, altın top, ışıklar, kadife fiyonk ----------
  const cx = 500, cy = 106, RR = 50
  const at = (deg, r = RR) => { const a = deg * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] }
  let w = `<circle cx="${cx + 4}" cy="${cy + 7}" r="${RR}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="44" filter="url(#wrSh)"/>
<circle cx="${cx}" cy="${cy}" r="${RR}" fill="none" stroke="#173D29" stroke-width="34"/>`
  for (let i = 0; i < 170; i++) { const a = R(0, Math.PI * 2), r = RR + R(-15, 15); w += tuft(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 15, 7, ['#1D4A33', '#24563B', '#2A5E42'], 2.2, a + Math.PI / 2 + R(-.6, .6), 2.2) }
  for (let i = 0; i < 150; i++) { const a = R(0, Math.PI * 2), r = RR + R(-14, 16); w += tuft(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 12, 6, ['#2F6B4A', '#3F8560', '#4E8A6E', '#5E8C7A'], 1.8, a + Math.PI / 2 + R(-.7, .7), 1.8) }
  for (let i = 0; i < 70; i++) { const a = R(Math.PI * .9, Math.PI * 1.9), r = RR + R(-10, 12); w += tuft(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 8, 4, ['#6FA585', '#8DBE9B', '#A9C9B0'], 1.4, a + Math.PI / 2, 1.3) }
  // okaliptüs dalları
  for (const d of [15, 95, 165, 205, 335]) {
    const [x, y] = at(d, RR + 6), a = (d + 70) * Math.PI / 180
    let s = `<path d="M${f(x)} ${f(y)} l${f(Math.cos(a) * 26)} ${f(Math.sin(a) * 26)}" stroke="#6E8A78" stroke-width="1.2"/>`
    for (let k = 1; k <= 4; k++) { const px = x + Math.cos(a) * k * 6, py = y + Math.sin(a) * k * 6; s += `<ellipse cx="${f(px + Math.cos(a + 1.57) * 4 * (k % 2 ? 1 : -1))}" cy="${f(py + Math.sin(a + 1.57) * 4 * (k % 2 ? 1 : -1))}" rx="4.6" ry="3.6" fill="#A7C2B2" stroke="#7D9C89" stroke-width=".6"/>` }
    w += s
  }
  // kozalak (pul pul)
  const cone = (x, y, rot) => {
    let s = `<g transform="translate(${f(x)} ${f(y)}) rotate(${rot})"><ellipse rx="8" ry="12" fill="#4E2C16"/>`
    for (let row = 0; row < 5; row++) for (let c = 0; c < 3; c++) { const sx = (c - 1) * 5 + (row % 2) * 2.5 - 1.2, sy = -9 + row * 4.4; if (Math.abs(sx) > 7 - Math.abs(sy) * .15) continue; s += `<path d="M${f(sx - 2.6)} ${f(sy)} q2.6 3.6 5.2 0" fill="#A0683A" stroke="#3E2414" stroke-width=".7"/>` }
    return s + '</g>'
  }
  // kuru portakal dilimi
  const orange = (x, y, r = 9) => `<g transform="translate(${f(x)} ${f(y)})"><circle r="${r}" fill="#D9661C"/><circle r="${r - 1.8}" fill="#F6A73E"/>${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M0 0 L${f(Math.cos(a) * (r - 2))} ${f(Math.sin(a) * (r - 2))}" stroke="#FCE3B0" stroke-width="1"/>` }).join('')}<circle r="1.6" fill="#FCE3B0"/><circle r="${r - 1.8}" fill="none" stroke="#FCE3B0" stroke-width=".8" stroke-opacity=".8"/></g>`
  const bauble = (x, y, r, g) => `<g><circle cx="${f(x + 1.5)}" cy="${f(y + 2)}" r="${r}" fill="#000" fill-opacity=".3"/><circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="url(#${g})"/><ellipse cx="${f(x - r * .35)}" cy="${f(y - r * .4)}" rx="${f(r * .32)}" ry="${f(r * .2)}" fill="#fff" fill-opacity=".75" transform="rotate(-30 ${f(x - r * .35)} ${f(y - r * .4)})"/></g>`
  w += [[40, 30], [140, -40], [215, 60], [300, 20], [85, 80]].map(([d, rot]) => { const [x, y] = at(d, RR + 4); return cone(x, y, d + 90 + rot) }).join('')
  w += [[120, 9], [250, 8], [355, 8.5]].map(([d, r]) => { const [x, y] = at(d, RR - 6); return orange(x, y, r) }).join('')
  w += [[60, 7, 'ornG'], [180, 8, 'ornG'], [235, 6, 'ornS'], [320, 7, 'ornG'], [105, 6, 'ornS'], [10, 6.5, 'ornR'], [150, 6.5, 'ornR'], [270 + 40, 5.5, 'ornS']].map(([d, r, g]) => { const [x, y] = at(d, RR + 10); return bauble(x, y, r, g) }).join('')
  w += [70, 130, 195, 285, 345, 25].map(d => { const [x, y] = at(d, RR - 12); return berries(Math.round(x), Math.round(y)) }).join('')
  w += Array.from({ length: 18 }, (_, i) => { const [x, y] = at(i * 20 + 8, RR + (i % 2 ? 12 : -10)); return `<circle cx="${f(x)}" cy="${f(y)}" r="7" fill="url(#bulbGlow)" class="twinkle" style="animation-delay: -${(i % 6) * .3}s"/><circle cx="${f(x)}" cy="${f(y)}" r="1.9" fill="${['#FFE3A0', '#FFF6D6', '#FFB86B'][i % 3]}"/>` }).join('')
  // asma kurdelesi ve fiyonk (üstte)
  const bx = cx, by = 52
  w += `<path d="M${bx - 6} 22 H${bx + 6} V${by} H${bx - 6} Z" fill="#9E2B34"/><path d="M${bx - 6} 22 H${bx - 2} V${by} H${bx - 6} Z" fill="#fff" fill-opacity=".18"/>
<g transform="translate(${bx} ${by})">
<path d="M-4 4 C-14 14 -28 22 -42 36 l9 1 l-1 9 C-22 30 -8 18 2 6 Z" fill="#9E2430"/><path d="M4 4 C14 14 28 22 42 36 l-9 1 l1 9 C22 30 8 18 -2 6 Z" fill="#B42A35"/>
<path d="M-4 4 C-14 14 -28 22 -42 36 l9 1 l-1 9 C-22 30 -8 18 2 6 Z M4 4 C14 14 28 22 42 36 l-9 1 l1 9 C22 30 8 18 -2 6 Z" fill="url(#velvet)"/>
<path d="M0 0 C-14 -22 -46 -24 -44 -4 C-42 12 -16 10 0 0 Z" fill="#B42A35"/><path d="M0 0 C14 -22 46 -24 44 -4 C42 12 16 10 0 0 Z" fill="#C8323C"/>
<path d="M0 0 C-14 -22 -46 -24 -44 -4 C-42 12 -16 10 0 0 Z M0 0 C14 -22 46 -24 44 -4 C42 12 16 10 0 0 Z" fill="url(#velvet)"/>
<path d="M-4 -2 C-14 -12 -30 -14 -34 -6 C-24 -8 -12 -4 -4 2 Z M4 -2 C14 -12 30 -14 34 -6 C24 -8 12 -4 4 2 Z" fill="#5E1420" fill-opacity=".55"/>
<path d="M-8 -12 C-18 -18 -32 -18 -38 -10" stroke="#fff" stroke-opacity=".35" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M8 -12 C18 -18 32 -18 38 -10" stroke="#fff" stroke-opacity=".3" stroke-width="2" fill="none" stroke-linecap="round"/>
<rect x="-8" y="-8" width="16" height="15" rx="5" fill="#A3283A"/><rect x="-8" y="-8" width="16" height="6" rx="3" fill="#fff" fill-opacity=".16"/>
<path d="M-44 -4 C-42 12 -16 10 0 0 M44 -4 C42 12 16 10 0 0" stroke="#E8C877" stroke-width="1.2" fill="none" stroke-opacity=".7"/>
</g>`
  const wreath = w

  // ---------- Ağaç örtüsü (sepet yerine): kadife, yıldız işlemeli, kürk kenarlı ----------
  const sk = { cx: 1000, cy: 556, rx: 152, ry: 30 }
  let fur = ''
  for (const [k, n, rr] of [[0, 48, 7], [1, 40, 6]]) for (let i = 0; i <= n; i++) { const a = Math.PI * (i / n) + k * .03, x = sk.cx - Math.cos(a) * (sk.rx - k * 4) + R(-2, 2), y = sk.cy + Math.sin(a) * (sk.ry - k * 3) + R(-2, 2) + k * 2; fur += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr + R(0, 2.5))}" fill="url(#furG)"/>` }
  const skirt = `<ellipse cx="${sk.cx + 6}" cy="${sk.cy + 14}" rx="${sk.rx + 10}" ry="${sk.ry + 6}" fill="#000" fill-opacity=".35" filter="url(#blur6)"/>
<ellipse cx="${sk.cx}" cy="${sk.cy}" rx="${sk.rx}" ry="${sk.ry}" fill="#9A2633"/>
<ellipse cx="${sk.cx}" cy="${sk.cy}" rx="${sk.rx}" ry="${sk.ry}" fill="url(#patStar)"/>
${Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (.08 + i * .105); return `<path d="M${sk.cx} ${sk.cy - 12} L${f(sk.cx - Math.cos(a) * sk.rx * .98)} ${f(sk.cy + Math.sin(a) * sk.ry * .98)}" stroke="#4E0E18" stroke-opacity=".35" stroke-width="6" filter="url(#blur2)"/>` }).join('')}
<ellipse cx="${sk.cx}" cy="${sk.cy}" rx="${sk.rx}" ry="${sk.ry}" fill="url(#skirtShade)"/>
${fur}`
  const skirtDefs = `<radialGradient id="furG" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#F1EADF"/><stop offset="1" stop-color="#CFC4B4"/></radialGradient>
<radialGradient id="skirtShade" cx=".5" cy=".2" r=".8"><stop offset="0" stop-color="#000" stop-opacity=".45"/><stop offset=".45" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#FFB45C" stop-opacity=".12"/></radialGradient>`

  // ---------- Masa üstü süsleri (ajanda açıkken, yukarıdan bakış) ----------
  const needleTwig = (x1, y1, x2, y2, L0, cols, w0 = 2.3) => {
    const n = Math.round(Math.hypot(x2 - x1, y2 - y1) / 4.2), ang = Math.atan2(y2 - y1, x2 - x1)
    let s = `<path d="M${x1} ${y1} L${x2} ${y2}" stroke="#5A3A22" stroke-width="2.6" stroke-linecap="round"/>`
    for (let i = 1; i <= n; i++) {
      const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, L = L0 * (1 - t * .45)
      for (const side of [-1, 1]) {
        const a = ang + side * (.95 + R(-.12, .12))
        s += `<path d="M${f(x)} ${f(y)} l${f(Math.cos(a) * L)} ${f(Math.sin(a) * L)}" stroke="${cols[(i + (side > 0 ? 1 : 0)) % cols.length]}" stroke-width="${w0}" stroke-linecap="round"/>`
      }
    }
    for (let i = 2; i <= n; i += 2) { const t = i / n, x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t, a = ang - 1.05; s += `<path d="M${f(x)} ${f(y)} l${f(Math.cos(a) * L0 * .55)} ${f(Math.sin(a) * L0 * .55)}" stroke="#9CCBA9" stroke-opacity=".7" stroke-width="1" stroke-linecap="round"/>` }
    return s
  }
  const firCols = ['#1F5238', '#2F6B4A', '#3F8560', '#265C40', '#4E9468']
  const bigCone = (x, y, rot, s = 1) => {
    let g = `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><ellipse cx="3" cy="5" rx="17" ry="27" fill="#000" fill-opacity=".35" filter="url(#dkb3)"/><ellipse rx="16" ry="26" fill="#3E2212"/>`
    for (let row = 0; row < 9; row++) {
      const yy = -21 + row * 5.4, half = 15 * Math.sqrt(1 - Math.pow(yy / 27, 2)), cnt = Math.max(2, Math.round(half / 4.2))
      for (let c = 0; c < cnt; c++) { const xx = -half + (c + .5) * (2 * half / cnt) + (row % 2 ? 1.5 : -1.5); g += `<path d="M${f(xx - 4)} ${f(yy)} q4 6 8 0 q-4 -2 -8 0 Z" fill="${row < 3 ? '#B97A45' : '#9A5E30'}" stroke="#2E180A" stroke-width=".7"/>` }
    }
    return g + '</g>'
  }
  const dkBauble = (x, y, r, g1, g2, g3) => `<g><ellipse cx="${x + r * .25}" cy="${y + r * .35}" rx="${r * 1.05}" ry="${r}" fill="#000" fill-opacity=".38" filter="url(#dkb3)"/>
<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${g1})"/>
<path d="M${f(x - r * .95)} ${f(y + r * .15)} Q${x} ${f(y + r * .5)} ${f(x + r * .95)} ${f(y + r * .15)}" stroke="${g2}" stroke-width="${f(r * .14)}" fill="none" stroke-opacity=".8"/>
<path d="M${f(x - r * .9)} ${f(y - r * .28)} Q${x} ${f(y + r * .05)} ${f(x + r * .9)} ${f(y - r * .28)}" stroke="${g2}" stroke-width="${f(r * .07)}" fill="none" stroke-opacity=".7" stroke-dasharray="1 2.5"/>
<ellipse cx="${f(x - r * .38)}" cy="${f(y - r * .42)}" rx="${f(r * .34)}" ry="${f(r * .2)}" fill="#fff" fill-opacity=".8" transform="rotate(-35 ${f(x - r * .38)} ${f(y - r * .42)})"/>
<rect x="${f(x - r * .22)}" y="${f(y - r - r * .2)}" width="${f(r * .44)}" height="${f(r * .3)}" rx="1.5" fill="url(#dkBrass)"/>
<path d="M${x} ${f(y - r - r * .2)} q${f(r * .2)} ${f(-r * .3)} 0 ${f(-r * .45)} q${f(-r * .2)} ${f(r * .15)} 0 ${f(r * .45)}" stroke="${g3}" stroke-width="1.4" fill="none"/></g>`
  const deskDefs = `<filter id="dkb3" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="dkb8" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>
<radialGradient id="dkSaucer" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#FFFDF8"/><stop offset=".6" stop-color="#F1E6D2"/><stop offset="1" stop-color="#D3C1A0"/></radialGradient>
<radialGradient id="dkGlaze" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#E86A76"/><stop offset=".5" stop-color="#B52E3B"/><stop offset="1" stop-color="#6E1420"/></radialGradient>
<radialGradient id="dkCoffee" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#9A5C34"/><stop offset=".6" stop-color="#5E3018"/><stop offset="1" stop-color="#3A1C0C"/></radialGradient>
<radialGradient id="dkBrass" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".45" stop-color="#D9A846"/><stop offset="1" stop-color="#7A5416"/></radialGradient>
<radialGradient id="dkWax" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F6EBD4"/><stop offset="1" stop-color="#D8C5A2"/></radialGradient>
<radialGradient id="dkFlame"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#FFE9A0"/><stop offset=".7" stop-color="#FFB13B" stop-opacity=".7"/><stop offset="1" stop-color="#FF8A1F" stop-opacity="0"/></radialGradient>
<radialGradient id="dkGlow"><stop offset="0" stop-color="#FFD98A" stop-opacity=".55"/><stop offset=".5" stop-color="#FFB45C" stop-opacity=".18"/><stop offset="1" stop-color="#FFB45C" stop-opacity="0"/></radialGradient>
<radialGradient id="dkRed" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FF9A9A"/><stop offset=".45" stop-color="#C8323C"/><stop offset="1" stop-color="#5E0E16"/></radialGradient>
<radialGradient id="dkGold" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF4C8"/><stop offset=".45" stop-color="#E0AE48"/><stop offset="1" stop-color="#6E4A12"/></radialGradient>
<radialGradient id="dkGreen" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#9FE0BC"/><stop offset=".45" stop-color="#2F7A52"/><stop offset="1" stop-color="#0F3020"/></radialGradient>
<linearGradient id="dkCinn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8743E"/><stop offset=".5" stop-color="#8A4A22"/><stop offset="1" stop-color="#5A2C12"/></linearGradient>`

  // Sol üst: çam dalı, kozalak, kırmızı ve altın top, kurdele
  let branch = needleTwig(-20, 30, 236, 150, 20, firCols) + needleTwig(60, 66, 120, 6, 15, firCols, 2) + needleTwig(130, 108, 150, 200, 15, firCols, 2) + needleTwig(-10, 120, 70, 72, 14, firCols, 2)
  const deskBranch = `<g>${branch}
${bigCone(108, 38, 64)}${bigCone(36, 160, -20, .8)}
${berries(170, 96)}${berries(180, 104)}${berries(62, 112)}
${dkBauble(206, 188, 21, 'dkRed', '#F2D08A', '#E8C877')}${dkBauble(150, 236, 14, 'dkGold', '#FFF6DC', '#B42A35')}
<path d="M196 168 C176 146 150 150 140 132 C150 132 168 138 184 152" fill="#B42A35"/><path d="M196 168 C176 146 150 150 140 132" stroke="#fff" stroke-opacity=".3" stroke-width="1.4" fill="none"/></g>`

  // Sağ üst: tabaklı kupa, latte kalbi, buhar, tarçın ve yıldız anason
  const mx = 1070, my = 160
  const anise = (x, y, r) => `<g transform="translate(${x} ${y})">${Array.from({ length: 8 }, (_, i) => `<path d="M0 0 C${r * .25} ${-r * .35} ${r * .2} ${-r * .9} 0 ${-r} C${-r * .2} ${-r * .9} ${-r * .25} ${-r * .35} 0 0 Z" fill="#7A3E1C" stroke="#4A220C" stroke-width=".7" transform="rotate(${i * 45})"/><circle cx="0" cy="${-r * .62}" r="${r * .12}" fill="#C88A52" transform="rotate(${i * 45})"/>`).join('')}<circle r="${r * .18}" fill="#4A220C"/></g>`
  const cinnamon = (x, y, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="0" y="-5" width="58" height="10" rx="4" fill="url(#dkCinn)"/><path d="M4 -1 H54" stroke="#D49A62" stroke-opacity=".6" stroke-width="1"/><ellipse cx="58" cy="0" rx="3" ry="5" fill="#C88A52"/><path d="M58 -3 a2.4 2.4 0 1 1 -1 4" stroke="#6E3A18" stroke-width="1" fill="none"/></g>`
  const deskMug = `<g>
<circle cx="${mx + 8}" cy="${my + 12}" r="82" fill="#000" fill-opacity=".38" filter="url(#dkb8)"/>
<circle cx="${mx}" cy="${my}" r="78" fill="url(#dkSaucer)"/>
<circle cx="${mx}" cy="${my}" r="73" fill="none" stroke="#D9B45E" stroke-width="1.6"/>
<circle cx="${mx}" cy="${my}" r="58" fill="none" stroke="#C9B48E" stroke-opacity=".7" stroke-width="2"/>
${cinnamon(mx - 72, my + 36, -28)}${cinnamon(mx - 66, my + 46, -22)}${anise(mx - 30, my + 58, 11)}
<g transform="rotate(28 ${mx} ${my})"><rect x="${mx + 38}" y="${my - 13}" width="40" height="26" rx="13" fill="#000" fill-opacity=".3" filter="url(#dkb3)" transform="translate(3 4)"/><rect x="${mx + 38}" y="${my - 13}" width="40" height="26" rx="13" fill="url(#dkGlaze)"/><rect x="${mx + 46}" y="${my - 6}" width="22" height="12" rx="6" fill="#EFE3CC"/></g>
<circle cx="${mx + 3}" cy="${my + 5}" r="51" fill="#000" fill-opacity=".3" filter="url(#dkb3)"/>
<circle cx="${mx}" cy="${my}" r="50" fill="url(#dkGlaze)"/>
${Array.from({ length: 22 }, (_, i) => { const a = i / 22 * Math.PI * 2; return `<circle cx="${f(mx + Math.cos(a) * 47)}" cy="${f(my + Math.sin(a) * 47)}" r="1.6" fill="#F4E6C8" fill-opacity=".85"/>` }).join('')}
<circle cx="${mx}" cy="${my}" r="43" fill="#7E1C28"/>
<circle cx="${mx}" cy="${my}" r="40" fill="url(#dkCoffee)"/>
<circle cx="${mx}" cy="${my}" r="40" fill="none" stroke="#C48A58" stroke-opacity=".55" stroke-width="3"/>
<g transform="translate(${mx} ${my + 2})"><path d="M0 20 C-30 2 -26 -24 -9 -20 C-3 -19 0 -14 0 -11 C0 -14 3 -19 9 -20 C26 -24 30 2 0 20 Z" fill="#F4E2C6"/><path d="M0 14 C-18 2 -16 -14 -6 -12 C-2 -11 0 -8 0 -6 C0 -8 2 -11 6 -12 C16 -14 18 2 0 14 Z" fill="none" stroke="#C9965F" stroke-width="1.6"/><path d="M0 -11 V22" stroke="#C9965F" stroke-width="1.2"/></g>
<path d="M${mx - 34} ${my - 26} A43 43 0 0 1 ${mx + 6} ${my - 47}" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none" stroke-linecap="round"/>
<path class="steam" d="M${mx - 12} ${my - 18} q-10 -14 0 -28 q10 -14 0 -30" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" filter="url(#dkb3)"/>
<path class="steam" d="M${mx + 10} ${my - 14} q10 -14 0 -28 q-10 -14 0 -26" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="4" stroke-linecap="round" filter="url(#dkb3)" style="animation-delay: -1.4s"/>
</g>`

  // Sol alt: pirinç tabakta, cam fanus içinde mum; etrafında dal ve toplar
  const kx = 120, ky = 588
  let ring = ""
  for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2, r = 70 + (i % 3) * 4, x = kx + Math.cos(a) * r, y = ky + Math.sin(a) * r; ring += tuft(x, y, 15, 7, firCols, 2.6, a + Math.PI / 2 + (i % 2 ? .4 : -.4), 2.2) }
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2 + .1, r = 76, x = kx + Math.cos(a) * r, y = ky + Math.sin(a) * r; ring += tuft(x, y, 9, 4, ["#6FA585", "#8DBE9B"], 1.6, a + Math.PI / 2, 1.3) }
  const deskCandle = `<g>
<circle class="tcandle" cx="${kx}" cy="${ky}" r="170" fill="url(#dkGlow)"/>
${ring}
<circle cx="${kx + 6}" cy="${ky + 9}" r="66" fill="#000" fill-opacity=".4" filter="url(#dkb8)"/>
<circle cx="${kx}" cy="${ky}" r="64" fill="url(#dkBrass)"/>
<circle cx="${kx}" cy="${ky}" r="58" fill="none" stroke="#7A5416" stroke-opacity=".6" stroke-width="2"/>
<circle cx="${kx}" cy="${ky}" r="61" fill="none" stroke="#FFF0B8" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2 3"/>
<circle cx="${kx}" cy="${ky}" r="50" fill="#FFF6E0" fill-opacity=".12" stroke="#FFFFFF" stroke-opacity=".55" stroke-width="2.2"/>
<circle cx="${kx + 2}" cy="${ky + 3}" r="39" fill="#000" fill-opacity=".25" filter="url(#dkb3)"/>
<circle cx="${kx}" cy="${ky}" r="38" fill="url(#dkWax)"/>
<path d="M${kx - 38} ${ky + 2} q6 6 4 14 M${kx + 30} ${ky + 22} q2 8 -4 12" stroke="#E6D6B8" stroke-width="5" stroke-linecap="round" fill="none"/>
<circle cx="${kx}" cy="${ky}" r="16" fill="#FFE7A8" fill-opacity=".7"/>
<circle class="halo" cx="${kx}" cy="${ky}" r="26" fill="url(#dkFlame)"/>
<ellipse cx="${kx}" cy="${ky - 2}" rx="4" ry="7" fill="#FFFBEA"/><circle cx="${kx}" cy="${ky + 2}" r="1.6" fill="#2A1A10"/>
<path d="M${kx - 44} ${ky - 22} A50 50 0 0 1 ${kx - 12} ${ky - 48}" stroke="#fff" stroke-opacity=".7" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M${kx + 40} ${ky + 28} A50 50 0 0 1 ${kx + 22} ${ky + 44}" stroke="#fff" stroke-opacity=".4" stroke-width="2" fill="none" stroke-linecap="round"/>
${berries(kx + 70, ky - 44)}${berries(kx + 76, ky - 36)}
${dkBauble(kx + 92, ky + 52, 16, 'dkGreen', '#F2D08A', '#E8C877')}${dkBauble(kx - 70, ky - 78, 12, 'dkGold', '#FFF6DC', '#B42A35')}
</g>`

  // Sağ alt: peri ışıkları dizisi ve iki top
  const wire = [[1210, 452], [1150, 500], [1170, 560], [1100, 590], [1040, 616], [1010, 660], [990, 712]]
  const wireAt = t => { const seg = t < .5 ? 0 : 3, u = t < .5 ? t * 2 : (t - .5) * 2, P = wire.slice(seg, seg + 4); return [bz(P[0][0], P[1][0], P[2][0], P[3][0], u), bz(P[0][1], P[1][1], P[2][1], P[3][1], u)] }
  let lights = '<path d="M1210 452 C1150 500 1170 560 1100 590 C1040 616 1010 660 990 712" fill="none" stroke="#2E3A2A" stroke-width="2"/>'
  for (let i = 0; i < 12; i++) {
    const t = (i + .5) / 12, [x, y] = wireAt(t), [x2, y2] = wireAt(Math.min(1, t + .01)), tang = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI, rot = tang + (i % 2 ? 90 : -90) + (i % 3 - 1) * 14
    const c = ["#FFE3A0", "#FFB86B", "#FFF6D6"][i % 3]
    lights += `<circle cx="${f(x)}" cy="${f(y)}" r="26" fill="url(#dkGlow)" class="twinkle" style="animation-delay: -${(i % 4) * .4}s"/><g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot - 90)})"><rect x="-3" y="-1" width="6" height="7" rx="1.2" fill="#2E3A2A"/><path d="M0 5 C-5 8 -5.5 15 0 19 C5.5 15 5 8 0 5 Z" fill="${c}"/><ellipse cx="-1.4" cy="11" rx="1.2" ry="3" fill="#fff" fill-opacity=".8"/></g>`
  }
  const deskLights = `<g>${lights}${dkBauble(1150, 640, 19, 'dkGold', '#FFF6DC', '#B42A35')}${dkBauble(1040, 520, 13, 'dkRed', '#F2D08A', '#E8C877')}</g>`

  const deskSvg = `<svg viewBox="0 0 1200 700" width="1200" height="700" aria-hidden="true" style="position: absolute; inset: 0; overflow: visible"><defs>${deskDefs}</defs>${deskLights}${deskBranch}${deskMug}${deskCandle}</svg>`

  return { wallDefs, curtainDefs, curtainClip, curtains, wreath, skirt, skirtDefs, deskSvg }
}
