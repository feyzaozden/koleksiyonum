// Sayfa 13 için üç sticker serisi: her seriden 3 sticker + sayfada nasıl görüneceği (kazanılan büyük, alttaki "geçtin", üstteki gri silüet)
const fs = require('fs'), path = require('path')
const f = v => (+v).toFixed(1)
const hand = "font-family: 'Caveat', cursive"
const ink = '#2E2520'
const star4 = (x, y, s, c = '#fff') => `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z" fill="${c}"/>`

// ---------- A · Kış ----------
const snowflake = () => {
  let arms = ''
  for (let i = 0; i < 6; i++) arms += `<g transform="rotate(${i * 60} 60 60)"><rect x="56.5" y="14" width="7" height="46" rx="3.5" fill="url(#ice)" stroke="#2E6FB8" stroke-width="1.2"/>
<path d="M60 34 l-12 -12 M60 34 l12 -12 M60 24 l-8 -8 M60 24 l8 -8" stroke="#2E6FB8" stroke-width="6.4" stroke-linecap="round"/><path d="M60 34 l-12 -12 M60 34 l12 -12 M60 24 l-8 -8 M60 24 l8 -8" stroke="#BFE6FF" stroke-width="3.6" stroke-linecap="round"/>
<path d="M60 8 l5 7 l-5 7 l-5 -7 Z" fill="#E6F6FF" stroke="#2E6FB8" stroke-width="1.2"/></g>`
  return `${arms}<path d="M60 47 l11 6.5 v13 l-11 6.5 l-11 -6.5 v-13 Z" fill="url(#ice)" stroke="#2E6FB8" stroke-width="1.4"/><path d="M60 50 l7 4 l-7 4 l-7 -4 Z" fill="#fff" fill-opacity=".8"/>${star4(98, 22, 6)}${star4(20, 96, 5)}${star4(100, 92, 4, '#BFE6FF')}`
}
const snowman = () => `<path d="M30 70 L10 58 M14 61 l-4 -8 M90 70 L106 60" stroke="#6E4528" stroke-width="3.4" stroke-linecap="round"/>
<circle cx="60" cy="86" r="28" fill="url(#snow)" stroke="#9DB8D6" stroke-width="1.4"/><circle cx="60" cy="48" r="20" fill="url(#snow)" stroke="#9DB8D6" stroke-width="1.4"/>
<path d="M40 44 C40 22 80 22 80 44 Z" fill="#D9364A"/><rect x="38" y="40" width="44" height="8" rx="4" fill="#F4E6E8"/><circle cx="60" cy="22" r="6" fill="#F4E6E8"/>
${[44, 52, 60, 68, 76].map(x => `<path d="M${x} 41 v6" stroke="#E8B8C0" stroke-width="1.4"/>`).join('')}
<circle cx="53" cy="53" r="2.2" fill="#1C1A1A"/><circle cx="67" cy="53" r="2.2" fill="#1C1A1A"/><path d="M60 57 l13 3 l-13 2 Z" fill="#F08A2A"/>
${[[52, 63], [56, 65], [60, 65.6], [64, 65], [68, 63]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1" fill="#1C1A1A"/>`).join('')}
<path d="M40 68 Q60 76 80 68 L80 75 Q60 83 40 75 Z" fill="#2E9FD8"/><path d="M70 74 L74 98 L84 96 L78 72 Z" fill="#2E9FD8"/>${[78, 85, 92].map(y => `<path d="M${71 + (y - 74) * .2} ${y} L${81 + (y - 74) * .2} ${y - 1.4}" stroke="#fff" stroke-width="2"/>`).join('')}
<circle cx="60" cy="86" r="2.4" fill="#1C1A1A"/><circle cx="60" cy="97" r="2.4" fill="#1C1A1A"/>
<g transform="translate(96 54) rotate(14)"><rect x="-10" y="-13" width="20" height="26" rx="2" fill="#B42A35"/><rect x="-8" y="-11" width="16" height="22" fill="none" stroke="#F2D08A" stroke-width="1"/><rect x="8" y="-12" width="3" height="24" fill="#F4ECDC"/></g>`
const globe = () => `<path d="M30 86 H90 L96 106 H24 Z" fill="url(#wood)"/><rect x="40" y="92" width="40" height="9" rx="2" fill="#E8C877"/><text x="60" y="99.2" text-anchor="middle" font-family="Onest, sans-serif" font-weight="700" font-size="7" fill="#5A3410">2026</text>
<circle cx="60" cy="50" r="40" fill="url(#glass)" stroke="#9DC4EA" stroke-width="1.6"/>
<rect x="34" y="64" width="52" height="4" rx="1" fill="#8A5428"/>
<rect x="38" y="46" width="7" height="18" fill="#E8476A"/><rect x="46" y="49" width="6" height="15" fill="#2E9FD8"/><rect x="53" y="44" width="7" height="20" fill="#F2C14E"/><rect x="38" y="50" width="7" height="2" fill="#fff" fill-opacity=".7"/>
<circle cx="72" cy="55" r="9" fill="#1C1A1A"/><circle cx="72" cy="55" r="3" fill="#E8476A"/><circle cx="72" cy="55" r="6" fill="none" stroke="#555" stroke-width=".6"/>
<path d="M48 80 Q60 74 72 80 Q60 84 48 80 Z" fill="#fff"/><path d="M26 74 Q60 92 94 74 Q60 86 26 74 Z" fill="#fff" fill-opacity=".9"/>
${[[40, 30], [52, 22], [70, 28], [80, 40], [44, 40], [64, 36], [30, 54], [88, 58], [58, 30]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('')}
<path d="M34 34 A30 30 0 0 1 54 16" stroke="#fff" stroke-opacity=".85" stroke-width="4" fill="none" stroke-linecap="round"/>`

// ---------- B · Gökyüzü ----------
const spark = () => `${star4(60, 60, 40, 'url(#goldS)')}<path d="M60 26 Q61 56 92 60" stroke="#FFF8D6" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-opacity=".8"/>${star4(94, 24, 9, '#FFE27A')}${star4(24, 92, 7, '#FFE27A')}${star4(96, 94, 5, '#fff')}<circle cx="26" cy="30" r="3" fill="#FFE27A"/>`
const bigStar = () => {
  let d = ''
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 21 : 48; d += (i ? 'L' : 'M') + f(60 + Math.cos(a) * r) + ' ' + f(62 + Math.sin(a) * r) + ' ' }
  return `<path d="${d}Z" fill="url(#starY)" stroke="#C9761E" stroke-width="2" stroke-linejoin="round"/><path d="M60 24 L66 46 L46 48 Z" fill="#fff" fill-opacity=".45"/>${star4(98, 22, 7)}${star4(18, 30, 5, '#FFE27A')}${star4(100, 100, 5, '#FFE27A')}`
}
const comet = () => `<circle cx="60" cy="60" r="48" fill="url(#night)"/>
${[[30, 40], [44, 30], [40, 52], [56, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#fff"/>`).join('')}<path d="M30 40 L44 30 L56 46 L40 52 Z" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1" stroke-dasharray="2 2"/>
<path d="M82 38 C64 52 44 74 22 96 C40 84 62 70 88 48 Z" fill="url(#tail)"/>${star4(84, 42, 14, '#FFF6D6')}<circle cx="84" cy="42" r="5" fill="#fff"/>
${[[70, 86], [92, 76], [26, 74], [60, 20], [96, 60]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1 + i % 2}" fill="#fff" fill-opacity=".8"/>`).join('')}`

// ---------- C · Holografik Y2K ----------
const floppy = () => `<path d="M18 16 H92 L104 28 V102 Q104 106 100 106 H22 Q18 106 18 102 Z" fill="#F7A8C8" stroke="#C2185B" stroke-width="1.6"/>
<rect x="40" y="16" width="44" height="28" rx="2" fill="url(#silver)" stroke="#8A919C" stroke-width="1"/><rect x="68" y="21" width="9" height="18" rx="1" fill="#6E7682"/>
<rect x="28" y="56" width="66" height="44" rx="3" fill="#fff"/>${[70, 80, 90].map(y => `<path d="M34 ${y} H88" stroke="#F2B8D2" stroke-width="1"/>`).join('')}
<text x="61" y="72" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="17" fill="#C2185B">2026</text>
<rect x="22" y="94" width="5" height="6" fill="#1C1A1A" fill-opacity=".6"/>${star4(102, 12, 7, '#FFE27A')}`
const cassette = () => `<rect x="8" y="26" width="104" height="70" rx="8" fill="url(#holo)" stroke="#8A5AD8" stroke-width="1.6"/>
<rect x="16" y="32" width="88" height="24" rx="3" fill="#fff"/><text x="60" y="48" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="15" fill="#8A2B5C">karışık · 2026</text>
<path d="M30 96 L36 80 H84 L90 96 Z" fill="#fff" fill-opacity=".45"/>
<rect x="30" y="60" width="60" height="18" rx="9" fill="#2A2630"/>
${[44, 76].map(x => `<circle cx="${x}" cy="69" r="7" fill="#fff"/><circle cx="${x}" cy="69" r="2.6" fill="#2A2630"/>${[0, 60, 120, 180, 240, 300].map(a => `<path d="M${x} 69 l${f(Math.cos(a * Math.PI / 180) * 5)} ${f(Math.sin(a * Math.PI / 180) * 5)}" stroke="#2A2630" stroke-width="1"/>`).join('')}`).join('')}
${[[14, 32], [106, 32], [14, 90], [106, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#fff" fill-opacity=".8"/>`).join('')}${star4(104, 16, 8, '#fff')}`
const cd = () => {
  let w = ''
  const cols = ['#FFB3D1', '#FFE58F', '#B8EBD8', '#A8D8FF', '#CDB4F6']
  for (let i = 0; i < 30; i++) { const a1 = i / 30 * Math.PI * 2, a2 = (i + 1) / 30 * Math.PI * 2; w += `<path d="M60 60 L${f(60 + Math.cos(a1) * 48)} ${f(60 + Math.sin(a1) * 48)} A48 48 0 0 1 ${f(60 + Math.cos(a2) * 48)} ${f(60 + Math.sin(a2) * 48)} Z" fill="${cols[i % 5]}" fill-opacity=".55"/>` }
  return `<circle cx="60" cy="60" r="48" fill="url(#silver)"/>${w}<circle cx="60" cy="60" r="48" fill="none" stroke="#9AA2B0" stroke-width="1.4"/>
<path d="M28 30 L60 60 L40 20 Z M92 92 L60 60 L82 100 Z" fill="#fff" fill-opacity=".55"/>
<circle cx="60" cy="60" r="16" fill="#F4F4F8" stroke="#B9BCC4"/><circle cx="60" cy="60" r="6" fill="#FAF7EE" stroke="#9AA2B0"/>${star4(100, 18, 9)}${star4(18, 100, 6, '#FFE27A')}`
}

const defs = `<svg width="0" height="0" style="position: absolute" aria-hidden="true"><defs>
<filter id="die" x="-25%" y="-25%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="6" result="d"/><feGaussianBlur in="d" stdDeviation="3" result="b"/><feOffset in="b" dy="4" result="o"/><feFlood flood-color="#3A2A1A" flood-opacity=".35"/><feComposite in2="o" operator="in" result="sh"/><feFlood flood-color="#FFFFFF"/><feComposite in2="d" operator="in" result="w"/><feMerge><feMergeNode in="sh"/><feMergeNode in="w"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E6F6FF"/><stop offset=".5" stop-color="#8CCBF5"/><stop offset="1" stop-color="#3F8FD8"/></linearGradient>
<radialGradient id="snow" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#EEF4FA"/><stop offset="1" stop-color="#C9DCEE"/></radialGradient>
<radialGradient id="glass" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#E6F4FF"/><stop offset=".7" stop-color="#A8D2F2"/><stop offset="1" stop-color="#6FA8DC"/></radialGradient>
<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C47A3E"/><stop offset="1" stop-color="#7E4320"/></linearGradient>
<radialGradient id="goldS" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#FFFBE0"/><stop offset=".5" stop-color="#FFD54A"/><stop offset="1" stop-color="#E0962A"/></radialGradient>
<linearGradient id="starY" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6B0"/><stop offset=".5" stop-color="#FFC93A"/><stop offset="1" stop-color="#F08A1E"/></linearGradient>
<radialGradient id="night" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="#4A3A9A"/><stop offset="1" stop-color="#160E3A"/></radialGradient>
<linearGradient id="tail" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB3D1"/><stop offset=".5" stop-color="#B57BE0" stop-opacity=".8"/><stop offset="1" stop-color="#5E8CE8" stop-opacity="0"/></linearGradient>
<linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#D6DAE2"/><stop offset="1" stop-color="#A9AFBA"/></linearGradient>
<linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFC8DD"/><stop offset=".35" stop-color="#CDB4F6"/><stop offset=".65" stop-color="#B8EBD8"/><stop offset="1" stop-color="#FFE58F"/></linearGradient>
</defs></svg>`

const stk = (art, size, cls = '') => `<svg class="stk ${cls}" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true"><g filter="url(#die)">${art()}</g></svg>`

const series = [
  { k: 'A', name: 'Kış serisi', mood: 'odadaki kış havasıyla aynı dünyadan', paper: '#EEF5FB', accent: '#2E6FB8',
    items: [[snowflake, '0–10', 'İlk kar', 'Her koleksiyon tek bir kar tanesiyle başlar.'], [snowman, '11–50', 'Kardan adam ustası', 'Biriktire biriktire kocaman bir şey yaptın.'], [globe, '51 ve üstü', 'Kar küresi koleksiyoncusu', 'Bütün yılını bir küreye sığdırdın.']] },
  { k: 'B', name: 'Gökyüzü serisi', mood: '11. sayfadaki gece gökyüzüyle bağ kurar', paper: '#F1EEFA', accent: '#5A3FB0',
    items: [[spark, '0–10', 'İlk kıvılcım', 'Küçük bir kıvılcım, koca bir yılın başlangıcı.'], [bigStar, '11–50', 'Yıldız toplayıcı', 'Her içerik gökyüzüne bir yıldız daha ekledi.'], [comet, '51 ve üstü', 'Takımyıldız', 'Yıldızların birleşip kendi şeklini çizdi.']] },
  { k: 'C', name: 'Holografik Y2K serisi', mood: '9–10. sayfadaki retro bilgisayarla devam eder', paper: '#FFF0F6', accent: '#C2185B',
    items: [[floppy, '0–10', 'Yeni dosya', 'Kaydedilmeye hazır, yepyeni bir dosya.'], [cassette, '11–50', 'Karışık kaset', 'Yılın en sevdiklerinden bir karışık kaset.'], [cd, '51 ve üstü', 'Platin koleksiyon', 'Bu yıl tam bir platin koleksiyon çıkardın.']] }
]

const lock = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`
const check = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`

const column = s => `<section class="col" style="background: ${s.paper}">
<div class="ch"><span class="letter" style="background: ${s.accent}">${s.k}</span><div><h2>${s.name}</h2><p>${s.mood}</p></div></div>
<div class="row3">${s.items.map(([art, range, name, quote]) => `<div class="cell">${stk(art, 104)}<span class="range" style="color: ${s.accent}; border-color: ${s.accent}">${range}</span><b>${name}</b><span class="q">${quote}</span></div>`).join('')}</div>
<div class="pv">
<div class="pvh">sayfada böyle görünür · örnek: yılda 34 içerik ekledin</div>
<div class="sheet">
<div class="side">${stk(s.items[0][0], 62)}<span class="tag done">${check}geçtin</span><span class="sn">${s.items[0][2]}</span></div>
<div class="main">${stk(s.items[1][0], 150, 'won')}<div class="wn">${s.items[1][2]}</div><div class="wq">${s.items[1][3]}</div></div>
<div class="side">${stk(s.items[2][0], 62, 'locked')}<span class="tag">${lock}51 içerik</span><span class="sn">2027'de senin olabilir</span></div>
</div></div>
</section>`

const css = `body{margin:0}
.stk{display:block;overflow:visible}
.stk.won{transform:rotate(-6deg)}
.stk.locked{filter:grayscale(1) brightness(1.25) contrast(.55);opacity:.5}
.board{min-height:790px;box-sizing:border-box;padding:30px 32px;background:#2A1E16;background-image:radial-gradient(circle at 20% 0%,rgb(255 190 110 / .16),transparent 50%);font-family:Onest,system-ui,sans-serif;color:${ink}}
.top{display:flex;align-items:baseline;gap:16px;color:#F4EDE2;margin:0 4px 18px}
.top h1{margin:0;font:700 26px/1.1 Onest,sans-serif}
.top p{margin:0;font-size:14px;color:#C9BBA8}
.cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
.col{border-radius:18px;padding:20px 18px 18px;box-shadow:0 16px 30px rgb(0 0 0 / .35)}
.ch{display:flex;align-items:center;gap:12px}
.letter{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:#fff;font:800 18px/1 Onest,sans-serif;flex:none}
.ch h2{margin:0;font:700 19px/1.15 Onest,sans-serif}
.ch p{margin:3px 0 0;font-size:13px;color:#6E5A4A}
.row3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:20px}
.cell{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px}
.range{margin-top:6px;height:22px;padding:0 9px;border:1.5px solid;border-radius:999px;display:inline-grid;place-items:center;font:700 11px/1 Onest,sans-serif;background:#fff}
.cell b{font:700 13.5px/1.2 Onest,sans-serif}
.q{font:500 12px/1.35 Onest,sans-serif;color:#5E4A3A}
.pv{margin-top:20px;border-top:1.5px dashed rgb(46 37 32 / .2);padding-top:14px}
.pvh{font:600 12px/1.3 Onest,sans-serif;color:#6E5A4A;text-align:center}
.sheet{margin-top:10px;border-radius:14px;background:#fff;background-image:radial-gradient(circle,rgb(46 37 32 / .08) 1px,transparent 1.4px);background-size:14px 14px;padding:14px 8px 16px;display:grid;grid-template-columns:76px minmax(0,1fr) 76px;align-items:center;gap:4px}
.side{display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center}
.tag{display:inline-flex;align-items:center;gap:3px;height:20px;padding:0 7px;border-radius:999px;border:1.5px solid #8A7A6A;font:600 10px/1 Onest,sans-serif;color:#6E5A4A;background:#fff}
.tag.done{border-color:#2F6B4A;color:#2F6B4A}
.sn{font:500 10.5px/1.25 Onest,sans-serif;color:#6E5A4A}
.main{display:flex;flex-direction:column;align-items:center;text-align:center}
.wn{margin-top:6px;${hand};font-size:24px;font-weight:700;line-height:1;color:${ink}}
.wq{margin-top:4px;font:500 11.5px/1.35 Onest,sans-serif;color:#5E4A3A}`

const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Sayfa 13 sticker serileri</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&amp;family=Caveat:wght@400;600;700&amp;display=swap">
<style>${css}</style>
</helmet>
${defs}
<div class="board">
<div class="top"><h1>Sayfa 13 · içerik sayısına göre sticker</h1><p>üç seri, her biri 0–10 · 11–50 · 51 ve üstü için üç sticker. Altta: kazanılan büyük, geçilen küçük, sıradaki gri.</p></div>
<div class="cols">${series.map(column).join('')}</div>
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":790}}'>
class Component extends DCLogic {
  renderVals() { return {}; }
}
</script>
</body>
</html>
`
if (require.main === module) { fs.writeFileSync(path.join(__dirname, 'project', 'StickerSecenek.dc.html'), html); console.log('ok', Math.round(html.length / 1024) + ' KB') }
module.exports = { snowflake, snowman, globe, defs, star4 }
