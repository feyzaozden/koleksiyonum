// Sayfa 13: yılın sticker'ı (Kış serisi). Eklenen içerik sayısına göre: 0–10 İlk kar, 11–50 Kardan adam ustası, 51+ Kar küresi koleksiyoncusu.
// Kazanılan sticker kâğıttan soyulup sayfaya yapıştırılır; geçilenler küçük ve renkli, sıradakiler gri silüet. Sayfaya kar yağar, altta kar birikir.
// Sayfa 14: paylaşılabilir özet (sıradaki iş, şimdilik boş)
const ST = require('./stickers.cjs')
module.exports = ({ hand, count }) => {
  const f = v => (+v).toFixed(1)
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 9; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  // Çizimler panodakiyle aynı; kimlikler ana dosyadakilerle çakışmasın diye ön ekli
  const pre = s => s.replace(/id="([a-zA-Z]+)"/g, 'id="s13$1"').replace(/url\(#([a-zA-Z]+)\)/g, 'url(#s13$1)')
  const tiers = [
    { art: ST.snowflake, range: '0–10', name: 'İlk kar', quote: 'Her koleksiyon tek bir kar tanesiyle başlar.' },
    { art: ST.snowman, range: '11–50', name: 'Kardan adam ustası', quote: 'Biriktire biriktire kocaman bir şey yaptın.' },
    { art: ST.globe, range: '51 ve üstü', name: 'Kar küresi koleksiyoncusu', quote: 'Bütün yılını bir küreye sığdırdın.' }
  ]
  const e = count > 50 ? 2 : count > 10 ? 1 : 0
  const won = tiers[e]
  const art = (t, size, extra = '') => pre(`<svg width="${size}" height="${size}" viewBox="0 0 120 120" style="display: block; overflow: visible${extra}" aria-hidden="true"><g filter="url(#die)">${t.art()}</g></svg>`)

  // Yerleşim: yapıştırma yeri (130×130) ve kâğıttaki üç yuva
  const SP = { x: 105, y: 64, s: 130 }, cx = SP.x + SP.s / 2, cy = SP.y + SP.s / 2
  const slotX = [70, 170, 270], slotY = 324, slotS = 76
  const tf = {
    sheet: `translate(${slotX[e] - cx}px, ${slotY - cy}px) scale(${f(slotS / SP.s * 100) / 100})`,
    peel: `translate(${slotX[e] - cx - 6}px, ${slotY - cy - 22}px) scale(.68) rotate(-12deg)`,
    stuck: 'translate(0px, 0px) scale(1) rotate(-6deg)'
  }

  const lock = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`
  const check = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`
  const undo = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`

  // Yağan kar: farklı boy, hız ve salınım
  const flakes = Array.from({ length: 46 }, (_, i) => {
    const x = (i * 53 + 11) % 336, s = 2 + (i * 7) % 5, d = 7 + (i * 13) % 7, dl = (i * 1.37) % d, sw = i % 2 ? 14 : -12
    return `<span class="s13f" style="left: ${x}px; width: ${s}px; height: ${s}px; opacity: ${f(.55 + (i % 4) * .13)}; animation-duration: ${d}s; animation-delay: -${f(dl)}s; --sw: ${sw}px"></span>`
  }).join('')
  const bigFlake = (x, d, dl, r) => `<svg class="s13f big" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" style="left: ${x}px; animation-duration: ${d}s; animation-delay: -${dl}s; --sw: ${r}px" aria-hidden="true"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M12 2l-2.5 2.5M12 2l2.5 2.5M12 22l-2.5-2.5M12 22l2.5-2.5"/></svg>`
  const bigFlakes = [[40, 11, 2, 16], [210, 13, 7,
-14], [300, 12, 4, 12], [130, 14, 10, -10]].map(a => bigFlake(...a)).join('')

  // Biriken kar: arkada açık mavi tepeler ve karlı çamlar, önde beyaz yığın
  const pine = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -40 L13 -14 L7 -14 L17 4 L-17 4 L-7 -14 L-13 -14 Z" fill="#3E6B8C"/><path d="M0 -40 L7 -26 Q0 -22 -7 -26 Z M-8 -14 Q0 -10 8 -14 L11 -9 Q0 -4 -11 -9 Z M-15 2 Q0 7 15 2 L17 4 L-17 4 Z" fill="#fff"/><rect x="-2.5" y="4" width="5" height="6" fill="#5A4636"/></g>`
  const drifts = `<svg width="340" height="104" viewBox="0 0 340 104" style="position: absolute; left: 0; bottom: 0; z-index: 7; pointer-events: none" aria-hidden="true">
<defs><linearGradient id="s13dr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCEAF6"/></linearGradient></defs>
<path d="M0 44 Q40 26 86 38 T176 34 T262 30 T340 38 V104 H0 Z" fill="#CFE2F3"/>
${pine(14, 44, .8)}${pine(330, 42, .7)}
<path d="M0 30 Q18 14 40 22 Q60 30 76 44 Q110 54 140 44 Q172 34 204 46 Q238 56 262 44 Q284 26 306 18 Q326 14 340 24 V104 H0 Z" fill="url(#s13dr)"/>
<path d="M0 30 Q18 14 40 22 Q60 30 76 44 Q110 54 140 44 Q172 34 204 46 Q238 56 262 44 Q284 26 306 18 Q326 14 340 24" fill="none" stroke="#fff" stroke-width="3"/>
<path d="M10 40 Q30 30 52 38 M286 34 Q306 26 326 32" stroke="#C8DDF0" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M20 76 Q60 68 96 76 M150 72 Q190 64 230 74 M256 80 Q290 72 326 78" stroke="#B9D3EA" stroke-width="2" fill="none" stroke-linecap="round"/>
${[[40, 86], [118, 92], [176, 84], [244, 94], [308, 88], [80, 98]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.3" fill="#9FC0E0"/>`).join('')}
</svg>`

  // Kâğıt: üç yuva; kazanılanın yerinde soyulunca açık gri kesik iz kalır
  const slotTag = i => i < e ? `<span class="s13tag ok">${check}${tiers[i].range}</span>`
    : i === e ? `<span class="s13tag me">${tiers[i].range}</span>`
      : `<span class="s13tag lock">${lock}${tiers[i].range}</span>`
  const slots = tiers.map((t, i) => `<div class="s13slot" style="left: ${slotX[i] - 22 - 40}px">
<div style="position: relative; width: ${slotS}px; height: ${slotS}px; margin: 0 auto">${i < e ? art(t, slotS) : i === e ? art(t, slotS, '; filter: brightness(0) invert(.9)') : art(t, slotS, '; filter: grayscale(1) brightness(1.2) contrast(.5); opacity: .5')}</div>${slotTag(i)}</div>`).join('')
  const sheet = `<div class="s13sheet">
<span class="s13set">koleksiyonum · 2026 sticker seti</span>
${slots}
<svg width="304" height="22" viewBox="0 0 304 22" style="position: absolute; left: -4px; top: -11px; overflow: visible" aria-hidden="true"><path d="M0 16 Q2 4 14 6 Q22 0 34 5 Q46 2 54 9 Q62 12 66 15 Q40 17 0 18 Z" fill="#fff"/><path d="M8 15 Q22 12 40 14" stroke="#DCEAF6" stroke-width="1.6" fill="none" stroke-linecap="round"/><path d="M236 15 Q242 7 254 8 Q262 2 274 6 Q288 3 296 9 Q304 11 304 16 Q270 18 236 17 Z" fill="#fff"/><path d="M252 14 Q270 11 290 13" stroke="#DCEAF6" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>
</div>`

  const burst = Array.from({ length: 10 }, (_, i) => {
    const a = i / 10 * Math.PI * 2 + .3, r = 78 + (i % 3) * 10, s = 7 + (i % 3) * 3
    return `<svg class="s13b" width="${s * 2}" height="${s * 2}" viewBox="-10 -10 20 20" style="left: ${f(cx + Math.cos(a) * r - s)}px; top: ${f(cy + Math.sin(a) * r - s)}px; animation-delay: ${f((i % 4) * .06)}s" aria-hidden="true">${ST.star4(0, 0, 9, ['#FFFFFF', '#FFE27A', '#BFE6FF'][i % 3])}</svg>`
  }).join('')

  const page13 = `<div class="paper left" style="color: #fff; background: radial-gradient(70% 40% at 50% 30%, rgb(255 255 255 / .22), transparent 70%), linear-gradient(180deg, #3F6FB5 0%, #6E9BD6 52%, #B9D5EF 84%)">
${pre(ST.defs)}
<div style="position: absolute; left: 54px; top: 12px; z-index: 5; ${hand}; font-size: 36px; font-weight: 700; line-height: 1; color: #fff; text-shadow: 0 2px 0 rgb(30 60 110 / .35)">yılın sticker'ı</div>
<div style="position: absolute; left: 56px; top: 50px; z-index: 5; font-size: 12.5px; font-weight: 600; color: #fff">bu yıl <b style="font-size: 14px">{{y.added}}</b> içerik ekledin</div>

<sc-if value="{{spotOn}}" hint-placeholder-val="{{ true }}"><div class="s13spot" style="left: ${SP.x}px; top: ${SP.y}px; width: ${SP.s}px; height: ${SP.s}px"><span>buraya<br>yapıştır</span></div>
<div style="position: absolute; left: 0; right: 0; top: ${SP.y + SP.s + 14}px; z-index: 5; text-align: center; ${hand}; font-size: 21px; font-weight: 700; color: #fff; text-shadow: 0 1px 0 rgb(30 60 110 / .4)">sticker'ını soymak için üstüne dokun</div></sc-if>

<sc-if value="{{stkDone}}" hint-placeholder-val="{{ false }}"><div class="s13name" style="top: ${SP.y + SP.s + 6}px">${won.name}</div>
<div class="s13quote" style="top: ${SP.y + SP.s + 36}px"><span>${won.quote}</span><button onClick="{{unstick}}" aria-label="Sticker'ı kâğıda geri koy" title="Kâğıda geri koy">${undo}</button></div></sc-if>

${sheet}

<button onClick="{{peelStk}}" aria-label="${won.name} sticker'ını soy ve sayfaya yapıştır" class="s13hit" style="left: ${slotX[e] - 44}px; top: ${slotY - 44}px; display: {{stkBtnD}}"></button>
<div style="position: absolute; left: ${SP.x}px; top: ${SP.y}px; width: ${SP.s}px; height: ${SP.s}px; z-index: 6; pointer-events: none; transform: {{stkT}}; transition: transform {{stkTr}}, filter {{stkTr}}; filter: {{stkSh}}">${art(won, SP.s)}</div>
<sc-if value="{{burstOn}}" hint-placeholder-val="{{ false }}">${burst}</sc-if>

${flakes}${bigFlakes}
${drifts}
${pnum(13, '#4C78AE')}
</div>`

  const page14 = `<div class="paper right"><div style="position: absolute; left: 0; right: 0; top: 200px; text-align: center; ${hand}; font-size: 22px; color: #A8957E">14. sayfa: paylaşılabilir özet<br>sıradaki iş</div>${pnum(14, '#7A6553')}</div>`

  const css = `.s13f{position:absolute;top:-14px;z-index:8;border-radius:50%;background:#fff;box-shadow:0 0 3px rgb(255 255 255 / .8);pointer-events:none;animation:s13f linear infinite}
.s13f.big{border-radius:0;background:none;box-shadow:none;filter:drop-shadow(0 0 2px rgb(255 255 255 / .7))}
@keyframes s13f{0%{transform:translate(0,0) rotate(0)}50%{transform:translate(var(--sw),240px) rotate(180deg)}100%{transform:translate(0,490px) rotate(360deg)}}
.s13spot{position:absolute;z-index:4;box-sizing:border-box;border:2.5px dashed rgb(255 255 255 / .85);border-radius:50%;display:grid;place-items:center;background:rgb(255 255 255 / .1)}
.s13spot span{${hand};font-size:22px;font-weight:700;line-height:1;text-align:center;color:#fff}
.s13name{position:absolute;left:10px;right:10px;z-index:5;text-align:center;${hand};font-size:27px;font-weight:700;line-height:1;color:#fff;text-shadow:0 2px 0 rgb(30 60 110 / .4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s13quote{position:absolute;left:0;right:0;z-index:5;display:flex;justify-content:center;align-items:center;gap:6px}
.s13quote span{padding:4px 11px;border-radius:999px;background:#fff;color:#1F3F6E;font-size:11.5px;font-weight:600;white-space:nowrap}
.s13quote button{width:28px;height:28px;border-radius:50%;border:0;padding:0;background:rgb(255 255 255 / .25);color:#fff;display:grid;place-items:center;cursor:pointer}
.s13quote button:hover{background:rgb(255 255 255 / .4)}
.s13quote button:focus-visible,.s13hit:focus-visible{outline:2.5px solid #fff;outline-offset:3px}
.s13sheet{position:absolute;left:22px;top:262px;width:296px;height:132px;z-index:3;border-radius:12px;background:#F7FAFD;background-image:radial-gradient(circle,rgb(63 111 181 / .12) 1px,transparent 1.4px);background-size:12px 12px;box-shadow:0 6px 14px rgb(20 50 100 / .28)}
.s13set{position:absolute;left:0;right:0;top:7px;text-align:center;font-size:8.5px;font-weight:700;letter-spacing:.04em;color:#7F98B8}
.s13slot{position:absolute;top:24px;width:80px;display:flex;flex-direction:column;align-items:center;gap:5px}
.s13tag{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 7px;border-radius:999px;font-size:9.5px;font-weight:700;white-space:nowrap}
.s13tag.ok{border:1.5px solid #2F6B4A;color:#2F6B4A;background:#fff}
.s13tag.me{background:#2B5C9E;color:#fff}
.s13tag.lock{border:1.5px solid #8A97A8;color:#5F6E82;background:#fff}
.s13cap{position:absolute;height:12px;border-radius:12px 12px 4px 4px;background:#fff;box-shadow:inset 0 -2px 0 #DCEAF6}
.s13hit{position:absolute;z-index:7;width:88px;height:88px;border:0;border-radius:50%;background:transparent;cursor:grab;padding:0}
.s13hit:hover+div{filter:drop-shadow(0 6px 6px rgb(20 40 80 / .35)) !important}
.s13b{position:absolute;z-index:7;pointer-events:none;transform:scale(0);animation:s13b 1s ease-out forwards}
@keyframes s13b{40%{transform:scale(1.15) rotate(20deg);opacity:1}100%{transform:scale(0) rotate(60deg);opacity:0}}
@media (prefers-reduced-motion: reduce){.s13f{animation-play-state:paused}.s13b{animation:none;display:none}}`

  return { page13, page14, css, tf, wonName: won.name, wonArt: won.art }
}
