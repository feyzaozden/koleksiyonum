// Sayfa 5 ve 6: ayların hediye kutuları (sayfa başına 6 ay). Kutuya dokununca o ay bitirilen film, dizi ve kitapların hepsi büyük bir kartta açılır. Müzik yazılmaz.
module.exports = ({ hand, W, H }) => {
  const f = v => (+v).toFixed(1)
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 6; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const star = (x, y, s, rot, cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; transform: rotate(${rot}deg); filter: drop-shadow(0 1.5px 1px rgb(0 0 0 / .35)); z-index: 5; overflow: visible"><path d="M12 1.5 l3.1 6.6 7.2 .9 -5.3 5 1.4 7.1 -6.4 -3.6 -6.4 3.6 1.4 -7.1 -5.3 -5 7.2 -.9 Z" fill="url(#gstar)" stroke="#A97B1E" stroke-width=".6" stroke-linejoin="round"/></svg>`
  const washi = (style, c1, c2) => `<span class="washi" style="${style}; background: repeating-linear-gradient(45deg, ${c1} 0 7px, ${c2} 7px 14px)"></span>`

  const months = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
  const wraps = [
    ['radial-gradient(circle, rgb(255 255 255 / .6) 2.4px, transparent 3px) 0 0 / 13px 13px, #E8476A', '#FFD23F'],
    ['repeating-linear-gradient(45deg, #F6C445 0 8px, #FFDF85 8px 16px)', '#2E6FD8'],
    ['radial-gradient(circle, #FFE08A 2px, transparent 2.6px) 0 0 / 12px 12px, #2E6FD8', '#FF8FB1'],
    ['repeating-linear-gradient(90deg, #36B37E 0 7px, #6BD3A4 7px 14px)', '#FFF6E4'],
    ['linear-gradient(90deg, rgb(255 255 255 / .28) 50%, transparent 50%) 0 0 / 16px 16px, linear-gradient(rgb(255 255 255 / .28) 50%, transparent 50%) 0 0 / 16px 16px, #9B5DE5', '#FFE45C'],
    ['repeating-linear-gradient(-45deg, #FF8C42 0 7px, #FFB27A 7px 14px)', '#7A2CBF'],
    ['radial-gradient(circle, #fff 1.8px, transparent 2.4px) 0 0 / 10px 10px, #00A6A6', '#E8476A'],
    ['repeating-linear-gradient(0deg, #FF8FB1 0 6px, #FFC2D6 6px 12px)', '#36B37E'],
    ['linear-gradient(90deg, rgb(0 0 0 / .12) 50%, transparent 50%) 0 0 / 18px 18px, linear-gradient(rgb(0 0 0 / .12) 50%, transparent 50%) 0 0 / 18px 18px, #FFD23F', '#C2185B'],
    ['radial-gradient(circle, #FFD23F 2px, transparent 2.6px) 0 0 / 12px 12px, #C2185B', '#FFF6E4'],
    ['repeating-linear-gradient(45deg, #6E7FE0 0 8px, #9AA6F0 8px 16px)', '#FFD23F'],
    ['radial-gradient(circle, rgb(255 255 255 / .7) 2.4px, transparent 3px) 0 0 / 14px 14px, #36B37E', '#E8476A']
  ]
  const kraft = ['repeating-linear-gradient(90deg, rgb(90 60 30 / .08) 0 1px, transparent 1px 5px), linear-gradient(160deg, #D2AE84, #B48A5E)', '#7A5A3A']
  const cell = i => { const k = i % 6; return { x: 18 + (k % 2) * 154, y: 90 + Math.floor(k / 2) * 122 } }
  const months12 = months.map((m, i) => ({ m, i, ...cell(i) }))

  const burstStars = Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2, d = 46 + (k % 2) * 14; return `<span class="bstar" style="--dx: ${f(Math.cos(a) * d)}px; --dy: ${f(Math.sin(a) * d - 8)}px; background: ${['#FFE45C', '#FFFFFF', '#FF8FB1', '#7FD3B4'][k % 4]}"></span>` }).join('')
  const ic = {
    F: '<svg class="kic" style="display: {{it.dF}}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#C2185B" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="film" role="img"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5M2 15h5M17 9h5M17 15h5"/></svg>',
    D: '<svg class="kic" style="display: {{it.dD}}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#2E6FD8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="dizi" role="img"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 2l4 5 4-5"/></svg>',
    K: '<svg class="kic" style="display: {{it.dK}}" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1F7A52" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-label="kitap" role="img"><path d="M12 7v14M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/></svg>'
  }
  const boxes = key => `<sc-for list="{{${key}}}" as="g"><button onClick="{{g.toggle}}" aria-label="{{g.label}}" aria-expanded="{{g.exp}}" class="hbox" style="left: {{g.x}}px; top: {{g.y}}px">
<span class="hglow" style="opacity: {{g.glowOp}}"></span>
<span class="hbody" style="background: {{g.wrap}}"><span class="hrib" style="background: {{g.rib}}"></span></span>
<span class="hlid" style="background: {{g.wrap}}; transform: {{g.lidT}}"><span class="hrib" style="background: {{g.rib}}"></span><span class="hbow" style="color: {{g.rib}}"></span></span>
<span class="hburst" style="animation: {{g.burst}}">${burstStars}</span>
<span class="htag">{{g.m}}</span>
</button></sc-for>`
  // Ayın kartı: kutudan büyüyerek açılır, o ay başlananları ve bitirilenleri yazar; her satırın sonunda türü durur
  // (bitirdin = dolu etiket, başladın = çerçeveli etiket)
  const card = k => `<div class="mcard" role="dialog" aria-label="{{${k}Title}} ayında başladıkların ve bitirdiklerin" style="transform: {{${k}T}}; opacity: {{${k}Op}}; transform-origin: {{${k}Origin}}; pointer-events: {{${k}PE}}">
${washi('left: 116px; top: -9px; width: 72px; height: 18px; transform: rotate(-3deg)', '#FFD23F', '#FFF0A8')}
<span class="mstitch"></span>
<button onClick="{{closeCard}}" class="mclose" aria-label="Kartı kapat"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
<div style="position: absolute; left: 22px; top: 16px; ${hand}; font-size: 40px; font-weight: 700; line-height: 1; color: #C2185B">{{${k}Title}}</div>
<div style="position: absolute; left: 24px; top: 58px; ${hand}; font-size: 19px; color: #5A4636">{{${k}Sub}}</div>
<sc-if value="{{${k}Full}}" hint-placeholder-val="{{ true }}"><div class="mlist"><sc-for list="{{${k}Items}}" as="it"><div class="mrow">${ic.F}${ic.D}${ic.K}<span>{{it.title}}</span><em class="mtag mtag-d" style="display: {{it.tD}}">bitirdin</em><em class="mtag mtag-s" style="display: {{it.tS}}">başladın</em></div></sc-for></div></sc-if>
<sc-if value="{{${k}Empty}}" hint-placeholder-val="{{ false }}"><div style="position: absolute; left: 0; right: 0; top: 110px; text-align: center; ${hand}">
<svg width="120" height="110" viewBox="0 0 120 110" aria-hidden="true"><path d="M78 14 A44 44 0 1 0 100 82 A36 36 0 1 1 78 14 Z" fill="#FFD23F" stroke="#E0952A" stroke-width="2"/><circle cx="50" cy="60" r="3" fill="#7A5A3A"/><path d="M40 72 q8 6 16 0" stroke="#7A5A3A" stroke-width="2.2" fill="none" stroke-linecap="round"/><text x="88" y="30" font-family="'Caveat', cursive" font-size="20" font-weight="700" fill="#5A4636">z</text><text x="100" y="16" font-family="'Caveat', cursive" font-size="15" font-weight="700" fill="#5A4636">z</text></svg>
<div style="font-size: 40px; font-weight: 700; color: #7A5A3A; line-height: 1">mola ayı</div><div style="font-size: 22px; color: #5A4636; margin-top: 6px">bu ay ne başladın ne bitirdin,<br>dinlenmek de güzel</div></div></sc-if>
</div>`

  const head = (title, sub, color) => `<div style="position: absolute; left: 18px; top: 16px; z-index: 3; padding: 6px 14px 8px; background: #FFF8EC; color: ${color}; transform: rotate(-2.5deg); box-shadow: 0 3px 6px rgb(0 0 0 / .4); clip-path: polygon(0 6%, 20% 0, 50% 5%, 80% 0, 100% 6%, 98% 50%, 100% 94%, 70% 100%, 40% 95%, 10% 100%, 0 92%, 2% 50%); ${hand}; line-height: .95"><span style="display: block; font-size: 29px; font-weight: 700">${title}</span></div>
<div style="position: absolute; left: 22px; top: 62px; z-index: 3; ${hand}; font-size: 18px; color: #FFE9A8">${sub}</div>`
  const skyStars = `<span style="position: absolute; inset: 0; background: radial-gradient(circle, #FFE9A8 0 1px, transparent 1.5px) 0 0 / 23px 29px, radial-gradient(circle, #FFFFFF 0 .8px, transparent 1.2px) 11px 14px / 31px 23px; opacity: .55"></span>`
  const page5 = `<div class="paper left" style="background: radial-gradient(60% 40% at 80% 10%, rgb(155 93 229 / .55), transparent 70%), radial-gradient(60% 45% at 10% 90%, rgb(0 166 166 / .45), transparent 70%), #141B3C; color: #FFF6E4">
${skyStars}
${head('yılın hediye kutuları', '', '#2A1E66')}
<div style="position: absolute; left: 22px; top: 62px; z-index: 3; ${hand}; font-size: 18px; color: #FFE9A8">Ocak → Haziran · başladıkların, bitirdiklerin</div>
${washi('left: 46px; top: 8px; width: 60px; height: 18px; transform: rotate(5deg)', '#FFD23F', '#FFF0A8')}
${boxes('gifts5')}
${star(300, 22, 22, 14, 'twk')}${star(8, 452, 14, -10)}${star(160, 446, 16, 8, 'twk')}
${card('c5')}
${pnum(5, '#FFE9A8')}
</div>`
  const page6 = `<div class="paper right" style="background: radial-gradient(60% 45% at 20% 10%, rgb(232 71 106 / .5), transparent 70%), radial-gradient(60% 45% at 90% 85%, rgb(255 140 66 / .35), transparent 70%), radial-gradient(50% 40% at 50% 50%, rgb(155 93 229 / .3), transparent 70%), #2A1240; color: #FFF6E4">
${skyStars}
${head('…ve yılın geri kalanı', '', '#7A1E4E')}
<div style="position: absolute; left: 22px; top: 62px; z-index: 3; ${hand}; font-size: 18px; color: #FFE9A8">Temmuz → Aralık · kutuya dokun, kart açılsın</div>
${washi('right: 40px; top: 10px; width: 64px; height: 18px; transform: rotate(-4deg)', '#7FD3B4', '#C9F0E1')}
${boxes('gifts6')}
${star(304, 64, 18, 10, 'twk')}${star(150, 448, 16, -12)}${star(14, 450, 14, 20, 'twk')}
${card('c6')}
${pnum(6, '#FFE9A8')}
</div>`

  // ---- Sayfa 4: yılın 10/10'ları (ipe mandallı polaroidler) + yılın ilk ve son içeriği (tren bileti) ----
  const pola = `<sc-for list="{{y.tens}}" as="p"><div style="position: absolute; left: {{p.x}}px; top: {{p.y}}px; width: 88px; padding: 6px 6px 0; height: 104px; box-sizing: border-box; background: #FFFDF8; transform: rotate({{p.rot}}deg); transform-origin: 50% 0; box-shadow: 0 6px 10px rgb(10 40 40 / .35), 0 1px 2px rgb(0 0 0 / .2); z-index: 3">
<div style="position: relative; height: 72px; background: linear-gradient(155deg, {{p.c1}}, {{p.c2}}); overflow: hidden">
<span style="position: absolute; left: {{p.dotX}}px; top: {{p.dotY}}px; width: {{p.dotS}}px; height: {{p.dotS}}px; border-radius: 50%; background: rgb(255 255 255 / .25)"></span>
<span style="position: absolute; left: -10px; right: -10px; bottom: {{p.bandY}}px; height: 18px; background: rgb(0 0 0 / .18); transform: rotate({{p.bandR}}deg)"></span>
<span style="position: absolute; left: 6px; right: 6px; bottom: 5px; font: 700 7px/1.1 Georgia, serif; letter-spacing: .06em; color: rgb(255 255 255 / .92); text-transform: uppercase">{{p.title}}</span>
<sc-if value="{{p.hasImg}}" hint-placeholder-val="{{ false }}"><img src="{{p.img}}" alt="" loading="lazy" referrerpolicy="no-referrer" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover"></sc-if>
<span style="position: absolute; right: 4px; top: 4px; padding: 1px 4px; border-radius: 3px; background: rgb(0 0 0 / .35); font: 700 7px/1.3 'Courier New', monospace; color: #fff; letter-spacing: .05em">{{p.type}}</span></div>
<div style="${hand}; font-size: 16px; font-weight: 700; line-height: 1.05; text-align: center; color: #2E2520; margin-top: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{p.title}}</div>
<span style="position: absolute; left: 50%; top: -12px; width: 10px; height: 26px; margin-left: -5px; border-radius: 2px; background: linear-gradient(90deg, #B98A5A, #E2B988 45%, #A8784A); box-shadow: 0 2px 2px rgb(0 0 0 / .3)"></span>
<span style="position: absolute; left: 50%; top: -2px; width: 12px; height: 3px; margin-left: -6px; background: #8A8F98"></span></div></sc-for>`
  const twine = (y, sag) => `<path d="M-4 ${y} Q170 ${y + sag} 344 ${y - 4}" fill="none" stroke="#C9A27A" stroke-width="2"/><path d="M-4 ${y} Q170 ${y + sag} 344 ${y - 4}" fill="none" stroke="#8A6A4A" stroke-width="2" stroke-dasharray="2 4" opacity=".6"/>`
  const bulbs = (y, sag) => Array.from({ length: 9 }, (_, i) => { const t = (i + .5) / 9, x = -4 + t * 348, yy = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag) + t * t * (y - 4) + 7; return `<circle cx="${f(x)}" cy="${f(yy)}" r="9" fill="url(#bulbGlow4)" class="twinkle" style="animation-delay: -${(i % 4) * .4}s"/><path d="M${f(x)} ${f(yy - 5)} v3" stroke="#555" stroke-width="2"/><ellipse cx="${f(x)}" cy="${f(yy + 1)}" rx="3" ry="4" fill="${['#FFE45C', '#FF8FB1', '#7FD3B4', '#FFB86B'][i % 4]}"/>` }).join('')
  const ticket = `<div style="position: absolute; left: 12px; top: 342px; width: 292px; height: 110px; transform: rotate(-2deg); z-index: 4; filter: drop-shadow(0 5px 6px rgb(10 40 40 / .4))">
<div style="position: absolute; inset: 0; border-radius: 8px; background: radial-gradient(circle at 228px 0, transparent 8px, #FFF4DC 8.5px) top / 100% 51% no-repeat, radial-gradient(circle at 228px 100%, transparent 8px, #FFF4DC 8.5px) bottom / 100% 51% no-repeat"></div>
<span style="position: absolute; left: 0; top: 0; bottom: 0; width: 10px; border-radius: 8px 0 0 8px; background: repeating-linear-gradient(180deg, #E8476A 0 8px, #FFD23F 8px 16px)"></span>
<span style="position: absolute; left: 228px; top: 10px; bottom: 10px; border-left: 2px dashed #CDB894"></span>
<div style="position: absolute; left: 20px; top: 8px; font: 700 9px/1 'Courier New', monospace; letter-spacing: .22em; color: #C2185B">2026 EKSPRESİ · TEK YÖN</div>
<div style="position: absolute; left: 20px; top: 24px; width: 96px">
<div style="font: 700 8px/1 'Courier New', monospace; letter-spacing: .15em; color: #7A6553">KALKIŞ · {{y.firstDate}}</div>
<div style="${hand}; font-size: 13px; color: #7A6553; margin-top: 3px">yıla bununla başladın</div>
<div style="${hand}; font-size: 17px; font-weight: 700; line-height: .95; color: #1F4D3A; margin-top: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">{{y.firstTitle}}</div></div>
<div style="position: absolute; left: 124px; top: 24px; width: 96px; text-align: right">
<div style="font: 700 8px/1 'Courier New', monospace; letter-spacing: .15em; color: #7A6553">VARIŞ · {{y.lastDate}}</div>
<div style="${hand}; font-size: 13px; color: #7A6553; margin-top: 3px">bununla bitirdin</div>
<div style="${hand}; font-size: 17px; font-weight: 700; line-height: .95; color: #1F4D3A; margin-top: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">{{y.lastTitle}}</div></div>
<svg width="200" height="20" viewBox="0 0 200 20" aria-hidden="true" style="position: absolute; left: 22px; top: 84px"><circle cx="6" cy="10" r="4.5" fill="#E8476A"/><circle cx="194" cy="10" r="4.5" fill="#2E6FD8"/><path d="M12 10 H188" stroke="#7A6553" stroke-width="1.6" stroke-dasharray="1 5" stroke-linecap="round"/>
<g transform="translate(92 2)"><rect x="0" y="3" width="22" height="11" rx="3" fill="#36B37E"/><rect x="3" y="5" width="5" height="4" rx="1" fill="#FFF4DC"/><rect x="10" y="5" width="5" height="4" rx="1" fill="#FFF4DC"/><path d="M22 6 h3 l2 5 h-5 Z" fill="#36B37E"/><circle cx="5" cy="15" r="2.2" fill="#2E2520"/><circle cx="17" cy="15" r="2.2" fill="#2E2520"/><path d="M-2 4 q-6 -2 -10 1" stroke="#CDB894" stroke-width="2" fill="none" stroke-linecap="round"/></g></svg>
<div style="position: absolute; left: 236px; top: 12px; width: 50px; text-align: center">
<div style="font: 700 8px/1 'Courier New', monospace; letter-spacing: .1em; color: #7A6553">DURAK</div>
<div style="font: 900 26px/1.1 'Arial Black', Impact, sans-serif; color: #C2185B; font-size: {{y.stopFs}}px">{{y.stop}}</div>
<div style="height: 24px; margin: 4px 6px 0; background: repeating-linear-gradient(90deg, #2E2520 0 2px, transparent 2px 3px, #2E2520 3px 4px, transparent 4px 7px)"></div>
<div style="font: 700 7px/1.6 'Courier New', monospace; color: #7A6553">{{y.yearNo}}</div></div>
</div>`
  const page4 = `<div class="paper right" style="background: radial-gradient(circle, rgb(255 255 255 / .5) 2px, transparent 2.6px) 0 0 / 26px 26px, radial-gradient(circle, rgb(255 228 92 / .55) 1.6px, transparent 2.2px) 13px 13px / 26px 26px, radial-gradient(70% 50% at 50% 30%, #7FD9CB, transparent 75%), linear-gradient(170deg, #4FC1B4, #2A9D8F 60%, #1E7A70); color: #2E2520">
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="position: absolute; inset: 0; z-index: 2; pointer-events: none"><defs><radialGradient id="bulbGlow4"><stop offset="0" stop-color="#FFF3B8" stop-opacity=".9"/><stop offset="1" stop-color="#FFF3B8" stop-opacity="0"/></radialGradient></defs>${twine(108, 22)}${twine(228, 18)}${bulbs(108, 22)}</svg>
<div style="position: absolute; left: 18px; top: 18px; z-index: 4; padding: 6px 14px 8px; background: #FFF8EC; color: #C2185B; transform: rotate(-3deg); box-shadow: 0 3px 6px rgb(0 0 0 / .3); clip-path: polygon(0 6%, 20% 0, 50% 5%, 80% 0, 100% 6%, 98% 50%, 100% 94%, 70% 100%, 40% 95%, 10% 100%, 0 92%, 2% 50%); ${hand}; line-height: .95"><span style="display: block; font-size: 30px; font-weight: 700">yılın 10/10'ları</span></div>
${washi('left: 58px; top: 10px; width: 56px; height: 18px; transform: rotate(6deg)', '#FF8FB1', '#FFD0DF')}
<div style="position: absolute; left: 22px; top: 64px; z-index: 4; ${hand}; font-size: 18px; color: #FFFDF5; text-shadow: 0 1px 2px rgb(0 60 60 / .5)">{{y.tensSub}}</div>
<div style="position: absolute; right: 48px; top: 40px; width: 58px; height: 58px; border-radius: 50%; border: 2.5px solid #C2185B; display: grid; place-items: center; transform: rotate(12deg); z-index: 4; background: rgb(255 248 236 / .85); font: 900 17px/1 'Arial Black', Impact, sans-serif; color: #C2185B; box-shadow: inset 0 0 0 3px rgb(255 248 236 / .85), inset 0 0 0 4.5px #C2185B">10/10</div>
${pola}
<sc-if value="{{y.tensMore}}" hint-placeholder-val="{{ true }}"><div style="position: absolute; left: 250px; top: 236px; z-index: 3; transform: rotate(8deg); transform-origin: 50% 0">
<span style="position: absolute; left: 30px; top: -8px; width: 2px; height: 16px; background: #8A6A4A"></span>
<div style="margin-top: 8px; width: 62px; height: 40px; background: #FFD23F; clip-path: polygon(22% 0, 100% 0, 100% 100%, 22% 100%, 0 50%); display: grid; place-items: center; padding-left: 10px; box-sizing: border-box; ${hand}; font-size: 18px; font-weight: 700; color: #2E2520; filter: drop-shadow(0 3px 3px rgb(0 0 0 / .3))">{{y.tensMoreText}}</div></div></sc-if>
${ticket}
${star(300, 300, 20, 14, 'twk')}${star(10, 220, 16, -12)}${star(228, 328, 14, 20, 'twk')}
${pnum(4, '#FFFDF5')}
</div>`

  const css = `.hbox{position:absolute;width:150px;height:118px;padding:0;border:0;background:transparent;cursor:pointer;z-index:2;font:inherit}
.hbox:focus-visible{outline:2px solid #FFE45C;outline-offset:2px;border-radius:12px}
.hglow{position:absolute;left:15px;top:4px;width:120px;height:100px;border-radius:50%;background:radial-gradient(closest-side,rgb(255 228 140 / .8),transparent);transition:opacity .6s ease}
.hbody{position:absolute;left:31px;top:42px;width:88px;height:54px;border-radius:4px;box-shadow:inset -12px 0 0 rgb(0 0 0 / .16),inset 0 8px 0 rgb(0 0 0 / .12),0 6px 8px rgb(0 0 0 / .45)}
.hbody .hrib{position:absolute;left:50%;top:0;bottom:0;width:12px;margin-left:-6px;box-shadow:inset -3px 0 0 rgb(0 0 0 / .15)}
.hlid{position:absolute;left:25px;top:26px;width:100px;height:18px;border-radius:4px;box-shadow:inset 0 -4px 0 rgb(0 0 0 / .18),0 3px 4px rgb(0 0 0 / .35);transform-origin:50% 100%;transition:transform .7s cubic-bezier(.3,1.6,.5,1)}
.hlid .hrib{position:absolute;left:50%;top:0;bottom:0;width:12px;margin-left:-6px}
.hbow{position:absolute;left:50%;top:-16px;width:0;height:0}
.hbow::before,.hbow::after{content:"";position:absolute;top:0;width:21px;height:16px;border:5px solid currentColor;border-radius:50% 50% 40% 40%;box-sizing:border-box}
.hbow::before{right:0;transform:rotate(-20deg)}.hbow::after{left:0;transform:rotate(20deg)}
.hburst{position:absolute;left:75px;top:40px;width:0;height:0;opacity:0}
.htag{position:absolute;left:0;right:0;top:98px;text-align:center;font:700 21px/1 'Caveat',cursive;color:#FFE45C;text-shadow:0 1px 2px rgb(0 0 0 / .5)}
.mcard{position:absolute;left:14px;top:84px;width:312px;height:370px;z-index:8;background:radial-gradient(circle,rgb(120 100 80 / .22) 1px,transparent 1.4px) 8px 8px / 17px 17px,#FFF8EC;border-radius:10px;box-shadow:0 18px 36px rgb(0 0 0 / .55),0 2px 4px rgb(0 0 0 / .3);color:#2E2520;transition:transform .7s cubic-bezier(.2,1.25,.4,1),opacity .35s ease}
.mstitch{position:absolute;inset:8px;border:1.6px dashed rgb(194 24 91 / .4);border-radius:7px;pointer-events:none}
.mclose{position:absolute;right:8px;top:8px;width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#7A1E4E;cursor:pointer;display:grid;place-items:center}
.mclose:hover{background:rgb(194 24 91 / .1)}
.mclose:focus-visible{outline:2px solid #C2185B;outline-offset:-2px}
.mlist{position:absolute;left:22px;right:14px;top:88px;bottom:16px;display:grid;align-content:start;gap:1px;overflow-y:auto;padding-right:4px}
.mrow{display:flex;align-items:center;gap:9px;height:27px;flex:none;border-bottom:1px solid rgb(122 101 83 / .18);font:400 20px/1 'Caveat',cursive;white-space:nowrap;overflow:hidden}
.mrow span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mtag{flex:none;margin-left:auto;padding:2px 7px 3px;border-radius:9px;font:700 15px/1 'Caveat',cursive;font-style:normal}
.mtag-d{background:#C2185B;color:#FFF6E4}
.mtag-s{border:1.5px solid #8A6A50;color:#5A4636}
.kic{flex:none}`

  const meta = months12.map(g => ({ m: g.m, i: g.i, x: g.x, y: g.y, wrap: wraps[g.i][0], rib: wraps[g.i][1] }))
  const kraftWrap = kraft
  return { page4, page5, page6, css, meta, kraft: kraftWrap }
}
