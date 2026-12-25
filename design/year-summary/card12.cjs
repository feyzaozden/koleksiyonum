// Sayfa 12: arkadaşa yılbaşı kartı. Mavi grenli gökyüzü, kuyruklu yıldızlar ve parıltı kümeleri.
// Kartın satırlarına doğrudan yazılır (en fazla 6 satır), hazır metin dolu gelir; "Kartı indir" kartı PNG olarak indirir.
module.exports = ({ hand }) => {
  const f = v => (+v).toFixed(1)
  let sd = 4242
  const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646 }
  const CW = 308, CH = 380
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 6; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const defaultText = "Yeni yılın sana bol kahkaha, güzel hikâyeler ve yarım kalmayan mutluluklar getirsin. 2027'de birlikte izleyecek, okuyacak, dinleyecek nice şey biriktirelim. Mutlu yıllar!"

  // Gökyüzü: kuyruklu yıldızlar ve parıltı kümeleri (indirilen resimde de aynı yerlerde çizilir)
  const sparks = [[150, 152, 6, 64], [300, 158, 5, 50], [14, 160, 5, 46], [296, 350, 5, 30], [130, 372, 5, 40], [212, 366, 4, 30], [58, 142, 4, 36], [112, 150, 4, 28], [214, 152, 6, 70], [146, 342, 4, 22], [190, 140, 4, 26]]
  const clusters = [[262, 150, 14], [118, 356, 14], [26, 150, 10]].map(([x, y, rad]) => ({ x, y, dots: Array.from({ length: 26 }, () => { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad; return [+(x + Math.cos(a) * d).toFixed(1), +(y + Math.sin(a) * d * .85).toFixed(1), +(.6 + r() * 1.4).toFixed(2)] }) }))
  const starD = s => `M0 ${-s} Q0 0 ${s} 0 Q0 0 0 ${s} Q0 0 ${-s} 0 Q0 0 0 ${-s} Z`
  const skySvg = `<svg width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}" aria-hidden="true" style="position: absolute; inset: 0">
<defs><linearGradient id="trailG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".6"/></linearGradient>
<radialGradient id="sparkG"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
${sparks.map(([x, y, s, t]) => `<rect x="${x - .8}" y="${y - t}" width="1.6" height="${t}" fill="url(#trailG)"/><circle cx="${x}" cy="${y}" r="${s * 2.6}" fill="url(#sparkG)"/><path d="${starD(s)}" fill="#fff" transform="translate(${x} ${y})"/>`).join('')}
${clusters.map(c => c.dots.map(([x, y, rr]) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="#fff" fill-opacity="${rr > 1.4 ? .95 : .7}"/>`).join('')).join('')}
</svg>`

  // Süsler: tepeden sarkan iki top, posta pulu, kadeh tokuşturan iki şampanya kadehi
  const bauble = (x, len, rad, c1, c2) => `<path d="M${x} 0 V${len}" stroke="#fff" stroke-opacity=".8" stroke-width="1"/><rect x="${x - 3.5}" y="${len}" width="7" height="5" rx="1.2" fill="#F2D08A"/><circle cx="${x}" cy="${len + 5 + rad}" r="${rad}" fill="url(#${c1})"/><path d="M${x - rad * .9} ${len + 5 + rad} Q${x} ${len + 5 + rad * 1.5} ${x + rad * .9} ${len + 5 + rad}" stroke="${c2}" stroke-width="1.6" fill="none"/><ellipse cx="${f(x - rad * .35)}" cy="${f(len + 5 + rad * .6)}" rx="${f(rad * .3)}" ry="${f(rad * .18)}" fill="#fff" fill-opacity=".8"/>`
  const flute = 'M-8 0 H8 C8 20 5 30 0 32 C-5 30 -8 20 -8 0 Z'
  const fluteLiq = 'M-7.4 9 H7.4 C7 21 4.5 29 0 31 C-4.5 29 -7 21 -7.4 9 Z'
  const decoSvg = `<svg width="${CW}" height="${CH}" viewBox="0 0 ${CW} ${CH}" aria-hidden="true" style="position: absolute; inset: 0; overflow: visible">
<defs><radialGradient id="cbG" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF4C8"/><stop offset=".5" stop-color="#E0AE48"/><stop offset="1" stop-color="#8A5A12"/></radialGradient>
<radialGradient id="cbR" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFB3C0"/><stop offset=".5" stop-color="#D9364A"/><stop offset="1" stop-color="#7A1020"/></radialGradient>
<radialGradient id="cbS" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#CFE2F6"/><stop offset="1" stop-color="#6E8EB0"/></radialGradient></defs>
${bauble(184, 34, 11, 'cbG', '#FFF4C8')}${bauble(204, 56, 8, 'cbR', '#FFD0D8')}${bauble(168, 74, 7, 'cbS', '#fff')}
<g transform="translate(234 70) rotate(4)"><rect x="-2" y="-2" width="60" height="70" fill="#fff"/><rect x="0" y="0" width="56" height="66" fill="#fff" stroke="#fff" stroke-width="4" stroke-dasharray="3 3"/><rect x="5" y="5" width="46" height="56" fill="#1E5FA8"/><path d="M28 14 L40 38 H16 Z M28 24 L44 50 H12 Z" fill="#2F8F5E"/><rect x="25" y="50" width="6" height="6" fill="#8A5428"/><path d="${starD(4)}" fill="#FFE45C" transform="translate(28 12)"/><text x="28" y="58" text-anchor="middle" font-family="Onest, sans-serif" font-weight="700" font-size="6" fill="#fff">2027</text></g>
<g transform="translate(60 348) rotate(-8)"><circle cx="1.5" cy="2.5" r="25" fill="#1E4E8A" fill-opacity=".3"/><circle r="25" fill="#fff"/><circle r="20.5" fill="#FFF6DC" stroke="#E0AE48" stroke-width="3"/><path d="M0.0 -14.0 L0.0 -17.5" stroke="#1E5FA8" stroke-width="1.8" stroke-linecap="round"/><path d="M7.7 -13.4 L8.7 -15.2" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M13.4 -7.8 L15.2 -8.8" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M14.0 -0.0 L17.5 -0.0" stroke="#1E5FA8" stroke-width="1.8" stroke-linecap="round"/><path d="M13.4 7.7 L15.2 8.7" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M7.7 13.4 L8.7 15.2" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M0.0 14.0 L0.0 17.5" stroke="#1E5FA8" stroke-width="1.8" stroke-linecap="round"/><path d="M-7.7 13.4 L-8.7 15.2" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M-13.4 7.8 L-15.2 8.8" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M-14.0 0.0 L-17.5 0.0" stroke="#1E5FA8" stroke-width="1.8" stroke-linecap="round"/><path d="M-13.4 -7.8 L-15.2 -8.8" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M-7.8 -13.4 L-8.8 -15.2" stroke="#1E5FA8" stroke-width="1" stroke-linecap="round"/><path d="M0 0 L0 -10" stroke="#1C1A1A" stroke-width="2.4" stroke-linecap="round"/><path d="M0 0 L-1.6 -14.5" stroke="#D9364A" stroke-width="1.6" stroke-linecap="round"/><circle r="2" fill="#1C1A1A"/><text y="9" text-anchor="middle" font-family="Onest, sans-serif" font-weight="700" font-size="4.6" fill="#1E5FA8">00:00</text></g>
<path d="${starD(4)}" fill="#FFE45C" transform="translate(92 326)"/><path d="${starD(3)}" fill="#fff" transform="translate(30 324)"/><path d="${starD(2.6)}" fill="#fff" transform="translate(100 340)"/>
</svg>`

  const page12 = `<div class="paper right" style="background: #F4EEE2">
<div class="ycard" style="left: 16px; top: 14px; width: ${CW}px; height: ${CH}px">
${skySvg}
<span class="ygrain"></span>
${decoSvg}
<div class="yhny">HAPPY<br>NEW<br>YEAR</div>
<div style="position: absolute; left: 216px; top: 22px; width: 80px; ${hand}; color: #fff"><span style="font-size: 14px; font-weight: 600; opacity: .85">tarih:</span></div>
<div style="position: absolute; left: 212px; top: 36px; width: 86px; text-align: center; ${hand}; font-size: 21px; font-weight: 700; line-height: 1; color: #fff; padding-bottom: 3px; border-bottom: 1.5px dotted rgb(255 255 255 / .85)">01/01/2027</div>
<textarea id="yoCardText" class="ylines" rows="6" maxlength="220" aria-label="Kartın yazısı, en fazla 6 satır" placeholder="${defaultText}" spellcheck="false"></textarea>
<div style="position: absolute; left: 160px; top: 326px; width: 132px; ${hand}; color: #fff"><span style="font-size: 14px; font-weight: 600; opacity: .85">adres:</span></div>
<div style="position: absolute; left: 160px; top: 340px; width: 132px; text-align: right; ${hand}; font-size: 24px; font-weight: 700; line-height: 1; color: #fff; padding-bottom: 3px; border-bottom: 1.5px dotted rgb(255 255 255 / .85)">koleksiyonum</div>
</div>
<div style="position: absolute; left: 0; right: 0; top: 404px; display: flex; justify-content: center; gap: 10px; z-index: 5">
<button onClick="{{cardDefault}}" class="ybtn">Hazır metni kullan</button>
<button onClick="{{cardDownload}}" class="ybtn ybtn-main"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>Kartı indir</button></div>
<div style="position: absolute; left: 0; right: 0; top: 446px; text-align: center; z-index: 5; font: 500 10.5px/1 Onest, sans-serif; color: #6E5A44">{{cardNote}}</div>
${pnum(12, '#7A6553')}
</div>`

  const css = `.ycard{position:absolute;overflow:hidden;border-radius:10px;background:radial-gradient(60% 40% at 30% 20%,rgb(255 255 255 / .22),transparent 70%),radial-gradient(50% 40% at 80% 70%,rgb(255 255 255 / .16),transparent 70%),linear-gradient(180deg,#6CB2EE 0%,#4A96E4 55%,#5EA8EC 100%);box-shadow:0 0 0 5px #fff,0 8px 16px rgb(40 60 100 / .3);transform:rotate(-1deg)}
.ygrain{position:absolute;inset:0;pointer-events:none;opacity:.45;mix-blend-mode:soft-light;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .9 0'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E")}
.yhny{position:absolute;left:18px;top:18px;font:italic 700 40px/.96 Georgia,'Times New Roman',serif;letter-spacing:.01em;color:#fff;text-shadow:0 0 14px rgb(255 255 255 / .55),0 2px 0 rgb(30 70 140 / .25)}
.ylines{position:absolute;left:20px;top:168px;width:268px;height:150px;box-sizing:border-box;margin:0;padding:0 2px;border:0;outline:0;resize:none;overflow:hidden;background:transparent;background-image:radial-gradient(circle,rgb(255 255 255 / .9) 1px,transparent 1.4px);background-size:6px 25px;background-position:0 11px;font-family:'Caveat',cursive;font-size:21px;font-weight:600;line-height:25px;color:#fff;text-shadow:0 1px 3px rgb(20 60 130 / .55);caret-color:#FFE45C}
.ylines::placeholder{color:#fff;opacity:1}
.ylines:focus-visible{box-shadow:0 0 0 2px rgb(255 228 92 / .9);border-radius:4px}
.ybtn{height:34px;padding:0 14px;display:inline-flex;align-items:center;gap:6px;border-radius:999px;border:1.5px solid #1E5FA8;background:#fff;color:#1E5FA8;font:600 12px/1 Onest,sans-serif;cursor:pointer}
.ybtn-main{background:#1E5FA8;color:#fff}
.ybtn:focus-visible{outline:2px solid #1E5FA8;outline-offset:2px}`

  const cardData = { CW, CH, sparks, clusters, defaultText, flute, fluteLiq }
  return { page12, css, cardData }
}
