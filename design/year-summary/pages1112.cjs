// Sayfa 11: dilek feneri (dilek seç ya da yaz, feneri 2027'ye uçur) + 2027'ye devredenler (yarım kalanlar, bavul ve etiket)
// Sayfa 12: yılbaşı kartı (sıradaki iş, şimdilik boş sayfa)
module.exports = ({ hand, W, H }) => {
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 6; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const wishes = ['daha çok kitap okumak', 'yarım kalanları bitirmek', 'yeni türler keşfetmek', 'arkadaşlarla daha çok izlemek']

  const stars = Array.from({ length: 46 }, (_, i) => { const x = (i * 67) % 336 + 2, y = (i * 41) % 270 + 2, r = .6 + (i % 3) * .5; return `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFF6DC" fill-opacity="${.45 + (i % 3) * .2}"${i % 4 === 0 ? ` class="twk" style="animation-delay: -${(i % 7) * .4}s"` : ''}/>` }).join('')
  const farLantern = (x, y, s, d) => `<span class="flt" style="left: ${x}px; top: ${y}px; width: ${14 * s}px; height: ${18 * s}px; animation-delay: -${d}s"><span style="position: absolute; inset: -${8 * s}px; border-radius: 50%; background: radial-gradient(circle, rgb(255 190 90 / .45), transparent 65%)"></span><span style="position: absolute; inset: 0; border-radius: 40% 40% 30% 30% / 30% 30% 20% 20%; background: radial-gradient(circle at 50% 70%, #FFF3C4, #FFB24A 55%, #E0662A)"></span></span>`
  const farLanterns = [[24, 70, 1, 0], [232, 74, .7, 1.2], [300, 44, .9, 2.1], [262, 250, .7, .6], [16, 214, .75, 1.7], [120, 250, .6, 2.6], [176, 92, .55, 3.1]].map(a => farLantern(...a)).join('')

  const lanternSvg = `<svg width="96" height="128" viewBox="0 0 96 128" aria-hidden="true" style="position: absolute; inset: 0; overflow: visible">
<defs><radialGradient id="lanG" cx=".5" cy=".62" r=".7"><stop offset="0" stop-color="#FFF6D6"/><stop offset=".45" stop-color="#FFC25A"/><stop offset="1" stop-color="#E0622A"/></radialGradient>
<linearGradient id="lanEdge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8A2A10" stop-opacity=".35"/><stop offset=".2" stop-color="#8A2A10" stop-opacity="0"/><stop offset=".8" stop-color="#8A2A10" stop-opacity="0"/><stop offset="1" stop-color="#8A2A10" stop-opacity=".4"/></linearGradient>
<radialGradient id="lanFl"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#FFE08A"/><stop offset="1" stop-color="#FF8A1F" stop-opacity="0"/></radialGradient></defs>
<circle cx="48" cy="60" r="78" fill="url(#lanFl)" opacity=".28"/>
<path d="M12 10 Q48 -2 84 10 L76 104 Q48 112 20 104 Z" fill="url(#lanG)"/>
<path d="M12 10 Q48 -2 84 10 L76 104 Q48 112 20 104 Z" fill="url(#lanEdge)"/>
${[24, 36, 48, 60, 72].map(x => `<path d="M${x} ${x === 48 ? 3 : 5} Q${48 + (x - 48) * .9} 56 ${48 + (x - 48) * .78} ${x === 48 ? 108 : 106}" fill="none" stroke="#C9561E" stroke-opacity=".35" stroke-width="1.1"/>`).join('')}
<path d="M14 30 Q48 22 82 30 M17 64 Q48 58 79 64" fill="none" stroke="#C9561E" stroke-opacity=".25" stroke-width="1"/>
<ellipse cx="48" cy="7" rx="36" ry="5" fill="#FFE7A8" fill-opacity=".8"/>
<ellipse cx="48" cy="104" rx="28" ry="5.5" fill="#7A2E10"/><path d="M22 104 L74 104 M48 99 L48 110" stroke="#3A1A08" stroke-width="1.2"/>
<ellipse cx="48" cy="104" rx="6" ry="4" fill="#FFF6D0"/><circle cx="48" cy="104" r="12" fill="url(#lanFl)" opacity=".8"/>
</svg>`

  const chips = wishes.map((w, i) => `<button onClick="{{wish${i}}}" aria-pressed="{{wish${i}P}}" class="wchip" style="top: ${70 + i * 37}px">${w}</button>`).join('')

  const suitcase = `<svg width="132" height="104" viewBox="0 0 132 104" aria-hidden="true" style="position: absolute; left: 12px; top: 352px; z-index: 4; overflow: visible; filter: drop-shadow(0 6px 5px rgb(0 0 0 / .45))">
<defs><linearGradient id="svG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C47A3E"/><stop offset="1" stop-color="#7E4320"/></linearGradient><linearGradient id="svB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".5" stop-color="#D9A846"/><stop offset="1" stop-color="#8A6424"/></linearGradient></defs>
<path d="M48 22 V10 Q48 4 54 4 H78 Q84 4 84 10 V22" fill="none" stroke="#4A2410" stroke-width="6" stroke-linecap="round"/>
<rect x="4" y="20" width="124" height="80" rx="10" fill="url(#svG)"/>
<rect x="4" y="20" width="124" height="80" rx="10" fill="none" stroke="#5A2E12" stroke-width="2"/>
<path d="M4 46 H128" stroke="#5A2E12" stroke-opacity=".5" stroke-width="1.6"/>
<rect x="28" y="20" width="10" height="80" fill="#6E3A18"/><rect x="94" y="20" width="10" height="80" fill="#6E3A18"/>
<rect x="27" y="40" width="12" height="9" rx="2" fill="url(#svB)"/><rect x="93" y="40" width="12" height="9" rx="2" fill="url(#svB)"/>
${[[4, 20, 0], [128, 20, 90], [128, 100, 180], [4, 100, 270]].map(([x, y, r]) => `<path d="M0 0 H12 Q0 0 0 12 Z" fill="url(#svB)" transform="translate(${x} ${y}) rotate(${r})"/>`).join('')}
<g transform="translate(54 60) rotate(-12)"><circle r="17" fill="#E8476A"/><circle r="14" fill="none" stroke="#fff" stroke-width="1.2" stroke-dasharray="2 2"/><text y="4.5" text-anchor="middle" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="11" fill="#fff">2027</text></g>
<g transform="translate(80 76) rotate(8)"><rect x="-14" y="-8" width="28" height="16" rx="2" fill="#2E9FD8"/><text y="3.5" text-anchor="middle" font-family="Onest, sans-serif" font-weight="700" font-size="7" fill="#fff">yeni yıl</text></g>
<path d="M114 66 l2.4 5 5.4.6 -4 3.7 1.1 5.3 -4.9 -2.7 -4.9 2.7 1.1 -5.3 -4 -3.7 5.4 -.6 Z" fill="#FFE45C" stroke="#B8862E" stroke-width=".8"/>
</svg>
<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true" style="position: absolute; left: 92px; top: 338px; z-index: 5; overflow: visible"><path d="M2 20 C14 10 30 2 62 4" fill="none" stroke="#E8D3A8" stroke-width="1.6"/></svg>`

  const tag = `<div style="position: absolute; left: 146px; top: 322px; width: 184px; height: 116px; z-index: 4; transform: rotate(2.5deg); background: #D9B27A; clip-path: polygon(14px 0, 100% 0, 100% 100%, 14px 100%, 0 calc(100% - 14px), 0 14px); box-shadow: 0 6px 8px rgb(0 0 0 / .35); filter: drop-shadow(0 4px 4px rgb(0 0 0 / .35))">
<span style="position: absolute; inset: 0; background-image: radial-gradient(circle, rgb(120 80 30 / .18) 1px, transparent 1.4px); background-size: 6px 6px"></span>
<span style="position: absolute; left: 7px; top: 55px; width: 10px; height: 10px; border-radius: 50%; background: #1B1440; box-shadow: 0 0 0 3px #F2E2C0"></span>
<div style="position: absolute; left: 24px; top: 8px; font: 700 8px/1 Onest, sans-serif; letter-spacing: .14em; color: #6E4A1E">2026 → 2027</div>
<sc-for list="{{y.carry}}" as="c"><div style="position: absolute; left: 24px; right: 8px; top: {{c.top}}px; display: flex; align-items: center; gap: 5px">
<span style="flex: none; display: inline-flex; align-items: center; gap: 3px; height: 17px; padding: 0 6px; border-radius: 999px; background: #FFF4E0; font: 600 8.5px/1 Onest, sans-serif; color: #5A3410"><span style="width: 5px; height: 5px; border-radius: 50%; background: #5A3410"></span>{{c.label}}</span>
<span style="min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; ${hand}; font-size: 15.5px; font-weight: 700; line-height: 1; color: #2E1A08">{{c.title}}</span></div></sc-for>
<sc-if value="{{y.carryNone}}" hint-placeholder-val="{{ false }}"><div style="position: absolute; left: 24px; right: 10px; top: 30px; ${hand}; font-size: 19px; font-weight: 700; line-height: 1.05; color: #2E1A08">yarım kalan yok,<br>bavul hafif!</div></sc-if>
<sc-if value="{{y.carryMore}}" hint-placeholder-val="{{ true }}"><div style="position: absolute; left: 24px; bottom: 7px; font: 600 9.5px/1 Onest, sans-serif; color: #6E4A1E">{{y.carryMoreText}}</div></sc-if>
</div>`

  const page11 = `<div class="paper left" style="color: #FFF6DC; background: linear-gradient(180deg, #0E0B2E 0%, #2A1B5E 42%, #6A2E6E 62%, #1B1440 63%, #120E30 100%)">
<span style="position: absolute; left: 0; right: 0; top: 150px; height: 140px; background: radial-gradient(70% 60% at 50% 100%, rgb(255 150 90 / .35), transparent 70%); pointer-events: none"></span>
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none">${stars}
<path d="M0 300 Q50 276 96 288 Q150 266 206 284 Q262 270 340 286 V${H} H0 Z" fill="#1B1440"/>
<path d="M0 300 Q50 276 96 288 Q150 266 206 284 Q262 270 340 286" fill="none" stroke="#FFB45C" stroke-opacity=".35" stroke-width="1.4"/>
${[[40, 292], [64, 288], [118, 284], [186, 286], [228, 282], [290, 288], [312, 290]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3" height="3" fill="#FFD98A" fill-opacity=".8"/>`).join('')}</svg>
${farLanterns}
<div style="position: absolute; left: 54px; top: 10px; z-index: 5; ${hand}; font-size: 38px; font-weight: 700; line-height: 1; color: #FFD27A; text-shadow: 0 0 12px rgb(255 190 90 / .5)">dilek feneri</div>
<div style="position: absolute; left: 56px; top: 48px; z-index: 5; font: 500 11px/1.3 Onest, sans-serif; color: #E8DCF6">{{wishSub}}</div>
<div class="lantern" style="transform: {{lanT}}; transition: {{lanTr}}"><div class="{{lanSway}}" style="position: absolute; inset: 0">${lanternSvg}
<div style="position: absolute; left: 20px; right: 20px; top: 34px; height: 52px; display: grid; place-items: center; text-align: center; ${hand}; font-size: 15px; font-weight: 700; line-height: 1; color: #8A2E10; overflow: hidden">{{lanText}}</div></div></div>
<div style="display: {{wishUiD}}">
${chips}
<input id="yoWish" class="winput" maxlength="34" placeholder="ya da kendin yaz" aria-label="Kendi dileğini yaz" style="top: 218px">
<button onClick="{{flyLantern}}" class="flybtn">Feneri uçur</button>
<div style="position: absolute; left: 20px; top: 266px; width: 160px; text-align: center; z-index: 5; font: 500 10px/1.2 Onest, sans-serif; color: #FFD9C8; display: {{wishErrD}}">önce bir dilek seç ya da yaz</div>
</div>
<div style="display: {{wishDoneD}}">
<div style="position: absolute; left: 0; right: 0; top: 150px; z-index: 5; text-align: center; ${hand}; font-size: 30px; font-weight: 700; line-height: 1.05; color: #FFE7A8; text-shadow: 0 0 10px rgb(255 190 90 / .45)">dileğin 2027'ye uçtu</div>
<div style="position: absolute; left: 30px; right: 30px; top: 190px; z-index: 5; text-align: center; font: 500 12px/1.35 Onest, sans-serif; color: #E8DCF6">"{{wishText}}"</div>
<div style="position: absolute; left: 0; right: 0; top: 232px; z-index: 5; display: flex; justify-content: center"><button onClick="{{newWish}}" class="wlink">Yeni bir dilek</button></div>
</div>
<div style="position: absolute; left: 18px; top: 300px; z-index: 5; ${hand}; font-size: 25px; font-weight: 700; line-height: 1; color: #FFD27A">2027'ye devredenler</div>
<div style="position: absolute; left: 20px; top: 326px; width: 124px; z-index: 5; font: 500 10.5px/1.3 Onest, sans-serif; color: #E8DCF6">{{y.carrySub}}</div>
${suitcase}${tag}
${pnum(11, '#FFD27A')}
</div>`

  const page12 = `<div class="paper right"><div style="position: absolute; left: 0; right: 0; top: 200px; text-align: center; ${hand}; font-size: 22px; color: #A8957E">12. sayfa: yılbaşı kartı<br>sıradaki iş</div>${pnum(12, '#7A6553')}</div>`

  const css = `.flt{position:absolute;z-index:2;animation:flt 6s ease-in-out infinite;pointer-events:none}
@keyframes flt{50%{transform:translate(3px,-7px)}}
.lantern{position:absolute;left:52px;top:92px;width:96px;height:128px;z-index:4;pointer-events:none}
.sway{animation:sway 1.6s ease-in-out infinite}
@keyframes sway{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}}
.wchip{position:absolute;left:180px;width:146px;height:31px;padding:0 10px;border-radius:999px;border:1.5px solid rgb(255 210 122 / .7);background:rgb(255 255 255 / .1);color:#FFF6DC;font:600 11px/1.15 Onest,sans-serif;text-align:left;cursor:pointer;z-index:5;transition:background .2s ease,transform .2s ease}
.wchip:hover{background:rgb(255 255 255 / .2)}
.wchip[aria-pressed=true]{background:#FFD27A;color:#2A1B10;border-color:#FFD27A}
.winput{position:absolute;left:180px;width:146px;height:31px;box-sizing:border-box;padding:0 12px;border-radius:999px;border:1.5px dashed rgb(255 210 122 / .7);background:rgb(14 11 46 / .5);color:#FFF6DC;font:500 11px/1 Onest,sans-serif;z-index:5}
.winput::placeholder{color:#C9BCE0}
.flybtn{position:absolute;left:38px;top:230px;width:124px;height:34px;border:0;border-radius:999px;background:linear-gradient(180deg,#FFE08A,#F2A93B);color:#2A1B10;font:700 13px/1 Onest,sans-serif;cursor:pointer;z-index:5;box-shadow:0 0 16px rgb(255 190 90 / .5),0 3px 0 #B8762E}
.flybtn:active{transform:translateY(2px);box-shadow:0 0 12px rgb(255 190 90 / .4),0 1px 0 #B8762E}
.wlink{height:30px;padding:0 14px;border-radius:999px;border:1.5px solid rgb(255 210 122 / .8);background:transparent;color:#FFE7A8;font:600 12px/1 Onest,sans-serif;cursor:pointer}
.wchip:focus-visible,.winput:focus-visible,.flybtn:focus-visible,.wlink:focus-visible{outline:2px solid #FFE45C;outline-offset:2px}`

  return { page11, page12, css, wishes }
}
