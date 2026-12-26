// Yılın özeti · Yılbaşı odası ve ajanda, 2. tur: daha ayrıntılı oda, düzgün mum alevi, yeni ajanda, dolu iki sayfa
const fs = require('fs')
const path = require('path')
const out = path.join(__dirname, 'out')
fs.mkdirSync(out, { recursive: true })
const SAMPLE = require('./sample.cjs')
const { yearViewSrc } = require('./view.cjs')

let seed = 11
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646 }
const f = v => (+v).toFixed(1)

// ---------- Yardımcılar ----------
// İğne yaprak öbeği: bir noktadan dışa doğru kısa çizgiler
const tuft = (x, y, len, n, colors, spread = Math.PI * 2, base = 0, w = 1.8) => {
  let s = ''
  for (let i = 0; i < n; i++) {
    const a = base + (spread === Math.PI * 2 ? (i / n) * spread : (i / (n - 1) - .5) * spread) + (rnd() - .5) * .4
    const L = len * (.65 + rnd() * .45)
    s += `<path d="M${f(x)} ${f(y)} l${f(Math.cos(a) * L)} ${f(Math.sin(a) * L)}" stroke="${colors[i % colors.length]}" stroke-width="${w}" stroke-linecap="round"/>`
  }
  return s
}
const pineC = ['#2F6B4A', '#3F8560', '#24563B', '#4E9468', '#1D4A33']

// Mum: alev gövdeye göre kendi tabanından titrer (önceki sürümde dönme noktası yanlıştı, alev kayıyordu)
const candle = (x, y, h, w, dur, delay, glowR = 26) => `<g>
<circle class="halo" cx="${x}" cy="${y - h - 9}" r="${glowR}" fill="url(#candleGlow)" style="animation-duration: ${dur * 1.3}s; animation-delay: -${delay}s"/>
<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="2" fill="url(#wax)"/>
<path d="M${x - w / 2} ${y - h + 1.5} q${w * .25} 3 ${w * .5} 0 q${w * .2} -2 ${w * .5} 1 v4 q-${w * .3} 3 -${w} -1 Z" fill="#FFF8EA" fill-opacity=".8"/>
<line x1="${x}" y1="${y - h}" x2="${x}" y2="${y - h - 3.5}" stroke="#2A1A10" stroke-width="1.2"/>
<g transform="translate(${x} ${y - h - 2.5})">
<path class="cflame" d="M0 0 C-4.6 -2.6 -4.2 -9 0 -18 C4.2 -9 4.6 -2.6 0 0 Z" fill="url(#cflameG)" style="animation-duration: ${dur}s; animation-delay: -${delay}s"/>
<path class="cflame" d="M0 -1 C-2 -2.4 -2 -5.6 0 -9.5 C2 -5.6 2 -2.4 0 -1 Z" fill="#FFFBEA" style="animation-duration: ${dur}s; animation-delay: -${delay}s"/>
</g></g>`

// ---------- Oda çizimi (SVG, 1200 × 700) ----------
// Pencere dışı
const winSnow = Array.from({ length: 30 }, (_, i) => `<circle class="wsnow" cx="${74 + (i * 37) % 146}" cy="${50 + (i * 53) % 60}" r="${1 + (i % 3) * .7}" fill="#fff" style="animation-duration: ${5 + (i * 7) % 6}s; animation-delay: -${(i * 13) % 9}s"/>`).join('')
const winStars = Array.from({ length: 14 }, (_, i) => `<circle cx="${80 + (i * 41) % 130}" cy="${92 + (i * 29) % 70}" r="${.6 + (i % 3) * .4}" fill="#fff" fill-opacity="${.4 + (i % 3) * .2}"/>`).join('')
const farPines = [[92, 300, 18], [118, 296, 26], [150, 302, 16], [176, 292, 30], [206, 300, 20]].map(([x, y, h]) => `<path d="M${x} ${y - h} l${h * .42} ${h} h-${h * .84} Z" fill="#1A2C4A"/><path d="M${x} ${y - h} l${h * .18} ${h * .4} h-${h * .36} Z" fill="#E8F1FF" fill-opacity=".7"/>`).join('')


// Duvar aplik


// Şömine çelengi (girland) + ışıklar
let garland = '', garlandLights = ''
for (let i = 0; i <= 70; i++) {
  const t = i / 70, x = 270 + t * 460, y = 206 + 24 * Math.pow(Math.sin(t * Math.PI * 3), 2)
  garland += tuft(x, y, 13, 9, pineC)
}
for (let i = 0; i <= 15; i++) {
  const t = (i + .5) / 16, x = 270 + t * 460, y = 210 + 24 * Math.pow(Math.sin(t * Math.PI * 3), 2)
  garlandLights += `<circle cx="${f(x)}" cy="${f(y)}" r="9" fill="url(#bulbGlow)" class="twinkle" style="animation-delay: -${(i % 5) * .35}s"/><circle cx="${f(x)}" cy="${f(y)}" r="2.6" fill="${['#FFE3A0', '#FFB86B', '#FFF6D6'][i % 3]}"/>`
}
const pinecone = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="7" ry="11" fill="#6B4024"/>${[-6, -2, 2, 6].map(yy => `<path d="M-6 ${yy} q6 4 12 0" fill="none" stroke="#3E2414" stroke-width="1.3"/>`).join('')}</g>`
const berries = (x, y) => [[0, 0], [5, 3], [-4, 4], [2, -4]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="3.2" fill="#B8202E"/><circle cx="${x + a - 1}" cy="${y + b - 1}" r="1" fill="#fff" fill-opacity=".6"/>`).join('')
const R2 = require("./room2.cjs")({ f, rnd, tuft, berries: (x, y) => berries(x, y) })
const garlandDeco = [270, 423, 577, 730].map((x, i) => pinecone(x, 206, i * 25 - 30) + berries(x + 10, 214)).join('')

// Çelenk
// Kullanılmıyor ama silinmedi: içindeki rastgele sayılar sonraki çizimlerin yerini belirliyor.
let wreath = ''
for (let i = 0; i < 90; i++) {
  const a = i / 90 * Math.PI * 2, r = 46 + (i % 3) * 6
  wreath += tuft(500 + Math.cos(a) * r, 104 + Math.sin(a) * r, 12, 6, pineC, 1.6, a + Math.PI / 2, 1.7)
}
wreath += [20, 75, 130, 200, 250, 315].map(d => { const a = d * Math.PI / 180; return berries(500 + Math.cos(a) * 52, 104 + Math.sin(a) * 52) }).join('')
wreath += `<path d="M500 20 V52" stroke="#9E2B34" stroke-width="5"/>
<path d="M500 158 l-30 -14 q-6 14 2 24 Z M500 158 l30 -14 q6 14 -2 24 Z" fill="#B42A35"/>
<path d="M500 158 l-30 -14 q-6 14 2 24 Z M500 158 l30 -14 q6 14 -2 24 Z" fill="url(#velvet)"/>
<path d="M496 162 l-14 44 l9 -4 l5 9 l4 -48 Z M504 162 l14 44 l-9 -4 l-5 9 l-4 -48 Z" fill="#9E2B34"/>
<rect x="493" y="151" width="14" height="14" rx="4" fill="#C8323C"/>`

// Ateş
const flames = `<g class="firebox-glow"><ellipse cx="500" cy="420" rx="100" ry="70" fill="#FF8A2E" fill-opacity=".55" filter="url(#blur12)"/></g>
<path class="flame" d="M440 458 C425 420 455 398 446 356 C478 390 495 412 490 458 Z" fill="url(#flameA)" style="animation-duration: 1.15s"/>
<path class="flame" d="M470 460 C458 404 498 372 494 310 C540 366 550 410 532 460 Z" fill="url(#flameB)" style="animation-duration: .85s"/>
<path class="flame" d="M520 460 C514 420 548 402 552 360 C578 408 572 440 560 460 Z" fill="url(#flameA)" style="animation-duration: 1.35s"/>
<path class="flame" d="M482 460 C478 424 500 404 500 372 C522 410 528 438 518 460 Z" fill="url(#flameC)" style="animation-duration: .7s"/>
<path class="flame" d="M492 460 C490 440 502 428 503 412 C514 432 516 446 510 460 Z" fill="#FFF6D0" style="animation-duration: .6s"/>
${Array.from({ length: 12 }, (_, i) => `<circle class="spark" cx="${470 + (i * 23) % 70}" cy="430" r="${1 + (i % 3) * .5}" fill="#FFD27A" style="animation-duration: ${1.8 + (i % 4) * .5}s; animation-delay: -${(i * .37).toFixed(2)}s"/>`).join('')}`
const logs = `<g>
<path d="M418 452 L590 436 L594 456 L422 470 Z" fill="#4A2A18"/>
<path d="M430 440 L575 452 L572 468 L428 458 Z" fill="#5E3620"/>
${[[422, 461, 9], [592, 446, 10], [574, 460, 8], [430, 449, 8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#C89466"/><circle cx="${x}" cy="${y}" r="${r * .6}" fill="none" stroke="#8A5A36" stroke-width="1.2"/><circle cx="${x}" cy="${y}" r="${r * .25}" fill="#8A5A36"/>`).join('')}
<path d="M440 468 L580 458" stroke="#FF7A2A" stroke-width="3" stroke-opacity=".8" class="ember"/>
</g>`

// Çorap


// Şömine üstü küçük çam figürleri


// Ağaç
const tiers = [[320, 525, 172], [240, 430, 150], [170, 340, 124], [110, 255, 96], [62, 172, 62]]
const tierPath = (top, bot, half) => {
  const cx = 1000, pts = [[cx, top]]
  for (let i = 1; i <= 3; i++) { const t = i / 4; pts.push([cx + half * t + (i % 2 ? 7 : -3), top + (bot - top) * t]) }
  const n = Math.max(4, Math.round(half / 17))
  for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2); pts.push([cx + half - 2 * half * t, i % 2 === 0 ? bot + 4 + rnd() * 12 : bot - 14 - rnd() * 8]) }
  for (let i = 3; i >= 1; i--) { const t = i / 4; pts.push([cx - half * t - (i % 2 ? 7 : -3), top + (bot - top) * t]) }
  const P = [...pts, pts[0]]
  let d = 'M' + f(P[0][0]) + ' ' + f(P[0][1])
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2
    d += ` C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d + ' Z'
}
let tree = ''
for (const [top, bot, half] of tiers) {
  tree += `<path d="${tierPath(top, bot, half)}" fill="url(#pine)" stroke="#173D29" stroke-width="2" stroke-linejoin="round"/>`
  tree += `<path d="M1000 ${top + 20} L${1000 + half * .55} ${bot - 10} Q1000 ${bot + 6} ${1000 - half * .55} ${bot - 10} Z" fill="#0C2618" fill-opacity=".28"/>`
  for (let k = 0; k < 80; k++) {
    const t = Math.sqrt(rnd()), y = top + (bot - top) * t, hw = half * t * .95, x = 1000 + (rnd() * 2 - 1) * hw
    const side = x < 1000 ? -1 : 1, a = Math.PI / 2 - side * (.9 + rnd() * .3)
    tree += `<path d="M${f(x)} ${f(y)} l${f(Math.cos(a) * 11)} ${f(Math.sin(a) * 11)}" stroke="${['#3F8560', '#4E9468', '#2F6B4A', '#5FA678'][k % 4]}" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".8"/>`
  }
}
const halfAt = y => 18 + (y - 62) / 463 * 160
const beadSwoops = [[150, 175], [235, 262], [320, 352], [410, 440]].map(([y1, y2]) => `<path d="M${f(1000 - halfAt(y1) * .9)} ${y1} Q1000 ${y1 + 50} ${f(1000 + halfAt(y2) * .9)} ${y2}" fill="none" stroke="#E8C877" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="0.1 6.5"/>`).join('')
const ornGrads = ['ornR', 'ornG', 'ornB', 'ornS']
let ornaments = ''
for (let i = 0; i < 26; i++) {
  const y = 130 + rnd() * 380, hw = halfAt(y) * .8, x = 1000 + (rnd() * 2 - 1) * hw, r = 6.5 + rnd() * 4
  ornaments += `<g><line x1="${f(x)}" y1="${f(y - r - 6)}" x2="${f(x)}" y2="${f(y - r)}" stroke="#E8C877" stroke-width=".8"/><rect x="${f(x - 2.5)}" y="${f(y - r - 3)}" width="5" height="4" rx="1" fill="#D9B45E"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${ornGrads[i % 4]})"/><ellipse cx="${f(x - r * .35)}" cy="${f(y - r * .4)}" rx="${f(r * .3)}" ry="${f(r * .18)}" fill="#fff" fill-opacity=".7" transform="rotate(-30 ${f(x - r * .35)} ${f(y - r * .4)})"/></g>`
}
let treeLights = ''
for (let i = 0; i < 52; i++) {
  const y = 90 + rnd() * 425, hw = halfAt(y) * .92, x = 1000 + (rnd() * 2 - 1) * hw
  treeLights += `<circle cx="${f(x)}" cy="${f(y)}" r="9" fill="url(#bulbGlow)" class="twinkle" style="animation-delay: -${(i % 7) * .27}s; animation-duration: ${1.4 + (i % 3) * .5}s"/><circle cx="${f(x)}" cy="${f(y)}" r="2.3" fill="${['#FFE8A3', '#FFB86B', '#FFF6D6'][i % 3]}"/>`
}
const star = `<g class="tstar"><circle cx="1000" cy="58" r="40" fill="url(#starGlow)"/>
<path d="M1000 30 l8.5 18 20 2.5 -14.6 13.6 3.8 19.6 -17.7 -9.8 -17.7 9.8 3.8 -19.6 -14.6 -13.6 20 -2.5 Z" fill="url(#gold)" stroke="#B8862E" stroke-width="1"/></g>`


// Hediyeler (3B kutular, desenli kâğıt, kurdele ve fiyonk)
const gift = (x, y, w, h, d, base, rib, pat) => {
  const dy = d * .55
  return `<g>
<ellipse cx="${x + w / 2 + d / 2}" cy="${y + h + 2}" rx="${w / 2 + d}" ry="7" fill="#000" fill-opacity=".35" filter="url(#blur4)"/>
<path d="M${x} ${y} L${x + d} ${y - dy} H${x + w + d} L${x + w} ${y} Z" fill="${base}"/><path d="M${x} ${y} L${x + d} ${y - dy} H${x + w + d} L${x + w} ${y} Z" fill="#fff" fill-opacity=".2"/>
<path d="M${x + w} ${y} L${x + w + d} ${y - dy} V${y + h - dy} L${x + w} ${y + h} Z" fill="${base}"/><path d="M${x + w} ${y} L${x + w + d} ${y - dy} V${y + h - dy} L${x + w} ${y + h} Z" fill="#000" fill-opacity=".3"/>
<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${base}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${pat})"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#boxShade)"/>
<rect x="${x + w / 2 - 5}" y="${y}" width="10" height="${h}" fill="${rib}"/>
<path d="M${x + w / 2 - 5} ${y} L${x + w / 2 - 5 + d} ${y - dy} h10 L${x + w / 2 + 5} ${y} Z" fill="${rib}"/>
<path d="M${x + w} ${y + h / 2 - 5} L${x + w + d} ${y + h / 2 - 5 - dy} v10 L${x + w} ${y + h / 2 + 5} Z" fill="${rib}"/><path d="M${x + w} ${y + h / 2 - 5} L${x + w + d} ${y + h / 2 - 5 - dy} v10 L${x + w} ${y + h / 2 + 5} Z" fill="#000" fill-opacity=".25"/>
<g transform="translate(${x + w / 2 + d / 2} ${y - dy / 2})">
<path d="M0 0 C-18 -18 -30 -6 -20 2 C-14 6 -6 4 0 0 Z M0 0 C18 -18 30 -6 20 2 C14 6 6 4 0 0 Z" fill="${rib}"/>
<path d="M0 0 C-18 -18 -30 -6 -20 2 C-14 6 -6 4 0 0 Z M0 0 C18 -18 30 -6 20 2 C14 6 6 4 0 0 Z" fill="url(#ribbonShade)"/>
<path d="M-2 2 l-10 14 l6 -1 l2 5 Z M2 2 l10 14 l-6 -1 l-2 5 Z" fill="${rib}"/><circle r="4.5" fill="${rib}"/><circle r="4.5" fill="#000" fill-opacity=".15"/>
</g></g>`
}
const gifts = gift(1062, 548, 70, 92, 22, '#2F5D8A', '#F4E6C8', 'patStar') + gift(862, 578, 88, 66, 24, '#A32A35', '#F2D08A', 'patDots') +
  gift(944, 610, 116, 46, 22, '#D9A441', '#A32A35', 'patStripe') + gift(1088, 628, 54, 40, 16, '#F4E6C8', '#2F6B4A', 'patCheck') + gift(820, 648, 60, 40, 18, '#2F6B4A', '#E8C877', 'patDots')

// Zemin tahtaları
let planks = ''
for (let i = 0; i < 16; i++) {
  const xa = -600 + i * 160, xb = xa + 160
  const ta = 600 + (xa - 600) * .32, tb = 600 + (xb - 600) * .32
  planks += `<path d="M${f(ta)} 470 L${f(tb)} 470 L${xb} 700 L${xa} 700 Z" fill="${i % 2 ? '#000' : '#fff'}" fill-opacity="${i % 3 ? .05 : .03}"/>`
  planks += `<line x1="${f(ta)}" y1="470" x2="${xa}" y2="700" stroke="#2E1B10" stroke-opacity=".55" stroke-width="1.6"/>`
}
for (const [y, off] of [[492, 0], [522, 60], [562, 20], [618, 90]]) {
  for (let i = 0; i < 10; i++) { const x = -100 + i * 150 + off; planks += `<line x1="${x}" y1="${y}" x2="${x + 70}" y2="${y}" stroke="#2E1B10" stroke-opacity=".3" stroke-width="1.2"/>` }
}

// Masa ve üstündekiler
const table = `<g>
<ellipse cx="520" cy="664" rx="190" ry="18" fill="#000" fill-opacity=".4" filter="url(#blur6)"/>
${[[380, 650], [650, 650], [420, 636], [612, 636]].map(([x, b], i) => `<path d="M${x - 6} 562 h12 v10 q4 6 0 12 v${b - 600} q5 6 0 12 v10 h-12 v-10 q-5 -6 0 -12 v-${b - 600} q-4 -6 0 -12 Z" fill="${i < 2 ? '#5A3A22' : '#3E2717'}"/>`).join('')}
<path d="M392 514 H648 L680 552 H360 Z" fill="url(#tableTop)"/>
<path d="M392 514 H648 L680 552 H360 Z" fill="url(#tableGrain)"/>
<path d="M360 552 H680 V568 H360 Z" fill="#5E3A22"/><path d="M360 552 H680" stroke="#C48A58" stroke-opacity=".6" stroke-width="1.5"/>
<path d="M392 514 H648" stroke="#D9A070" stroke-opacity=".5" stroke-width="1"/>
<path d="M396 530 Q500 524 600 532" stroke="#FFB45C" stroke-opacity=".25" stroke-width="10" fill="none" filter="url(#blur4)"/>
</g>`
const flatPlanner = `<g class="planner-flat">
<path d="M466 524 H560 L580 558 H452 Z" fill="#000" fill-opacity=".4" filter="url(#blur2)" transform="translate(3 3)"/>
<path d="M463 521 H558 L576 554 H452 Z" fill="#123024"/>
<path d="M464 517 H557 L574 550 H454 Z" fill="#F4ECDC"/>
${[541, 543.5, 546, 548.5].map(y => `<path d="M${456 + (550 - y) * .06} ${y} H${573 - (550 - y) * .5}" stroke="#CDBFA4" stroke-width=".7"/>`).join('')}
<path d="M557 517 L574 550 V546 L560 519 Z" fill="#E2D6BE"/>
<path d="M465 509 H557 L572 537 H456 Z" fill="url(#leatherFlat)"/>
<path d="M456 537 H572 V540 H456 Z" fill="#0F281D"/>
<path d="M471 512.5 H552 L563 533.5 H463 Z" fill="none" stroke="#E8C877" stroke-opacity=".6" stroke-width=".7"/>
<path d="M546 509 H552 L567 537 V541 H561 V537 Z" fill="#8E2430"/>
<text x="0" y="0" text-anchor="middle" font-size="9.5" font-weight="700" fill="#E8C877" font-family="Georgia, serif" transform="translate(512 527) skewX(-16)">2026</text>
<path d="M498 549 l2 13 l3 -3 l3 3 l-1 -13 Z" fill="#9E2B34"/><path d="M506 549 l1.6 9 l2.4 -2 l2.4 2 l-.8 -9 Z" fill="#E8C877"/>
</g>
<g transform="translate(586 551) rotate(-58)">
<ellipse cx="22" cy="5" rx="24" ry="3" fill="#000" fill-opacity=".35" filter="url(#blur2)"/>
<rect x="0" y="-2.6" width="5" height="5.2" rx="1.4" fill="#F08AA0"/>
<rect x="5" y="-2.8" width="4" height="5.6" fill="#C9CED6"/><path d="M6 -2.8 v5.6 M8 -2.8 v5.6" stroke="#8A919C" stroke-width=".6"/>
<rect x="9" y="-2.6" width="29" height="5.2" fill="#F2B632"/><rect x="9" y="-2.6" width="29" height="1.6" fill="#FFD866"/><rect x="9" y="1" width="29" height="1.6" fill="#C98A12"/>
<path d="M38 -2.6 L45 0 L38 2.6 Z" fill="#E9C9A0"/><path d="M42.6 -0.9 L45.6 0 L42.6 0.9 Z" fill="#3A3A3A"/>
</g>`
const mug = `<g><ellipse cx="626" cy="540" rx="18" ry="4" fill="#000" fill-opacity=".3" filter="url(#blur2)"/>
<path d="M612 506 h28 v26 q0 9 -14 9 q-14 0 -14 -9 Z" fill="#B42A35"/><path d="M612 506 h28 v26 q0 9 -14 9 q-14 0 -14 -9 Z" fill="url(#mugShade)"/>
${[512, 522, 532].map(y => `<path d="M613 ${y} h26" stroke="#F4E6C8" stroke-width="2" stroke-dasharray="3 3"/>`).join('')}
<path d="M640 512 q11 0 11 9 q0 9 -11 8" fill="none" stroke="#9E2430" stroke-width="4"/>
<ellipse cx="626" cy="506" rx="14" ry="4" fill="#F4E6C8"/><ellipse cx="626" cy="506.6" rx="11" ry="2.8" fill="#6B3A22"/>
<path class="steam" d="M620 498 q-6 -10 2 -18 q8 -8 0 -18" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>
<path class="steam" d="M631 498 q6 -10 -2 -18 q-8 -8 0 -16" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="2" stroke-linecap="round" style="animation-delay: -1.4s"/></g>`
const jarCandle = `<g><ellipse cx="424" cy="526" rx="16" ry="4" fill="#000" fill-opacity=".3" filter="url(#blur2)"/>
${candle(424, 524, 18, 16, 1.7, .3, 34)}
<path d="M410 500 h28 v22 q0 4 -4 4 h-20 q-4 0 -4 -4 Z" fill="#FFF3D6" fill-opacity=".18" stroke="#FFF3D6" stroke-opacity=".45"/></g>`

// Ön plandaki bulanık ışıklar ve dal (derinlik)
const bokeh = [[40, 640, 46, '#FFB86B'], [150, 690, 30, '#FFE3A0'], [1160, 110, 38, '#FFE3A0'], [1185, 660, 56, '#FF9A5A'], [10, 150, 30, '#FFD27A']].map(([x, y, r, c]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" fill-opacity=".22" filter="url(#blur12)"/>`).join('')
// Kullanılmıyor ama silinmedi: içindeki rastgele sayılar sonraki çizimlerin yerini belirliyor.
let fgBranch = ''
for (let i = 0; i < 26; i++) { const t = i / 25, x = 1210 - t * 230, y = -10 + t * 70 + Math.sin(t * 6) * 6; fgBranch += tuft(x, y, 26, 10, ['#14351F', '#1B4530', '#0F2A18'], 2.6, Math.PI / 2 + .2, 3) }

const roomSvg = `<svg viewBox="0 0 1200 700" width="1200" height="700" aria-hidden="true" style="display: block">
<defs>
<filter id="blur2"><feGaussianBlur stdDeviation="2"/></filter>
<filter id="blur4"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="blur6"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="blur12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="fgBlur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3.5"/></filter>
${R2.wallDefs}
${R2.curtainDefs}
${R2.curtainClip}
${R2.skirtDefs}
<linearGradient id="wains" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E3D28"/><stop offset="1" stop-color="#3A2417"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4E3120"/><stop offset="1" stop-color="#7A5034"/></linearGradient>
<linearGradient id="stone" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D8CBB4"/><stop offset=".5" stop-color="#F0E6D4"/><stop offset="1" stop-color="#CBBCA2"/></linearGradient>
<pattern id="ashlar" width="80" height="44" patternUnits="userSpaceOnUse"><path d="M0 .75 H80 M0 22.75 H80 M40 1 V22 M0 23 V44 M80 23 V44" stroke="#8C7A60" stroke-opacity=".35" stroke-width="1.5" fill="none"/></pattern>
<pattern id="brick" width="28" height="14" patternUnits="userSpaceOnUse"><rect width="28" height="14" fill="#5A2618"/><rect x="1" y="1" width="26" height="5.5" rx="1" fill="#7A3522"/><rect x="-13" y="8" width="26" height="5.5" rx="1" fill="#6E2E1E"/><rect x="15" y="8" width="26" height="5.5" rx="1" fill="#6E2E1E"/></pattern>
<linearGradient id="fireboxShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset=".7" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".1"/></linearGradient>
<linearGradient id="mantel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF3E4"/><stop offset="1" stop-color="#D9CAB0"/></linearGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E1A36"/><stop offset=".7" stop-color="#2B4778"/><stop offset="1" stop-color="#46659A"/></linearGradient>
<radialGradient id="moonGlow"><stop offset="0" stop-color="#FFF8E0" stop-opacity=".6"/><stop offset="1" stop-color="#FFF8E0" stop-opacity="0"/></radialGradient>
<radialGradient id="frost" cx="0" cy="1" r="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="curtain" x1="0" y1="0" y2="0" spreadMethod="repeat" gradientUnits="userSpaceOnUse" x2="26"><stop offset="0" stop-color="#6E1E28"/><stop offset=".5" stop-color="#9A2C38"/><stop offset="1" stop-color="#6E1E28"/></linearGradient>
<linearGradient id="pine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3E7E58"/><stop offset=".45" stop-color="#255A3E"/><stop offset="1" stop-color="#143524"/></linearGradient>
<radialGradient id="ornR" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FF8A8A"/><stop offset=".45" stop-color="#C8323C"/><stop offset="1" stop-color="#6E1018"/></radialGradient>
<radialGradient id="ornG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".45" stop-color="#E0AE48"/><stop offset="1" stop-color="#7A5416"/></radialGradient>
<radialGradient id="ornB" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#CDEBFF"/><stop offset=".45" stop-color="#5B92C8"/><stop offset="1" stop-color="#1E3A5E"/></radialGradient>
<radialGradient id="ornS" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#D8D2C6"/><stop offset="1" stop-color="#7C7468"/></radialGradient>
<radialGradient id="bulbGlow"><stop offset="0" stop-color="#FFE9B0" stop-opacity=".9"/><stop offset=".4" stop-color="#FFC56B" stop-opacity=".35"/><stop offset="1" stop-color="#FFC56B" stop-opacity="0"/></radialGradient>
<radialGradient id="starGlow"><stop offset="0" stop-color="#FFE9A0" stop-opacity=".8"/><stop offset="1" stop-color="#FFE9A0" stop-opacity="0"/></radialGradient>
<radialGradient id="candleGlow"><stop offset="0" stop-color="#FFD98A" stop-opacity=".7"/><stop offset=".5" stop-color="#FFB45C" stop-opacity=".18"/><stop offset="1" stop-color="#FFB45C" stop-opacity="0"/></radialGradient>
<radialGradient id="sconceGlow"><stop offset="0" stop-color="#FFD98A" stop-opacity=".35"/><stop offset="1" stop-color="#FFD98A" stop-opacity="0"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B0"/><stop offset=".5" stop-color="#E8B54A"/><stop offset="1" stop-color="#B8862E"/></linearGradient>
<linearGradient id="brass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8A6424"/><stop offset=".5" stop-color="#F2D08A"/><stop offset="1" stop-color="#8A6424"/></linearGradient>
<linearGradient id="shadeShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".15"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
<linearGradient id="wax" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E9DCC4"/><stop offset=".4" stop-color="#FFF8EA"/><stop offset="1" stop-color="#D8C8AC"/></linearGradient>
<linearGradient id="cflameG" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF8A1F"/><stop offset=".35" stop-color="#FFB13B"/><stop offset=".75" stop-color="#FFE08A"/><stop offset="1" stop-color="#FFF3C4" stop-opacity=".6"/></linearGradient>
<linearGradient id="boxShade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient>
<linearGradient id="ribbonShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
<linearGradient id="velvet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<pattern id="patDots" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2" fill="#fff" fill-opacity=".35"/><circle cx="11" cy="11" r="2" fill="#fff" fill-opacity=".35"/></pattern>
<pattern id="patStripe" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="14" fill="#fff" fill-opacity=".22"/></pattern>
<pattern id="patStar" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M10 4 l1.6 3.4 3.7 .4 -2.8 2.5 .8 3.7 -3.3 -1.9 -3.3 1.9 .8 -3.7 -2.8 -2.5 3.7 -.4 Z" fill="#F2D08A" fill-opacity=".55"/></pattern>
<pattern id="patCheck" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="6" fill="#A32A35" fill-opacity=".35"/><rect width="6" height="16" fill="#A32A35" fill-opacity=".35"/></pattern>
<pattern id="knit" width="8" height="10" patternUnits="userSpaceOnUse"><path d="M0 0 l4 5 l4 -5 M0 5 l4 5 l4 -5" fill="none" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/><rect y="7" width="8" height="1.5" fill="#fff" fill-opacity=".12"/></pattern>
<linearGradient id="tableTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7E5030"/><stop offset="1" stop-color="#A46C42"/></linearGradient>
<pattern id="tableGrain" width="300" height="6" patternUnits="userSpaceOnUse"><path d="M0 2 Q75 0 150 3 T300 2" stroke="#3E2414" stroke-opacity=".22" fill="none" stroke-width=".8"/></pattern>
<linearGradient id="leatherFlat" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A644A"/><stop offset="1" stop-color="#143527"/></linearGradient>
<linearGradient id="mugShade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
<linearGradient id="flameA" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF5A14"/><stop offset=".6" stop-color="#FFA632"/><stop offset="1" stop-color="#FFE08A" stop-opacity=".15"/></linearGradient>
<linearGradient id="flameB" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF4A14"/><stop offset=".5" stop-color="#FF922A"/><stop offset="1" stop-color="#FFD36B" stop-opacity=".2"/></linearGradient>
<linearGradient id="flameC" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFB13B"/><stop offset=".7" stop-color="#FFE08A"/><stop offset="1" stop-color="#FFF6D0" stop-opacity=".3"/></linearGradient>
<radialGradient id="glow" cx="500" cy="420" r="460" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFB45C" stop-opacity=".55"/><stop offset=".4" stop-color="#FF8A3D" stop-opacity=".2"/><stop offset="1" stop-color="#FF8A3D" stop-opacity="0"/></radialGradient>
<radialGradient id="floorGlow" cx="500" cy="520" r="300" gradientUnits="userSpaceOnUse" gradientTransform="translate(0 260) scale(1 .5)"><stop offset="0" stop-color="#FFB45C" stop-opacity=".4"/><stop offset="1" stop-color="#FFB45C" stop-opacity="0"/></radialGradient>
<radialGradient id="treeGlow" cx="1000" cy="320" r="280" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFE3A0" stop-opacity=".22"/><stop offset="1" stop-color="#FFE3A0" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx="600" cy="380" r="780" gradientUnits="userSpaceOnUse"><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>
<pattern id="rug" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#7A2530"/><path d="M0 22 L22 0 L44 22 L22 44 Z" fill="#8E2F3A"/><path d="M22 8 L36 22 L22 36 L8 22 Z" fill="none" stroke="#E8C877" stroke-opacity=".45" stroke-width="1.5"/><circle cx="22" cy="22" r="3.5" fill="#E8C877" fill-opacity=".6"/></pattern>
<radialGradient id="rugShade" cx=".45" cy=".3" r=".75"><stop offset="0" stop-color="#FFB45C" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
<clipPath id="pane"><rect x="74" y="84" width="142" height="232" rx="3"/></clipPath>
</defs>
<rect width="1200" height="470" fill="url(#wall)"/>
<rect width="1200" height="360" fill="url(#damask)"/><rect width="1200" height="360" fill="url(#wallShade)"/>
<rect width="1200" height="22" fill="#E9DDC9"/><rect y="22" width="1200" height="6" fill="#B8A98F"/><rect y="28" width="1200" height="10" fill="#000" fill-opacity=".25" filter="url(#blur4)"/>
<rect y="360" width="1200" height="110" fill="url(#wains)"/>
${Array.from({ length: 8 }, (_, i) => `<rect x="${i * 150 + 14}" y="376" width="122" height="74" rx="3" fill="#000" fill-opacity=".08"/><path d="M${i * 150 + 14} 450 V376 H${i * 150 + 136}" stroke="#000" stroke-opacity=".35" stroke-width="2" fill="none"/><path d="M${i * 150 + 136} 376 V450 H${i * 150 + 14}" stroke="#C48A58" stroke-opacity=".35" stroke-width="2" fill="none"/>`).join('')}
<rect y="354" width="1200" height="10" fill="#7A5238"/><rect y="354" width="1200" height="2" fill="#C48A58" fill-opacity=".6"/>
<rect y="458" width="1200" height="12" fill="#2E1D12"/>
<rect y="470" width="1200" height="230" fill="url(#floor)"/>
${planks}
<ellipse cx="500" cy="560" rx="420" ry="120" fill="url(#floorGlow)"/>
<!-- pencere -->
<rect x="52" y="62" width="186" height="278" rx="6" fill="#DCCFB9"/>
<rect x="60" y="70" width="170" height="262" rx="4" fill="#F1E7D6"/>
<rect x="74" y="84" width="142" height="232" rx="3" fill="url(#sky)"/>
<g clip-path="url(#pane)">
<circle cx="182" cy="122" r="40" fill="url(#moonGlow)"/><circle cx="182" cy="122" r="15" fill="#F7F2E2"/><circle cx="176" cy="118" r="3" fill="#E2DAC4"/><circle cx="187" cy="128" r="2" fill="#E2DAC4"/>
${winStars}
<path d="M74 284 Q120 262 160 278 T216 270 V316 H74 Z" fill="#C9D8EE"/>
${farPines}
<path d="M74 300 Q110 290 150 298 T216 294 V316 H74 Z" fill="#F4F8FF"/>
${winSnow}
<rect x="74" y="84" width="142" height="232" fill="url(#frost)"/>
</g>
<rect x="141" y="84" width="8" height="232" fill="#F1E7D6"/><rect x="74" y="196" width="142" height="7" fill="#F1E7D6"/>
<rect x="74" y="84" width="142" height="232" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="3"/>
<path d="M44 330 H246 V344 H44 Z" fill="#E4D7C1"/><path d="M44 344 H246 V350 H44 Z" fill="#000" fill-opacity=".25"/>
<path d="M60 330 q20 -10 40 -2 q18 -8 36 0 q24 -8 46 0 q14 -6 42 2 Z" fill="#fff"/>
${R2.curtains}
<!-- çelenk -->
${R2.wreath}
<!-- şömine -->
<rect x="280" y="464" width="440" height="30" rx="3" fill="#CDBEA6"/><rect x="280" y="464" width="440" height="4" fill="#fff" fill-opacity=".45"/><rect x="280" y="490" width="440" height="6" fill="#000" fill-opacity=".25"/>
<rect x="300" y="204" width="400" height="262" fill="url(#stone)"/>
<rect x="300" y="204" width="400" height="262" fill="url(#ashlar)"/>
<rect x="300" y="204" width="34" height="262" fill="#fff" fill-opacity=".12"/><rect x="666" y="204" width="34" height="262" fill="#000" fill-opacity=".08"/>
<path d="M392 466 V334 Q392 284 442 284 H558 Q608 284 608 334 V466 Z" fill="#D2C3A9"/>
<path d="M404 466 V336 Q404 298 442 298 H558 Q596 298 596 336 V466 Z" fill="url(#brick)"/>
<path d="M404 466 V336 Q404 298 442 298 H558 Q596 298 596 336 V466 Z" fill="url(#fireboxShade)"/>
${flames}
${logs}
<path d="M412 466 h176" stroke="#1A100A" stroke-width="5"/><path d="M420 466 v-16 M580 466 v-16" stroke="#1A100A" stroke-width="4" stroke-linecap="round"/>
<rect x="290" y="196" width="420" height="10" fill="#C9B898"/>
<rect x="262" y="174" width="476" height="24" rx="3" fill="url(#mantel)"/><rect x="262" y="174" width="476" height="3" fill="#fff" fill-opacity=".7"/>
<rect x="276" y="198" width="448" height="8" fill="#000" fill-opacity=".3" filter="url(#blur4)"/>
${garland}${garlandDeco}${garlandLights}
${candle(320, 174, 46, 13, 1.6, 0)}${candle(344, 174, 30, 12, 2.1, .7)}${candle(690, 174, 38, 13, 1.8, 1.1)}${candle(664, 174, 20, 11, 1.9, .8, 22)}
<rect x="312" y="168" width="18" height="6" rx="2" fill="url(#brass)"/><rect x="336" y="168" width="16" height="6" rx="2" fill="url(#brass)"/><rect x="682" y="168" width="18" height="6" rx="2" fill="url(#brass)"/><rect x="656" y="168" width="16" height="6" rx="2" fill="url(#brass)"/>
<!-- halı -->
<ellipse cx="560" cy="632" rx="400" ry="66" fill="#000" fill-opacity=".3" filter="url(#blur6)"/>
<ellipse cx="560" cy="626" rx="392" ry="62" fill="url(#rug)"/>
<ellipse cx="560" cy="626" rx="392" ry="62" fill="url(#rugShade)"/>
<ellipse cx="560" cy="626" rx="372" ry="54" fill="none" stroke="#E8C877" stroke-opacity=".55" stroke-width="3"/>
<ellipse cx="560" cy="626" rx="392" ry="62" fill="none" stroke="#F4E6C8" stroke-opacity=".5" stroke-width="5" stroke-dasharray="1 4"/>
<!-- ağaç -->
<rect width="1200" height="700" fill="url(#treeGlow)"/>
<rect x="990" y="510" width="20" height="30" fill="#4A2E1E"/>
${R2.skirt}
${tree}${beadSwoops}${ornaments}${treeLights}${star}
${gifts}
<!-- masa -->
${table}${flatPlanner}${mug}${jarCandle}
<rect class="fireglow" width="1200" height="700" fill="url(#glow)" style="mix-blend-mode: screen"/>
${bokeh}
<rect width="1200" height="700" fill="url(#vig)"/>
</svg>`

// ---------- Ajanda ----------
const ink = '#2E2520', red = '#A3303B', soft = '#7A6553'
const hand = "font-family: 'Caveat', cursive"
const washi = (style, c1, c2) => `<span class="washi" style="${style}; background: repeating-linear-gradient(45deg, ${c1} 0 7px, ${c2} 7px 14px)"></span>`
const W = 340, H = 470
// Elle çizilmiş gibi oynak elips
// wreath ve fgBranch artık çizilmiyor; ama rastgele sayı sırası değişmesin diye üretimleri duruyor.
void wreath, fgBranch
const page = (side, inner, extra = '') => `<div class="paper ${side}" style="color: ${ink}; ${extra}">${inner}</div>`

// Doodle ikonları (el çizimi)

// Sayfa 1 sağ: 12 ay 12 anı

// Sayfa 2 sol: Koleksiyonum Ödülleri

// Sayfa 2 sağ: Quiz


// Çevrilen ara sayfalar: dolu ama soluk sayfalar (hızlı çevrilirken görünür)
const filler = (side) => page(side, '')

const P12 = require('./pages12.cjs')({ hand, W, H })
const P34 = require('./pages34.cjs')({ hand, W, H })
const P56 = require('./pages56.cjs')({ hand, W, H })
const P78 = require('./pages78.cjs')({ hand, W, H })
const P910 = require('./pages910.cjs')({ hand, W, H })
const P1112 = require('./pages1112.cjs')({ hand, W, H })
const P12C = require('./card12.cjs')({ hand, W, H })
// Sticker seviyesi kişiye göre: üç sayfa da üretilir, kişinin seviyesi görünür (0–10, 11–50, 51+)
const P13s = [5, 30, 112].map(count => require('./pages13.cjs')({ hand, count }))
const P13 = Object.assign({}, P13s[2], { page13: P13s.map((p, i) => `<sc-if value="{{y.tier${i}}}" hint-placeholder-val="{{ ${i === 2} }}">${p.page13}</sc-if>`).join('') })
const INTRO = require('./intro.cjs')({ hand })
const P14 = require('./pages14.cjs')({ hand, arts: P13s.map(p => p.wonArt) })
// Kapak (ön yüz)
const coverFront = `<span class="cover-face leather">
<span style="position: absolute; left: 20px; top: 0; bottom: 0; width: 3px; background: rgb(0 0 0 / .35); box-shadow: 1px 0 0 rgb(255 255 255 / .08)"></span>
<span style="position: absolute; left: 36px; right: 16px; top: 16px; bottom: 16px; border: 1.5px dashed rgb(232 200 119 / .4); border-radius: 10px"></span>
<span style="position: absolute; left: 48px; right: 28px; top: 28px; bottom: 28px; border: 1px solid rgb(232 200 119 / .35); border-radius: 6px"></span>
<svg width="140" height="120" viewBox="0 0 140 120" aria-hidden="true" style="position: absolute; left: 112px; top: 78px; filter: drop-shadow(0 1px 0 rgb(0 0 0 / .45))">
<g fill="none" stroke="url(#foil)" stroke-width="2.2" stroke-linecap="round"><path d="M40 106 Q8 70 34 22"/><path d="M100 106 Q132 70 106 22"/>${[34, 50, 66, 82, 96].map((y) => { const lx = 40 - Math.sin(y / 120 * Math.PI) * 26 + 6, rx = 140 - lx; return `<path d="M${f(lx)} ${y} q-12 -2 -15 -12 q11 0 15 12 Z M${f(rx)} ${y} q12 -2 15 -12 q-11 0 -15 12 Z"/>` }).join('')}<path d="M52 108 Q70 116 88 108"/></g>
<path d="M70 26 l6.5 13.4 14.8 2.1 -10.7 10.4 2.5 14.7 -13.1 -6.9 -13.1 6.9 2.5 -14.7 -10.7 -10.4 14.8 -2.1 Z" fill="url(#foil)"/>
</svg>
<span style="position: absolute; left: 20px; right: 0; top: 222px; text-align: center; font-family: Georgia, 'Times New Roman', serif; filter: drop-shadow(0 1.5px 0 rgb(0 0 0 / .5))">
<span class="foil" style="display: block; font-size: 96px; line-height: 1; letter-spacing: .02em">2026</span>
</span>
<span class="foil" style="position: absolute; left: 20px; right: 0; bottom: 52px; text-align: center; font-family: Georgia, serif; font-size: 13px; letter-spacing: .32em; filter: drop-shadow(0 1px 0 rgb(0 0 0 / .5))">KOLEKSİYONUM</span>
<span class="corner" style="right: 0; top: 0; border-radius: 0 16px 0 0; clip-path: polygon(0 0, 100% 0, 100% 100%)"></span>
<span class="corner" style="right: 0; bottom: 0; border-radius: 0 0 16px 0; clip-path: polygon(100% 0, 100% 100%, 0 100%)"></span>
</span>`
// Kapağın içi: yaldızlı yıldızlı forza kâğıdı ve ex libris etiketi
const coverBack = `<span class="cover-back">
<span style="position: absolute; left: 50%; top: 46%; transform: translate(-50%, -50%) rotate(-3deg); width: 200px; padding: 18px 14px 14px; background: #FBF4E4; border-radius: 6px; box-shadow: 0 8px 18px rgb(0 0 0 / .35); text-align: center; ${hand}; color: ${ink}">
${washi('left: 70px; top: -10px; width: 64px; height: 20px; transform: rotate(-4deg)', '#E8B54A', '#F2D08A')}
<span style="display: block; font: 600 10px Georgia, serif; letter-spacing: .3em; color: ${soft}">EX LIBRIS</span>
<span style="display: block; font-size: 22px; margin-top: 4px">Bu ajanda</span><span style="display: block; font-size: 40px; line-height: 1; font-weight: 700; color: ${red}">Ece'ye</span><span style="display: block; font-size: 22px">aittir.</span>
</span></span>`

// Sayfa kalınlığı (kenarlar)
const edgesR = Array.from({ length: 8 }, (_, i) => `<span style="position: absolute; top: ${4 + i}px; bottom: ${4 + i}px; right: ${-2 - i * 1.6}px; width: 3px; border-radius: 0 3px 3px 0; background: ${i % 2 ? '#E2D6BE' : '#F6EEDF'}"></span>`).join('')
const edgesL = Array.from({ length: 6 }, (_, i) => `<span style="position: absolute; top: ${4 + i}px; bottom: ${4 + i}px; left: ${-2 - i * 1.6}px; width: 3px; border-radius: 3px 0 0 3px; background: ${i % 2 ? '#E2D6BE' : '#F6EEDF'}"></span>`).join('')

const leaf = (key, front, back, interactive) => `<div${interactive ? '' : ' aria-hidden="true"'} class="leaf" style="z-index: {{${key}Z}}; transform: {{${key}T}}; transition: transform {{${key}Dur}} cubic-bezier(.45,.05,.25,1) {{${key}Delay}}, z-index 0s linear {{${key}Zd}}; pointer-events: none">
<span class="face" style="pointer-events: ${interactive ? `{{${key}FPE}}` : 'none'}">${front}</span><span class="face back" style="pointer-events: ${interactive ? `{{${key}BPE}}` : 'none'}">${back}</span></div>`

const css = `body{margin:0}
.wsnow{animation:wsnow linear infinite}
@keyframes wsnow{to{transform:translate(-10px,260px)}}
.twinkle{animation:twinkle 1.6s ease-in-out infinite}
@keyframes twinkle{50%{opacity:.3}}
.flame{transform-box:fill-box;transform-origin:50% 100%;animation:flick 1s ease-in-out infinite alternate}
@keyframes flick{0%{transform:scale(1,1) skewX(0)}35%{transform:scale(.93,1.08) skewX(3deg)}70%{transform:scale(1.04,.95) skewX(-2deg)}100%{transform:scale(.97,1.04) skewX(1deg)}}
.cflame{transform-box:fill-box;transform-origin:50% 100%;animation:cflick 1.7s ease-in-out infinite}
@keyframes cflick{0%,100%{transform:scale(1,1) skewX(0)}18%{transform:scale(.94,1.07) skewX(2.5deg)}36%{transform:scale(1.03,.96) skewX(-1.5deg)}52%{transform:scale(.97,1.1) skewX(1deg)}70%{transform:scale(1.02,.94) skewX(-2.5deg)}86%{transform:scale(.98,1.04) skewX(1.5deg)}}
.halo{transform-box:fill-box;transform-origin:50% 50%;animation:halo 2.2s ease-in-out infinite}
@keyframes halo{0%,100%{opacity:1;transform:scale(1)}30%{opacity:.75;transform:scale(.94)}60%{opacity:.95;transform:scale(1.04)}80%{opacity:.8}}
.spark{animation:spark 2s ease-out infinite}
@keyframes spark{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(8px,-140px);opacity:0}}
.ember{animation:ember 1.8s ease-in-out infinite}
@keyframes ember{50%{stroke-opacity:.35}}
.fireglow{animation:glowp 3.1s ease-in-out infinite}
@keyframes glowp{0%,100%{opacity:1}20%{opacity:.82}45%{opacity:.95}62%{opacity:.78}80%{opacity:.92}}
.lampglow{animation:glowp 5s ease-in-out infinite}
.tstar{animation:star 3s ease-in-out infinite}
@keyframes star{50%{opacity:.85}}
.steam{animation:steam 3s ease-in-out infinite}
@keyframes steam{0%{opacity:0;transform:translateY(6px)}40%{opacity:.8}100%{opacity:0;transform:translateY(-12px)}}
.pulse{animation:pulse 1.6s ease-out infinite}
@keyframes pulse{0%{transform:scale(.6);opacity:.9}100%{transform:scale(1.8);opacity:0}}
.hintin{animation:hintin .6s ease both}
@keyframes hintin{from{opacity:0;transform:translateY(8px)}}
.tcandle{animation:halo 2s ease-in-out infinite}
.noise{position:absolute;inset:0;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.leather{background:radial-gradient(120% 90% at 25% 12%,#2E7055 0%,#1F5240 40%,#123426 100%)}
.leather::before{content:"";position:absolute;inset:0;border-radius:inherit;opacity:.5;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='4' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 .7 -.1'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)'/%3E%3C/svg%3E");mix-blend-mode:multiply}
.leather::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgb(255 255 255 / .06),inset 0 2px 0 rgb(255 255 255 / .08),inset -6px 0 14px rgb(0 0 0 / .35),inset 0 -8px 18px rgb(0 0 0 / .3)}
.cover-face{position:absolute;inset:0;border-radius:5px 16px 16px 5px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.cover-back{position:absolute;inset:0;border-radius:16px 5px 5px 16px;overflow:hidden;background:radial-gradient(circle,#D9B45E 0 1.3px,transparent 1.8px) 0 0/20px 20px,radial-gradient(circle,#D9B45E 0 .9px,transparent 1.3px) 10px 10px/20px 20px,linear-gradient(135deg,#1C4A38,#123426);box-shadow:inset -10px 0 18px rgb(0 0 0 / .35)}
.foil{background:linear-gradient(180deg,#FBE7A8 0%,#D9A846 45%,#9C6E22 55%,#F1D58C 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.corner{position:absolute;width:34px;height:34px;background:linear-gradient(135deg,#F7E2A4,#B8862E 50%,#7A5416);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .2)}
.paper{position:absolute;inset:0;overflow:hidden;background-color:#FBF6EC;background-image:radial-gradient(circle,rgb(120 100 80 / .3) 1px,transparent 1.4px);background-size:17px 17px;background-position:8px 8px}
.paper::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.22;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .4 0 0 0 0 .3 0 0 0 0 .2 0 0 0 .5 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.paper.left{border-radius:12px 3px 3px 12px}.paper.right{border-radius:3px 12px 12px 3px}
.paper.left::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(270deg,rgb(70 45 20 / .3) 0%,rgb(70 45 20 / .08) 7%,transparent 16%)}
.paper.right::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,rgb(70 45 20 / .3) 0%,rgb(70 45 20 / .08) 7%,transparent 16%)}
.washi{position:absolute;height:22px;opacity:.85;box-shadow:0 1px 2px rgb(0 0 0 / .12);clip-path:polygon(0 8%,4% 0,8% 10%,12% 0,100% 0,96% 12%,100% 24%,96% 40%,100% 60%,96% 78%,100% 100%,92% 92%,88% 100%,0 100%,4% 84%,0 66%,4% 48%,0 30%);z-index:2}
.hl{background:linear-gradient(transparent 58%,rgb(232 181 74 / .55) 58%,rgb(232 181 74 / .55) 88%,transparent 88%);padding:0 4px;margin-left:-4px}
.sticky{position:absolute;padding:14px 12px 12px;background:#F7E08A;box-shadow:0 6px 10px rgb(60 40 10 / .18),0 1px 2px rgb(60 40 10 / .2);color:#2E2520}
.mcover{position:relative;display:block;width:34px;height:48px;border-radius:2px 4px 4px 2px;overflow:hidden;box-shadow:0 2px 4px rgb(40 25 10 / .3),inset 2px 0 0 rgb(0 0 0 / .18)}
.leaf{position:absolute;left:${W}px;top:0;width:${W}px;height:${H}px;padding:0;border:0;background:transparent;transform-origin:left center;transform-style:preserve-3d;font:inherit;text-align:left}
.face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.face.back{transform:rotateY(180deg)}
.curl{position:absolute;top:0;width:58px;height:58px;padding:0;border:0;background:transparent;cursor:pointer;z-index:45}
.curl::before{content:"";position:absolute;top:0;width:34px;height:34px;background:linear-gradient(225deg,transparent 50%,#EDE2CC 50%,#F8F1E2 70%,#D9CCB2);box-shadow:-3px 3px 6px rgb(0 0 0 / .35);transition:width .25s ease,height .25s ease}
.curl-next{right:0}.curl-next::before{right:0;border-radius:0 12px 0 0}
.curl-prev{left:0}.curl-prev::before{left:0;background:linear-gradient(135deg,transparent 50%,#EDE2CC 50%,#F8F1E2 70%,#D9CCB2);box-shadow:3px 3px 6px rgb(0 0 0 / .35);border-radius:12px 0 0 0}
.curl:hover::before,.curl:focus-visible::before{width:44px;height:44px}
.curl:focus-visible{outline:2px solid #FFE45C;outline-offset:-4px;border-radius:10px}
@media (prefers-reduced-motion: reduce){*{animation:none!important;transition:none!important}}`

const stepsText = ['Oda', 'Ajandaya yakınlaş', 'Sayfa 1–2', 'Sayfa 3–4', 'Sayfa 5–6', 'Sayfa 7–8', 'Sayfa 9–10', 'Sayfa 11–12', 'Sayfa 13–14']
const DEFS = `${P12.defs}<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs><linearGradient id="foil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBE7A8"/><stop offset=".45" stop-color="#D9A846"/><stop offset=".55" stop-color="#9C6E22"/><stop offset="1" stop-color="#F1D58C"/></linearGradient></defs></svg>`
const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Yılın özeti — yılbaşı odası ve ajanda</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700&amp;family=Caveat:wght@400;600;700&amp;display=swap">
<style>${css}
${P12.css}
${P34.css}
${P56.css}
${P78.css}
${P910.css}
${P1112.css}
${P12C.css}
${P13.css}
${INTRO.css}
${P14.css}</style>
</helmet>
<div style="min-height: 940px; background: #15110E; color: #F4EDE2; font-family: Onest, system-ui, sans-serif; box-sizing: border-box; padding: 28px 40px; display: grid; justify-items: center; gap: 16px">
<!--site-->${DEFS}
<div style="position: relative; width: 1200px; height: 700px; border-radius: 26px; overflow: hidden; background: #0D0A08; box-shadow: 0 30px 80px rgb(0 0 0 / .6)">
<div style="position: absolute; inset: 0; transform-origin: 515px 530px; transform: {{roomT}}; filter: {{roomF}}; transition: transform 1.9s cubic-bezier(.65,0,.25,1), filter 1.9s ease">
${roomSvg}
<button onClick="{{zoom}}" aria-label="Masadaki ajandaya yakınlaş" style="position: absolute; left: 448px; top: 500px; width: 136px; height: 56px; border: 0; background: transparent; cursor: pointer; display: {{flatBtn}}"></button>
</div>
<sc-if value="{{roomHint}}" hint-placeholder-val="{{ true }}">
<span style="position: absolute; left: 500px; top: 513px; width: 30px; height: 30px; border-radius: 50%; border: 2px solid #FFE3A0; pointer-events: none" class="pulse"></span>
<div class="hintin" style="position: absolute; left: 50%; bottom: 26px; transform: translateX(-50%); padding: 10px 18px; border-radius: 999px; background: rgb(20 14 10 / .65); backdrop-filter: blur(6px); font-size: 15px; pointer-events: none">Masadaki ajandaya dokun</div>
</sc-if>
<div style="position: absolute; inset: 0; opacity: {{tableOp}}; transition: opacity 1s ease {{tableDelay}}; pointer-events: none; background: radial-gradient(90% 70% at 30% -10%, rgb(255 170 80 / .45), transparent 60%), radial-gradient(60% 50% at 100% 100%, rgb(255 210 140 / .18), transparent 70%), repeating-linear-gradient(178deg, rgb(60 30 14 / 0) 0 38px, rgb(60 30 14 / .35) 38px 40px, rgb(60 30 14 / 0) 40px 96px), repeating-linear-gradient(176deg, rgb(255 255 255 / .03) 0 3px, rgb(0 0 0 / .04) 3px 7px), linear-gradient(170deg, #9A643D, #7E4E2E 55%, #5E3820)">
<span class="noise" style="opacity: .35"></span>
${R2.deskSvg}
${Array.from({ length: 18 }, (_, i) => `<span style="position: absolute; left: ${(i * 53) % 96 + 2}%; top: ${(i * 37) % 90 + 4}%; width: ${6 + i % 3 * 3}px; height: ${6 + i % 3 * 3}px; background: ${['#E8C877', '#F4E6C8', '#C8323C'][i % 3]}; clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%); opacity: .8"></span>`).join('')}
</div>
<div style="position: absolute; inset: 0; display: grid; place-items: center; perspective: 2400px; pointer-events: {{bookPE}}">
<div style="position: relative; width: ${W * 2}px; height: ${H}px; transform-style: preserve-3d; opacity: {{bookOp}}; transform: {{bookT}}; transition: transform 1.2s cubic-bezier(.2,.8,.2,1) {{bookDelay}}, opacity .8s ease {{bookDelay}}">
<span style="position: absolute; left: {{shadowL}}; top: 24px; bottom: -30px; width: {{shadowW}}; background: radial-gradient(ellipse at center, rgb(0 0 0 / .6), transparent 70%); filter: blur(16px); transition: all 1.2s ease {{bookDelay}}"></span>
<div style="position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; opacity: {{spineOp}}; transition: opacity .4s ease {{edgeDelay}}">${edgesL}<span style="position: absolute; inset: 0; border-radius: 16px 5px 5px 16px; background: #143527"></span></div>
<div style="position: absolute; left: ${W}px; top: 0; width: ${W}px; height: ${H}px">${edgesR}${P14.page14}</div>
${leaf('lf6', P12C.page12, P13.page13, true)}
${leaf('lf5', P910.page10, P1112.page11, true)}
${leaf('lf4', P78.page8, P910.page9, true)}
${leaf('lf3', P56.page6, P78.page7, true)}
${leaf('lf2', P56.page4, P56.page5, true)}
${leaf('lf', P12.page2, P34.page3, true)}
${leaf('r3', filler('right', 4), P12.page1, false)}
${leaf('r2', filler('right', 2), filler('left', 3), false)}
${leaf('r1', filler('right', 0), filler('left', 1), false)}
<button onClick="{{openCover}}" aria-label="Ajandayı aç" class="leaf" style="z-index: {{cvZ}}; transform: {{cvT}}; transition: transform {{cvDur}} cubic-bezier(.5,.05,.2,1) {{cvDelay}}, z-index 0s linear {{cvZd}}; cursor: {{coverCursor}}">
${coverFront}<span class="face back">${coverBack}</span></button>
<span aria-hidden="true" style="position: absolute; left: ${W * 2 - 52}px; top: -3px; width: 15px; height: ${H + 6}px; border-radius: 3px; background: repeating-linear-gradient(0deg, rgb(255 255 255 / .06) 0 2px, transparent 2px 4px), linear-gradient(90deg, #6E1820, #A3303B 45%, #7E1E28); box-shadow: -2px 0 4px rgb(0 0 0 / .35), 2px 0 3px rgb(0 0 0 / .25); z-index: 40; opacity: {{bandOp}}; transform: {{bandT}}; transition: transform .45s ease {{bandDelay}}, opacity .35s ease {{bandDelay}}; pointer-events: none"></span>
<span aria-hidden="true" style="position: absolute; left: ${W - 28}px; top: 0; width: 56px; height: ${H}px; background: linear-gradient(90deg, transparent, rgb(60 35 15 / .22) 40%, rgb(30 15 5 / .35) 50%, rgb(60 35 15 / .22) 60%, transparent); z-index: 30; opacity: {{gutterOp}}; transition: opacity .5s ease {{edgeDelay}}; pointer-events: none"></span>
<button onClick="{{nextPage}}" class="curl curl-next" aria-label="Sonraki sayfa" style="display: {{nextD}}"></button>
<button onClick="{{prevPage}}" class="curl curl-prev" aria-label="Önceki sayfa" style="display: {{prevD}}"></button>
<span aria-hidden="true" style="position: absolute; left: ${W + 10}px; top: ${H - 8}px; width: 12px; height: 74px; background: linear-gradient(#A3303B, #7E1E28); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%); z-index: 1"></span>
<span aria-hidden="true" style="position: absolute; left: ${W + 26}px; top: ${H - 8}px; width: 10px; height: 56px; background: linear-gradient(#E8C877, #B8862E); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%); z-index: 1"></span>
</div>
<button onClick="{{toggleMute}}" aria-label="{{muteLabel}}" aria-pressed="{{mutedStr}}" title="{{muteLabel}}" style="visibility: {{muteVis}}; position: absolute; right: 18px; top: 18px; z-index: 60; pointer-events: auto; width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgb(255 255 255 / .18); background: rgb(20 14 10 / .55); backdrop-filter: blur(6px); color: #F4EDE2; display: grid; place-items: center; cursor: pointer; padding: 0"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><sc-if value="{{muted}}" hint-placeholder-val="{{ false }}"><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></sc-if><sc-if value="{{soundOn}}" hint-placeholder-val="{{ true }}"><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/></sc-if></svg></button>
<sc-if value="{{bookHint}}" hint-placeholder-val="{{ false }}"><div class="hintin" style="position: absolute; left: 50%; bottom: 22px; transform: translateX(-50%); padding: 10px 18px; border-radius: 999px; background: rgb(20 14 10 / .65); backdrop-filter: blur(6px); font-size: 15px; pointer-events: none; animation-delay: {{hintDelay}}">{{bookHintText}}</div></sc-if>
${INTRO.overlay}
</div>
</div><!--/site-->
<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 8px">
<sc-for list="{{steps}}" as="s"><button onClick="{{s.go}}" aria-current="{{s.cur}}" style="height: 40px; padding: 0 16px; border: 0; border-radius: 999px; background: {{s.bg}}; color: {{s.fg}}; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer">{{s.n}} · {{s.name}}</button></sc-for>
</div>
<p style="margin: 0; max-width: 920px; text-align: center; font-size: 14px; line-height: 1.6; color: #C9BBA8">Şömine yanıyor, kıvılcımlar yükseliyor, mumlar ve ağaç ışıkları titriyor, pencereden kar yağıyor. Masadaki ajandaya dokununca kamera yaklaşır; ajandaya dokununca lastik bant çözülür, kapak açılır ve ajanda 1. ve 2. sayfada, yeni yıl kolajında açılır. Yılbaşı müziği oda açılınca yavaşça başlar (tarayıcı izin vermezse ilk dokunuşta); sağ üstteki düğmeyle kapatılır. Sayfalar sağ üst köşedeki kıvrıktan ileri, sol üst köşedekinden geri çevrilir. 3. sayfa yılın sayıları; 4. sayfada tam puan verilen içerikler ipe mandalla asılı polaroidler, altta yılın ilk ve son içeriğini gösteren tren bileti. 5. ve 6. sayfada her ay bir hediye kutusu: dokununca kapak düşer, yıldızlar saçılır ve kutudan o ay bitirilen bütün film, dizi ve kitapların yazdığı kart açılır. İçerik olmayan ay kraft kâğıda sarılıdır ve içinden "mola ayı" notu çıkar. 11. sayfada bir dilek seçilir ya da yazılır, dilek feneri gökyüzüne uçar; altta 2027'ye devreden yarım içerikler bavulun etiketinde. 12. sayfada arkadaşa yılbaşı kartı: hazır tebrik metni dolu gelir, satırlara en fazla 6 satır yazılır, kart resim olarak indirilir. 9. sayfada retro bir bilgisayar ekranında 6 soruluk kişilik testi var, sorular tek tek gelir; 10. sayfada sonuç kazı kazan kartının altından çıkar. 7. sayfa ödül gecesi: zarflara dokununca yılın filmi, dizisi, kitabı ve müziği açıklanır; altta yılın rekorları madalyalarda. 8. sayfa arkadaş ligi: kürsü, lig tablosu ve iki unvan; tüm arkadaşlar listelenir.</p>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":940}}'>
// Tuvalde örnek kişi; sitede props.data kişinin kendi yılıdır.
const SAMPLE = ${JSON.stringify(SAMPLE)};
${yearViewSrc}
const CARD = ${JSON.stringify(P12C.cardData)};
const SUM = ${JSON.stringify({ sticker: P14.stickerSvg, types: P910.types })};
class Component extends DCLogic {
  constructor(p) {
    super(p);
    let muted = false;
    try { muted = localStorage.getItem('yo-muted') === '1'; } catch (e) { muted = false; }
    let quiz = { ans: [], scratched: false };
    try { const s = JSON.parse(localStorage.getItem('yo-quiz') || 'null'); if (s && Array.isArray(s.ans)) quiz = s; } catch (e) { /* kayıt okunamazsa test baştan başlar */ }
    const n = quiz.ans.length;
    let stk = false;
    try { stk = localStorage.getItem('yo-stk') === '1'; } catch (e) { stk = false; }
    this.state = { step: 0, muted, openMonth: -1, rev: {}, ans: quiz.ans, qi: n >= ${P910.quizMeta.length} ? ${P910.quizMeta.length} : (n ? n : -1), scratched: !!quiz.scratched, scrFade: false, scrReady: false, stkPh: stk ? 'stuck' : 'sheet', burst: false, intro: p && p.intro === false ? 'off' : 'on' };
    let wishSaved = null;
    try { wishSaved = JSON.parse(localStorage.getItem('yo-wish') || 'null'); } catch (e) { wishSaved = null; }
    if (wishSaved && wishSaved.text) Object.assign(this.state, { wishText: String(wishSaved.text).replace(/[<>&"]/g, '').slice(0, 34), flown: true });
    if (typeof window !== 'undefined') this._scrTimer = setInterval(() => { this.scrTick(); this.cardTick(); this.sumTick(); }, 400);
    // Müzik oda açılınca başlamayı dener; tarayıcı izin vermezse sayfadaki ilk dokunuşta başlar
    // Müzik artık açılıştaki "Odaya gir" dokunuşuyla başlar (tarayıcı sesi ancak bir dokunuştan sonra açar)
  }
  saveQuiz(ans, scratched) {
    try { localStorage.setItem('yo-quiz', JSON.stringify({ ans, scratched })); } catch (e) { /* tarayıcı izin vermezse yalnızca bu oturumda */ }
  }
  revealScratch() {
    if (this.state.scratched || this._fading) return;
    this._fading = true;
    this.setState({ scrFade: true });
    setTimeout(() => { this._fading = false; this.setState({ scratched: true }); this.saveQuiz(this.state.ans, true); }, 600);
  }
  // Kazı kazan: gümüş-holografik kaplama tuvale çizilir, parmakla ya da fareyle silinir; yarısı açılınca kalanı kendiliğinden kaybolur
  scrTick() {
    const c = document.getElementById('yoScratch');
    if (!c || c === this._scrEl || this.state.scratched) return;
    this._scrEl = c;
    const x = c.getContext('2d'), w = c.width, h = c.height;
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, w, h);
    const gr = x.createLinearGradient(0, 0, w, h);
    [['0', '#E9E9F1'], ['.3', '#CFC6EE'], ['.55', '#F7C9DC'], ['.8', '#C9F0E4'], ['1', '#E6E6EE']].forEach(([o, col]) => gr.addColorStop(+o, col));
    x.fillStyle = gr; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.25 + (i % 5) * 0.12) + ')'; x.fillRect((i * 97) % w, (i * 61) % h, 2 + (i % 3), 2 + (i % 3)); }
    x.fillStyle = '#3A2A44'; x.textAlign = 'center'; x.font = "900 52px 'Arial Black', Impact, sans-serif"; x.fillText('kazı ve gör', w / 2, 346);
    x.fillStyle = '#5A4A64'; x.font = "500 24px Onest, sans-serif"; x.fillText('parmağınla ya da farenle', w / 2, 392);
    if (!c._yoBound) {
      c._yoBound = true;
      let down = false, last = null;
      const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
      const scrub = p => {
        const cx = c.getContext('2d');
        cx.globalCompositeOperation = 'destination-out'; cx.lineCap = 'round'; cx.lineJoin = 'round'; cx.lineWidth = 64;
        cx.beginPath(); cx.moveTo((last || p)[0], (last || p)[1]); cx.lineTo(p[0], p[1]); cx.stroke(); last = p;
      };
      const check = () => {
        const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let clear = 0, all = 0;
        for (let i = 3; i < d.length; i += 64) { all++; if (d[i] < 128) clear++; }
        if (clear / all > 0.5) this.revealScratch();
      };
      c.addEventListener('pointerdown', e => { down = true; last = null; try { c.setPointerCapture(e.pointerId); } catch (er) { /* bazı tarayıcılar desteklemez */ } scrub(pos(e)); });
      c.addEventListener('pointermove', e => { if (down) scrub(pos(e)); });
      const up = () => { if (!down) return; down = false; last = null; check(); };
      c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', up);
    }
    this.setState({ scrReady: true });
  }
  // Yılbaşı kartı: satırlara doğrudan yazılır, 6 satırı aşan yazı kabul edilmez; yazı kaydedilir
  cardTick() {
    const ta = document.getElementById('yoCardText');
    if (!ta || ta === this._cardEl) return;
    this._cardEl = ta;
    let saved = null;
    try { saved = localStorage.getItem('yo-card'); } catch (e) { saved = null; }
    ta.value = saved !== null ? saved : CARD.defaultText;
    ta.placeholder = 'buraya yaz';
    ta.addEventListener('input', () => {
      while (ta.value && ta.scrollHeight > ta.clientHeight + 2) ta.value = ta.value.slice(0, -1);
      try { localStorage.setItem('yo-card', ta.value); } catch (e) { /* kaydedilemezse yalnızca bu oturumda */ }
      if (this.state.cardMsg) this.setState({ cardMsg: '' });
    });
  }
  cardText() { const ta = document.getElementById('yoCardText'); return ta ? ta.value : CARD.defaultText; }
  async downloadCard() {
    const K = CARD, S = 3, P = 10, cw = K.CW, ch = K.CH;
    try { await Promise.all([document.fonts.load("600 21px Caveat"), document.fonts.load("700 24px Caveat")]); } catch (e) { /* yazı tipi gelmezse yedek yazı tipiyle çizilir */ }
    const cv = document.createElement('canvas'); cv.width = (cw + P * 2) * S; cv.height = (ch + P * 2) * S;
    const x = cv.getContext('2d'); x.scale(S, S);
    const rr = (X, Y, w, h, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); };
    x.fillStyle = '#fff'; rr(0, 0, cw + P * 2, ch + P * 2, 14); x.fill();
    x.save(); x.translate(P, P); rr(0, 0, cw, ch, 10); x.clip();
    let gr = x.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#6CB2EE'); gr.addColorStop(.55, '#4A96E4'); gr.addColorStop(1, '#5EA8EC'); x.fillStyle = gr; x.fillRect(0, 0, cw, ch);
    [[.3, .2, .22], [.8, .7, .16]].forEach(([a, b, o]) => { const rg = x.createRadialGradient(cw * a, ch * b, 0, cw * a, ch * b, cw * .55); rg.addColorStop(0, 'rgba(255,255,255,' + o + ')'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.fillRect(0, 0, cw, ch); });
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    for (let i = 0; i < 2600; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.05 + rnd() * 0.12) + ')'; x.fillRect(rnd() * cw, rnd() * ch, .8, .8); }
    const star = (s) => new Path2D('M0 ' + (-s) + ' Q0 0 ' + s + ' 0 Q0 0 0 ' + s + ' Q0 0 ' + (-s) + ' 0 Q0 0 0 ' + (-s) + ' Z');
    K.sparks.forEach(([sx, sy, s, t]) => {
      const tg = x.createLinearGradient(0, sy - t, 0, sy); tg.addColorStop(0, 'rgba(255,255,255,0)'); tg.addColorStop(1, 'rgba(255,255,255,.6)'); x.fillStyle = tg; x.fillRect(sx - .8, sy - t, 1.6, t);
      const rg = x.createRadialGradient(sx, sy, 0, sx, sy, s * 2.6); rg.addColorStop(0, 'rgba(255,255,255,.7)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = rg; x.beginPath(); x.arc(sx, sy, s * 2.6, 0, 7); x.fill();
      x.save(); x.translate(sx, sy); x.fillStyle = '#fff'; x.fill(star(s)); x.restore();
    });
    K.clusters.forEach(c => c.dots.forEach(([dx, dy, r]) => { x.fillStyle = 'rgba(255,255,255,' + (r > 1.4 ? .95 : .7) + ')'; x.beginPath(); x.arc(dx, dy, r, 0, 7); x.fill(); }));
    const ball = (bx, len, r, c0, c1, c2) => { x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx, len); x.stroke(); x.fillStyle = '#F2D08A'; x.fillRect(bx - 3.5, len, 7, 5); const cy = len + 5 + r, rg = x.createRadialGradient(bx - r * .3, cy - r * .4, 0, bx, cy, r * 1.1); rg.addColorStop(0, c0); rg.addColorStop(.5, c1); rg.addColorStop(1, c2); x.fillStyle = rg; x.beginPath(); x.arc(bx, cy, r, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(bx - r * .35, len + 5 + r * .6, r * .3, r * .18, 0, 0, 7); x.fill(); };
    ball(184, 34, 11, '#FFF4C8', '#E0AE48', '#8A5A12'); ball(204, 56, 8, '#FFB3C0', '#D9364A', '#7A1020'); ball(168, 74, 7, '#FFFFFF', '#CFE2F6', '#6E8EB0');
    x.save(); x.translate(234, 70); x.rotate(4 * Math.PI / 180); x.fillStyle = '#fff'; x.fillRect(-2, -2, 60, 70); x.fillStyle = '#1E5FA8'; x.fillRect(5, 5, 46, 56); x.fillStyle = '#2F8F5E'; x.fill(new Path2D('M28 14 L40 38 H16 Z M28 24 L44 50 H12 Z')); x.fillStyle = '#8A5428'; x.fillRect(25, 50, 6, 6); x.save(); x.translate(28, 12); x.fillStyle = '#FFE45C'; x.fill(star(4)); x.restore(); x.fillStyle = '#fff'; x.font = '700 6px Onest, sans-serif'; x.textAlign = 'center'; x.fillText('2027', 28, 58); x.restore();
    x.save(); x.translate(60, 348); x.rotate(-8 * Math.PI / 180); x.fillStyle = 'rgba(30,78,138,.3)'; x.beginPath(); x.arc(1.5, 2.5, 25, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 25, 0, 7); x.fill(); x.fillStyle = '#FFF6DC'; x.strokeStyle = '#E0AE48'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 20.5, 0, 7); x.fill(); x.stroke(); x.strokeStyle = '#1E5FA8'; x.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r1 = i % 3 ? 15.5 : 14; x.lineWidth = i % 3 ? 1 : 1.8; x.beginPath(); x.moveTo(Math.sin(a) * r1, -Math.cos(a) * r1); x.lineTo(Math.sin(a) * 17.5, -Math.cos(a) * 17.5); x.stroke(); } x.strokeStyle = '#1C1A1A'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -10); x.stroke(); x.strokeStyle = '#D9364A'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(-1.6, -14.5); x.stroke(); x.fillStyle = '#1C1A1A'; x.beginPath(); x.arc(0, 0, 2, 0, 7); x.fill(); x.fillStyle = '#1E5FA8'; x.font = '700 4.6px Onest, sans-serif'; x.textAlign = 'center'; x.fillText('00:00', 0, 9); x.restore(); x.textAlign = 'left'; x.lineCap = 'butt';
    [[92, 326, 4, '#FFE45C'], [30, 324, 3, '#fff'], [100, 340, 2.6, '#fff']].forEach(([sx, sy, s, c]) => { x.save(); x.translate(sx, sy); x.fillStyle = c; x.fill(star(s)); x.restore(); });
    x.fillStyle = '#fff'; x.textAlign = 'left'; x.shadowColor = 'rgba(255,255,255,.55)'; x.shadowBlur = 14;
    x.font = "italic 700 40px Georgia, 'Times New Roman', serif"; ['HAPPY', 'NEW', 'YEAR'].forEach((t, i) => x.fillText(t, 18, 51 + i * 38.4));
    x.shadowBlur = 0;
    const dots = (x1, x2, y) => { x.fillStyle = 'rgba(255,255,255,.85)'; for (let d = x1; d <= x2; d += 4) { x.beginPath(); x.arc(d, y, .8, 0, 7); x.fill(); } };
    x.font = "600 14px Caveat, cursive"; x.globalAlpha = .85; x.fillText('tarih:', 216, 34); x.fillText('adres:', 160, 338); x.globalAlpha = 1;
    x.font = "700 21px Caveat, cursive"; x.textAlign = 'center'; x.fillText('01/01/2027', 255, 55); dots(212, 298, 61);
    x.font = "700 24px Caveat, cursive"; x.textAlign = 'right'; x.fillText('koleksiyonum', 292, 361); dots(160, 292, 368);
    for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(255,255,255,.9)'; for (let d = 23; d < 288; d += 6) { x.beginPath(); x.arc(d, 168 + k * 25 + 23.5, 1, 0, 7); x.fill(); } }
    x.textAlign = 'left'; x.fillStyle = '#fff'; x.font = "600 21px Caveat, cursive";
    const lines = [];
    this.cardText().split('\\n').forEach(par => { let cur = ''; par.split(' ').forEach(w => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 264 && cur) { lines.push(cur); cur = w; } else cur = t; }); lines.push(cur); });
    x.shadowColor = 'rgba(20,60,130,.55)'; x.shadowBlur = 3; x.shadowOffsetY = 1; lines.slice(0, 6).forEach((t, k) => x.fillText(t, 22, 168 + k * 25 + 19)); x.shadowBlur = 0; x.shadowOffsetY = 0;
    x.restore();
    try {
      const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'koleksiyonum-yilbasi-karti.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      this.setState({ cardMsg: 'Kartın indirildi, arkadaşlarınla paylaşabilirsin' });
    } catch (e) { this.setState({ cardMsg: 'Kart indirilemedi, bir daha dene' }); }
    return cv;
  }
  // Özet kartı: sayfadaki önizleme, durum değişince (test sonucu, yazı tipi, sticker resmi) yeniden çizilir
  sumData() { return Object.assign({}, this.yv().rc, { result: this._sumRes || '', img: this._sumImg && this._sumImg.complete && this._sumImg.naturalWidth ? this._sumImg : null }); }
  sumImg() {
    if (this._sumImg) return this._sumImg;
    const im = this._sumImg = new Image();
    im.onload = () => { this._sumSig = null; };
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SUM.sticker[this.yv().tier]);
    return im;
  }
  sumTick() {
    const cv = document.getElementById('yoSum');
    if (!cv) return;
    this.sumImg();
    if (!this._sumFonts) {
      this._sumFonts = true;
      Promise.all([document.fonts.load('700 28px Caveat'), document.fonts.load('800 54px Onest'), document.fonts.load('700 17px Onest')]).then(() => { this._sumSig = null; }).catch(() => {});
    }
    const d = this.sumData(), sig = d.result + '|' + (d.img ? 1 : 0);
    if (cv === this._sumEl && sig === this._sumSig) return;
    this._sumEl = cv; this._sumSig = sig;
    const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    this.drawSum(x, cv.width, cv.height, d);
  }
  async downloadSum() {
    try {
      try { await Promise.all([document.fonts.load('700 28px Caveat')]); } catch (e) { /* yedek yazı tipiyle çizilir */ }
      const im = this.sumImg();
      if (!im.complete) await new Promise(r => { im.addEventListener('load', r, { once: true }); im.addEventListener('error', r, { once: true }); });
      const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
      this.drawSum(cv.getContext('2d'), 1080, 1920, this.sumData());
      const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'koleksiyonum-2026-ozetim.png';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      this.setState({ sumMsg: 'Özetin indirildi, hikâyende paylaşabilirsin' });
    } catch (e) { this.setState({ sumMsg: 'Özet indirilemedi, bir daha dene' }); }
  }
${P14.drawJs}
  autoStart() {
    this.startMusic();
    const blocked = () => (this._ctx && this._ctx.state !== 'running') || (this._el && this._el.paused);
    const go = () => {
      if (this._ctx && this._ctx.state !== 'running') this._ctx.resume();
      if (this._el && this._el.paused && !this.state.muted) this._el.play().catch(() => {});
      if (!blocked()) { document.removeEventListener('pointerdown', go, true); document.removeEventListener('keydown', go, true); }
    };
    document.addEventListener('pointerdown', go, true);
    document.addEventListener('keydown', go, true);
  }
  // Müzik: ajandaya dokununca başlar, yavaşça yükselir; parça sonu başına yumuşakça karışarak döner
  // Sitede açılış bileti bir kez gösterilir: Odaya gir ya da Sonra bakarım deyince görüldü sayılır.
  // Sitede pencere kapanınca: zamanlayıcı durur, müzik kapanır.
  destroy() { clearInterval(this._scrTimer); try { if (this._ctx) this._ctx.close(); } catch (e) { /* zaten kapalı */ } }
  introSeen() { if (!this._introSeen && this.props && this.props.onIntroSeen) { this._introSeen = true; this.props.onIntroSeen(); } }
  // Sitede müzik yönetici tarafından yüklenir; yüklenmemişse (404) ses düğmesi gizlenir.
  startMusic() {
    if (this._started) return;
    this._started = true;
    const url = (this.props && this.props.musicUrl) || './muzik/new-years-flame.mp3';
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = this._ctx = new Ctx();
      const master = this._master = ctx.createGain();
      master.gain.value = 0;
      master.connect(ctx.destination);
      fetch(url).then(r => { if (r.status === 404) { this._none = true; this.setState({ noMusic: true }); } if (!r.ok) throw new Error('müzik yok'); return r.arrayBuffer(); })
        .then(b => ctx.decodeAudioData(b))
        .then(buf => { this._buf = buf; this.playLoop(ctx.currentTime + .05, true); this.applyVolume(this.state.muted, 2.5); })
        .catch(() => { if (!this._none) this.fallback(url); });
    } catch (e) { this.fallback(url); }
  }
  playLoop(t, first) {
    const ctx = this._ctx, buf = this._buf, X = 1.6;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; src.connect(g); g.connect(this._master);
    const end = t + buf.duration;
    g.gain.setValueAtTime(first ? 1 : 0, t);
    if (!first) g.gain.linearRampToValueAtTime(1, t + X);
    g.gain.setValueAtTime(1, end - X);
    g.gain.linearRampToValueAtTime(0, end);
    src.start(t); src.stop(end + .05);
    this._timer = setTimeout(() => this.playLoop(end - X, false), Math.max(0, (end - X - ctx.currentTime - .6) * 1000));
  }
  applyVolume(muted, secs) {
    if (this._ctx && this._master) {
      const g = this._master.gain, now = this._ctx.currentTime;
      g.cancelScheduledValues(now); g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(muted ? 0 : .6, now + secs);
      if (!muted && this._ctx.state === 'suspended') this._ctx.resume();
    }
    if (this._el) { this._el.muted = muted; if (!muted) this._el.play().catch(() => {}); }
  }
  fallback(url) {
    if (this._el) return;
    const a = this._el = new Audio(url);
    a.loop = true; a.volume = .6; a.muted = this.state.muted;
    a.play().catch(() => {});
  }
  toggleMute() {
    const muted = !this.state.muted;
    this.setState({ muted });
    try { localStorage.setItem('yo-muted', muted ? '1' : '0'); } catch (e) { /* tarayıcı izin vermezse yalnızca bu oturumda geçerli */ }
    this.applyVolume(muted, .4);
  }
  yv() {
    const d = (this.props && this.props.data) || SAMPLE;
    if (this._yvD !== d) { this._yvD = d; this._yv = yearView(d, ${JSON.stringify(P78.leagueLook)}); }
    return this._yv;
  }
  renderVals() {
    const Y = this.yv();
    const step = this.state.step, set = n => this.setState({ step: n });
    const names = ${JSON.stringify(stepsText)};
    const open = step >= 2;
    // Açılırken: kapak, sonra üç ara sayfa sırayla; kapanırken ters sıra
    const seq = ['cv', 'r1', 'r2', 'r3'];
    const leafVals = {};
    seq.forEach((k, i) => {
      const dur = k === 'cv' ? 1.4 : 1.0;
      const delay = open ? (k === 'cv' ? .35 : .75 + i * .22) : (seq.length - 1 - i) * .14;
      const d = open ? dur : .8;
      Object.assign(leafVals, { [k + 'T']: open ? 'rotateY(-180deg)' : 'none', [k + 'Dur']: d + 's', [k + 'Delay']: delay + 's', [k + 'Zd']: (delay + d / 2) + 's', [k + 'Z']: open ? 21 + i : 20 - i });
    });
    const flipped = step >= 3;
    const flipped2 = step >= 4;
    const flipped3 = step >= 5;
    const flipped4 = step >= 6;
    const flipped5 = step >= 7;
    const flipped6 = step >= 8;
    Object.assign(leafVals, { lfT: flipped ? 'rotateY(-180deg)' : 'none', lfDur: '1.3s', lfDelay: '0s', lfZd: '.65s', lfZ: flipped ? 30 : 16, lfFPE: 'none', lfBPE: 'none' });
    Object.assign(leafVals, { lf2T: flipped2 ? 'rotateY(-180deg)' : 'none', lf2Dur: '1.3s', lf2Delay: '0s', lf2Zd: '.65s', lf2Z: flipped2 ? 31 : 15, lf2FPE: flipped2 ? 'none' : 'auto', lf2BPE: flipped2 ? 'auto' : 'none' });
    Object.assign(leafVals, { lf3T: flipped3 ? 'rotateY(-180deg)' : 'none', lf3Dur: '1.3s', lf3Delay: '0s', lf3Zd: '.65s', lf3Z: flipped3 ? 32 : 14, lf3FPE: flipped3 ? 'none' : 'auto', lf3BPE: flipped3 ? 'auto' : 'none' });
    Object.assign(leafVals, { lf4T: flipped4 ? 'rotateY(-180deg)' : 'none', lf4Dur: '1.3s', lf4Delay: '0s', lf4Zd: '.65s', lf4Z: flipped4 ? 33 : 13, lf4FPE: flipped4 ? 'none' : 'auto', lf4BPE: flipped4 ? 'auto' : 'none' });
    Object.assign(leafVals, { lf5T: flipped5 ? 'rotateY(-180deg)' : 'none', lf5Dur: '1.3s', lf5Delay: '0s', lf5Zd: '.65s', lf5Z: flipped5 ? 34 : 12, lf5FPE: flipped5 ? 'none' : 'auto', lf5BPE: flipped5 ? 'auto' : 'none' });
    Object.assign(leafVals, { lf6T: flipped6 ? 'rotateY(-180deg)' : 'none', lf6Dur: '1.3s', lf6Delay: '0s', lf6Zd: '.65s', lf6Z: flipped6 ? 35 : 11, lf6FPE: flipped6 ? 'none' : 'auto', lf6BPE: flipped6 ? 'auto' : 'none' });
    // Odadayken ajanda görünmez ama yerinde durur: hiçbir sayfası tıklamayı yakalamasın (açılış butonları ve oda için)
    if (step === 0) Object.keys(leafVals).forEach(k => { if (/[FB]PE$/.test(k)) leafVals[k] = 'none'; });
    // Sticker: kâğıttan soyulur (kalkar, eğilir), sayfadaki yere uçup yapışır; parıltı patlar, kaydedilir
    const TF = ${JSON.stringify(P13s.map(p => p.tf))}[Y.tier];
    const ph = this.state.stkPh;
    Object.assign(leafVals, {
      stkT: TF[ph],
      stkTr: ph === 'peel' ? '.38s cubic-bezier(.3,.7,.4,1)' : ph === 'stuck' && this._stkAnim ? '.9s cubic-bezier(.34,1.45,.5,1)' : '0s',
      stkSh: ph === 'peel' ? 'drop-shadow(0 18px 14px rgb(20 40 80 / .45))' : ph === 'stuck' ? 'drop-shadow(0 4px 4px rgb(20 40 80 / .25))' : 'none',
      stkBtnD: ph === 'sheet' ? 'block' : 'none',
      spotOn: ph !== 'stuck', stkDone: ph === 'stuck', burstOn: !!this.state.burst,
      peelStk: () => {
        if (this.state.stkPh !== 'sheet') return;
        this._stkAnim = true;
        this.setState({ stkPh: 'peel' });
        setTimeout(() => {
          this.setState({ stkPh: 'stuck', burst: true });
          try { localStorage.setItem('yo-stk', '1'); } catch (e) { /* kaydedilemezse yalnızca bu oturumda */ }
          setTimeout(() => this.setState({ burst: false }), 1700);
        }, 400);
      },
      unstick: () => {
        this._stkAnim = false;
        this.setState({ stkPh: 'sheet', burst: false });
        try { localStorage.removeItem('yo-stk'); } catch (e) { /* yoksay */ }
      }
    });
    // Dilek feneri: dilek seçilir ya da yazılır, fener yavaşça göğe yükselir; dilek kaydedilir
    const WISH = ${JSON.stringify(P1112.wishes)};
    const wsel = this.state.wish === undefined ? -1 : this.state.wish, flying = !!this.state.flying, flown = !!this.state.flown, up = flying || flown;
    const wishVals = {
      lanText: up ? this.state.wishText : (wsel >= 0 ? WISH[wsel] : 'dileğin burada'),
      lanT: up ? 'translate(170px, -112px) scale(.3)' : 'none',
      lanTr: flying ? 'transform 5.5s cubic-bezier(.4,0,.3,1)' : 'none',
      lanSway: up ? 'sway' : '',
      wishUiD: up ? 'none' : 'block', wishDoneD: flown ? 'block' : 'none', wishErrD: this.state.wishErr ? 'block' : 'none',
      wishText: this.state.wishText || '',
      wishSub: flown ? 'fenerin artık gökyüzünde' : "bir dilek seç ya da yaz, feneri 2027'ye uçur",
      flyLantern: () => {
        const el = typeof document !== 'undefined' ? document.getElementById('yoWish') : null;
        const typed = ((el && el.value) || '').replace(/[<>&"]/g, '').trim().slice(0, 34);
        const text = typed || (wsel >= 0 ? WISH[wsel] : '');
        if (!text) { this.setState({ wishErr: true }); return; }
        this.setState({ wishText: text, flying: true, wishErr: false });
        try { localStorage.setItem('yo-wish', JSON.stringify({ text })); } catch (e) { /* kaydedilemezse yalnızca bu oturumda */ }
        setTimeout(() => this.setState({ flown: true, flying: false }), 5600);
      },
      newWish: () => {
        const el = typeof document !== 'undefined' ? document.getElementById('yoWish') : null; if (el) el.value = '';
        try { localStorage.removeItem('yo-wish'); } catch (e) { /* yoksay */ }
        this.setState({ flown: false, flying: false, wish: -1, wishText: '' });
      } };
    WISH.forEach((w, i) => { wishVals['wish' + i] = () => this.setState({ wish: i, wishErr: false }); wishVals['wish' + i + 'P'] = wsel === i ? 'true' : 'false'; });
    Object.assign(leafVals, wishVals, {
      cardDefault: () => { const ta = typeof document !== 'undefined' ? document.getElementById('yoCardText') : null; if (ta) { ta.value = CARD.defaultText; try { localStorage.setItem('yo-card', ta.value); } catch (e) { /* yoksay */ } } this.setState({ cardMsg: '' }); },
      cardDownload: () => { this.downloadCard(); },
      cardNote: this.state.cardMsg || 'satırlara kendin de yazabilirsin, en fazla 6 satır' });
    // Kişilik testi: sorular tek tek; sonuç yalnızca cevaplardan
    const QZ = ${JSON.stringify(P910.quizMeta)};
    const rawAns = this.state.ans || [];
    const ans = rawAns.every((j, i) => QZ[i] && QZ[i].o[j]) ? rawAns : [], qi = this.state.qi === undefined ? -1 : this.state.qi, nQ = QZ.length;
    const done = qi >= nQ && ans.length >= nQ;
    const result = (() => {
      if (!done) return '';
      const pts = {}, prim = {};
      ans.forEach((j, i) => { const o = QZ[i].o[j]; pts[o.p] = (pts[o.p] || 0) + 2; prim[o.p] = (prim[o.p] || 0) + 1; pts[o.s] = (pts[o.s] || 0) + 1; });
      const first = QZ[0].o[ans[0]].p;
      return ['G', 'M', 'R', 'B', 'D', 'K'].sort((a, b) => (pts[b] || 0) - (pts[a] || 0) || (prim[b] || 0) - (prim[a] || 0) || (b === first) - (a === first))[0];
    })();
    const quizVals = { qsD: qi < 0 ? 'block' : 'none', qdD: done ? 'block' : 'none', rDone: done, rNotDone: !done,
      qStart: () => this.setState({ qi: 0 }),
      qBack: () => this.setState({ qi: Math.max(-1, qi - 1) }),
      revealNow: () => this.revealScratch(),
      retake: () => { this._scrEl = null; this.setState({ ans: [], qi: 0, scratched: false, scrFade: false, scrReady: false }); this.saveQuiz([], false); },
      scrD: this.state.scratched ? 'none' : 'block', scrOp: this.state.scrFade ? 0 : 1,
      scrBg: this.state.scrReady ? 'transparent' : 'linear-gradient(135deg, #E9E9F1, #CFC6EE 30%, #F7C9DC 55%, #C9F0E4 80%, #E6E6EE)',
      scrLblD: this.state.scrReady || this.state.scrFade || this.state.scratched ? 'none' : 'block',
      revealD: this.state.scratched ? 'none' : 'inline-block', retakeD: this.state.scratched ? 'inline-block' : 'none' };
    ['G', 'M', 'R', 'B', 'D', 'K'].forEach(k => { quizVals['cv' + k + 'D'] = result === k ? 'block' : 'none'; });
    this._sumRes = done && this.state.scratched ? SUM.types[result] : '';
    Object.assign(quizVals, {
      sumDownload: () => this.downloadSum(),
      restart: () => this.setState({ step: 0, openMonth: -1, sumMsg: '' }),
      sumMsg: this.state.sumMsg || '',
      sumStory: this._sumRes ? this._sumRes.toLocaleUpperCase('tr') : '10. SAYFADA KAZI',
      sumBtn: this.state.sumMsg === 'Özetin indirildi, hikâyende paylaşabilirsin' ? 'İndirildi' : this.state.sumMsg ? 'Bir daha dene' : 'Özetini indir'
    });
    QZ.forEach((q, i) => {
      quizVals['q' + i + 'D'] = qi === i ? 'block' : 'none';
      q.o.forEach((o, j) => {
        quizVals['q' + i + 's' + j] = ans[i] === j ? 'true' : 'false';
        quizVals['q' + i + 'o' + j] = () => {
          const a = ans.slice(); a[i] = j;
          const last = i === nQ - 1, upd = { ans: a, qi: i + 1 };
          if (last) { this._scrEl = null; Object.assign(upd, { scratched: false, scrFade: false, scrReady: false }); }
          this.setState(upd); this.saveQuiz(a, last ? false : !!this.state.scratched);
        };
      });
    });
    Object.assign(leafVals, quizVals);
    // Ödül zarfları: dokununca kapak açılır, kazanan kart yukarı kayar
    const aw = ${JSON.stringify(P78.awMeta)};
    const rev = this.state.rev || {};
    const awards7 = aw.map(a => { const o = !!rev[a.i], w = Y.awards[a.i] || {}; a = Object.assign({}, a, { title: w.has ? w.title : '2027’de belli olur', typLine: a.typ + (w.rating ? ' · ' + w.rating : '') }); return Object.assign({}, a, { exp: o ? 'true' : 'false', label: o ? a.cat + ': ' + a.title : a.cat + ' zarfını aç', flapT: o ? 'scaleY(-1)' : 'none', flapZ: o ? 1 : 4, flapZd: o ? '0s' : '.45s', cardT: o ? 'translateY(-46px)' : 'translateY(6px)', cardOp: o ? 1 : 0, sealOp: o ? 0 : 1, go: () => this.setState({ rev: Object.assign({}, rev, { [a.i]: !o }) }) }); });
    // Ayların kutuları ve kartı
    const KRAFT = ${JSON.stringify(P56.kraft)};
    const months = ${JSON.stringify(P56.meta)}.map(g => {
      const list = Y.months[g.i] || [], empty = !list.length;
      // Eski kayıtlarda tür yoktur: hepsi o ay bitirilmiştir.
      const started = list.filter(x => x.kind === 'started').length, done = list.length - started;
      const tally = [done ? done + ' bitirdin' : '', started ? started + ' başladın' : ''].filter(Boolean).join(' · ');
      return Object.assign({}, g, { empty, n: list.length, tally, wrap: empty ? KRAFT[0] : g.wrap, rib: empty ? KRAFT[1] : g.rib,
        items: list.map(x => ({ title: x.title, dF: x.category === 'film' ? 'inline-block' : 'none', dD: x.category === 'dizi' ? 'inline-block' : 'none', dK: x.category === 'kitap' ? 'inline-block' : 'none',
          tD: x.kind === 'started' ? 'none' : 'inline-block', tS: x.kind === 'started' ? 'inline-block' : 'none' })) });
    });
    const openM = this.state.openMonth === undefined ? -1 : this.state.openMonth;
    const mkGifts = (from) => months.slice(from, from + 6).map(g => {
      const isOpen = openM === g.i;
      return { m: g.m, x: g.x, y: g.y, wrap: g.wrap, rib: g.rib,
        exp: isOpen ? 'true' : 'false',
        label: isOpen ? g.m + ' kartını kapat' : g.m + ' kutusunu aç',
        lidT: isOpen ? 'translate(44px, 22px) rotate(80deg)' : 'none',
        glowOp: isOpen ? 1 : 0,
        burst: isOpen ? 'burst .9s ease-out .05s both' : 'none',
        toggle: () => this.setState({ openMonth: isOpen ? -1 : g.i, ['last' + (g.i < 6 ? 5 : 6)]: g.i }) };
    });
    const cardVals = (k, from) => {
      const lk = 'last' + (from < 6 ? 5 : 6), last = this.state[lk] === undefined ? from : this.state[lk];
      const g = months[last], open = openM >= from && openM < from + 6;
      const o = { [k + 'Title']: g.m, [k + 'Items']: g.items, [k + 'Full']: !g.empty, [k + 'Empty']: g.empty,
        [k + 'Sub']: g.empty ? 'kutudan bir not çıktı' : g.tally,
        [k + 'T']: open ? 'none' : 'scale(.12)', [k + 'Op']: open ? 1 : 0, [k + 'PE']: open ? 'auto' : 'none',
        [k + 'Origin']: (g.x + 75 - 14) + 'px ' + (g.y + 60 - 84) + 'px' };
      return o;
    };
    Object.assign(leafVals, cardVals('c5', 0), cardVals('c6', 6));
    return Object.assign(leafVals, {
      roomT: step === 0 ? 'none' : 'translate(85px, -180px) scale(3.4)',
      roomF: step === 0 ? (this.state.intro === 'on' || this.state.intro === 'later' ? 'brightness(.32) blur(2px) saturate(.8)' : 'none') : 'blur(5px) brightness(.55) saturate(1.1)',
      flatBtn: step === 0 ? 'block' : 'none',
      roomHint: step === 0 && this.state.intro === 'off',
      introOn: this.state.intro !== 'off', introMain: this.state.intro === 'on', introWait: this.state.intro === 'later',
      introOp: this.state.intro === 'leaving' ? 0 : 1,
      introCardT: this.state.intro === 'leaving' ? 'translateY(-70px) scale(.94)' : 'none',
      enterRoom: () => { this.startMusic(); this.introSeen(); this.setState({ intro: 'leaving' }); setTimeout(() => this.setState({ intro: 'off' }), 950); },
      introLater: () => { this.introSeen(); this.setState({ intro: 'later' }); },
      zoom: () => { this.startMusic(); set(1); },
      muted: this.state.muted,
      soundOn: !this.state.muted,
      mutedStr: this.state.muted ? 'true' : 'false',
      muteVis: this.state.noMusic ? 'hidden' : 'visible',
      muteLabel: this.state.muted ? 'Müziği aç' : 'Müziği kapat',
      toggleMute: () => this.toggleMute(),
      tableOp: step === 0 ? 0 : 1,
      tableDelay: step === 1 ? '.8s' : '0s',
      bookPE: step === 0 ? 'none' : 'auto',
      bookOp: step === 0 ? 0 : 1,
      bookDelay: step === 1 ? '.9s' : step === 2 ? '.35s' : '0s',
      bookT: step === 0 ? 'translateX(-${W / 2}px) translateY(70px) rotateX(60deg) scale(.55)' : step === 1 ? 'translateX(-${W / 2}px)' : 'none',
      shadowL: open ? '0px' : '${W}px',
      shadowW: open ? '${W * 2}px' : '${W}px',
      spineOp: open ? 1 : 0,
      gutterOp: open ? 1 : 0,
      edgeDelay: open ? '1s' : '0s',
      bandOp: open ? 0 : 1,
      bandT: open ? 'translateX(40px)' : 'none',
      bandDelay: '0s',
      coverCursor: step === 1 ? 'pointer' : 'default',
      openCover: () => { if (step === 1) set(2); },
      y: Y,
      awards7,
      gifts5: mkGifts(0),
      gifts6: mkGifts(6),
      closeCard: () => this.setState({ openMonth: -1 }),
      nextPage: () => { if (step >= 2 && step < 8) this.setState({ step: step + 1, openMonth: -1 }); },
      prevPage: () => { if (step > 2) this.setState({ step: step - 1, openMonth: -1 }); },
      nextD: step >= 2 && step < 8 ? 'block' : 'none',
      prevD: step > 2 ? 'block' : 'none',
      bookHint: step >= 1,
      hintDelay: step === 1 ? '1.8s' : step === 2 ? '2.6s' : '1.2s',
      bookHintText: step === 1 ? 'Açmak için ajandaya dokun' : step < 4 ? 'Sayfayı çevirmek için sağ üst köşeye dokun' : step === 4 ? 'Kutulara dokun, o ay ne yaptığın çıksın' : step === 5 ? 'Zarflara dokun, kazananlar açıklansın' : step === 6 ? 'Ekrandaki soruları cevapla, sonucu yan sayfada kazı' : step === 7 ? 'Feneri uçur, sonra kartını yaz ve indir' : "Sticker'ını yapıştır, sonra özetini indir",
      steps: names.map((name, i) => ({ name, n: i + 1, go: () => { if (i > 0) this.startMusic(); this.setState({ step: i, intro: 'off' }); }, cur: i === step ? 'step' : 'false', bg: i === step ? '#E8C877' : 'rgb(255 255 255 / .08)', fg: i === step ? '#1A120C' : '#F4EDE2' }))
    });
  }
}
</script>
</body>
</html>
`
fs.writeFileSync(path.join(out, 'YilOzetiOda.dc.html'), html)
console.log('ok', Math.round(html.length / 1024) + ' KB')
// Telefon panosu için parçalar (gen-mobile.cjs okur)
fs.writeFileSync(path.join(out, 'mobile-parts.json'), JSON.stringify({
  defs: DEFS, roomSvg, coverFront, introOverlay: INTRO.overlay,
  pages: [P12.page1, P12.page2, P34.page3, P56.page4, P56.page5, P56.page6, P78.page7, P78.page8, P910.page9, P910.page10, P1112.page11, P12C.page12, P13.page13, P14.page14]
}))
