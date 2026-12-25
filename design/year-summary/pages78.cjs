// Sayfa 7: Koleksiyonum Ödülleri (zarflara dokununca kazanan çıkar) + yılın rekorları (madalyalar)
// Sayfa 8: Arkadaş ligi (tüm arkadaşlar): kürsü, lig tablosu, iki küçük unvan
module.exports = ({ hand, W, H }) => {
  const f = v => (+v).toFixed(1)
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 6; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const star = (x, y, s, rot, c = '#F2C14E', cls = '') => `<svg class="${cls}" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; transform: rotate(${rot}deg); filter: drop-shadow(0 1.5px 1px rgb(0 0 0 / .35)); z-index: 5; overflow: visible; pointer-events: none"><path d="M12 1.5l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.4 3.6 1.5-7.1L1.7 8.9l7.2-.8z" fill="${c}" stroke="#7A5416" stroke-opacity=".35" stroke-width=".8"/></svg>`
  const washi = (style, c1, c2) => `<span class="washi" style="${style}; background: repeating-linear-gradient(45deg, ${c1} 0 7px, ${c2} 7px 14px)"></span>`
  const ink = '#2E2520'

  // ---------- Sayfa 7 ----------
  const trophy = (x, y, s, flip) => `<svg width="${42 * s}" height="${62 * s}" viewBox="0 0 42 62" aria-hidden="true" style="position: absolute; left: ${x}px; top: ${y}px; z-index: 5; transform: rotate(${flip ? 8 : -8}deg); filter: drop-shadow(0 3px 3px rgb(0 0 0 / .45)); pointer-events: none">
<defs><linearGradient id="tg${flip ? 1 : 0}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8A6424"/><stop offset=".3" stop-color="#FFF0B0"/><stop offset=".55" stop-color="#E8B54A"/><stop offset="1" stop-color="#9C6E22"/></linearGradient></defs>
<path d="M9 6 C1 6 0 20 11 23 M33 6 C41 6 42 20 31 23" fill="none" stroke="url(#tg${flip ? 1 : 0})" stroke-width="3.2"/>
<path d="M8 3 H34 V12 C34 24 27 30 21 31 C15 30 8 24 8 12 Z" fill="url(#tg${flip ? 1 : 0})"/>
<path d="M21 9 l2.1 4.3 4.7.6 -3.4 3.2 .9 4.6 -4.3 -2.3 -4.3 2.3 .9 -4.6 -3.4 -3.2 4.7 -.6 Z" fill="#FFF6D6" fill-opacity=".85"/>
<path d="M18 31 h6 v8 h-6 Z" fill="url(#tg${flip ? 1 : 0})"/><path d="M13 39 h16 l2 5 h-20 Z" fill="url(#tg${flip ? 1 : 0})"/>
<rect x="9" y="44" width="24" height="14" rx="2" fill="#2A1410"/><rect x="13" y="48" width="16" height="6" rx="1" fill="#E8C877"/>
<path d="M11 6 C11 16 13 22 16 26" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`

  const marquee = `<div style="position: absolute; left: 50px; top: 12px; width: 240px; height: 66px; z-index: 4; border-radius: 12px; background: radial-gradient(120% 140% at 50% 0%, #3A1420, #170609 70%); box-shadow: 0 0 0 3px #C9962E, 0 0 0 5px #6E4A12, 0 8px 14px rgb(0 0 0 / .45)">
<svg width="240" height="66" viewBox="0 0 240 66" aria-hidden="true" style="position: absolute; inset: 0"><rect x="6" y="6" width="228" height="54" rx="8" fill="none" stroke="#FFE7A0" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 11.6" class="mq" style="filter: drop-shadow(0 0 3px #FFC24A)"/><rect x="6" y="6" width="228" height="54" rx="8" fill="none" stroke="#FFF8E0" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 11.6" stroke-dashoffset="5.8" class="mq mq2"/></svg>
<div style="position: absolute; left: 0; right: 0; top: 14px; text-align: center; font: 700 8.5px/1 Onest, sans-serif; letter-spacing: .3em; color: #F2D08A">KOLEKSİYONUM</div>
<div class="foil7" style="position: absolute; left: 0; right: 0; top: 25px; text-align: center; font: 900 28px/1 Georgia, serif; letter-spacing: .06em">ÖDÜLLERİ</div>
</div>`

  const awards = [
    { cat: 'yılın filmi', typ: 'FİLM', c: ['#D9A23C', '#F6D47E', '#EEC060'] },
    { cat: 'yılın dizisi', typ: 'DİZİ', c: ['#D9728F', '#F9BACB', '#F09AB2'] },
    { cat: 'yılın kitabı', typ: 'KİTAP', c: ['#4FAE93', '#A8E3D1', '#7CCDB6'] },
    { cat: 'yılın müziği', typ: 'MÜZİK', c: ['#8C70D4', '#CEC0F6', '#AF9AEC'] }
  ].map((a, i) => ({ ...a, i, x: 16 + (i % 2) * 160, y: 84 + Math.floor(i / 2) * 114, rot: [-3, 2.5, 2, -2.5][i] }))
  const envelopes = `<sc-for list="{{awards7}}" as="a"><button onClick="{{a.go}}" class="env" aria-expanded="{{a.exp}}" aria-label="{{a.label}}" style="left: {{a.x}}px; top: {{a.y}}px; transform: rotate({{a.rot}}deg)">
<span class="env-back" style="background: {{a.c0}}"></span>
<span class="env-card" style="transform: {{a.cardT}}; opacity: {{a.cardOp}}"><span class="env-typ">{{a.typLine}}</span><span class="env-title">{{a.title}}</span><span class="env-stars"><svg width="9" height="9" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.4 3.6 1.5-7.1L1.7 8.9l7.2-.8z" fill="#E8B54A"/></svg><svg width="9" height="9" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.4 3.6 1.5-7.1L1.7 8.9l7.2-.8z" fill="#E8B54A"/></svg><svg width="9" height="9" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.4 3.6 1.5-7.1L1.7 8.9l7.2-.8z" fill="#E8B54A"/></svg></span></span>
<span class="env-pocket" style="background-color: {{a.c1}}"></span>
<span class="env-flap" style="background: {{a.c2}}; transform: {{a.flapT}}; z-index: {{a.flapZ}}; transition: transform .45s ease, z-index 0s linear {{a.flapZd}}"></span>
<span class="env-seal" style="opacity: {{a.sealOp}}"><svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.5 6 .7-4.5 4.1 1.2 5.9L12 16.3 6.7 19.2l1.2-5.9L3.4 9.2l6-.7z" fill="#F7C9C9" fill-opacity=".8"/></svg></span>
<span class="env-cat">{{a.cat}}</span>
<span class="env-hint" style="opacity: {{a.sealOp}}">ve kazanan…</span>
</button></sc-for>`

  const medal = (cx, k, num, unit, cat, detail, rim, ribA, ribB) => `<div style="position: absolute; left: ${cx - 50}px; top: 344px; width: 100px; height: 112px; z-index: 4">
<svg width="100" height="64" viewBox="0 0 100 64" aria-hidden="true" style="position: absolute; left: 0; top: 0; overflow: visible; filter: drop-shadow(0 3px 2px rgb(0 0 0 / .4))">
<defs><linearGradient id="md${k}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4C8"/><stop offset=".5" stop-color="${rim}"/><stop offset="1" stop-color="#5E3E10"/></linearGradient>
<pattern id="mr${k}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${ribA}"/><rect width="2.4" height="6" fill="${ribB}"/></pattern></defs>
<path d="M34 -4 L44 22 H56 L66 -4 Z" fill="url(#mr${k})"/><path d="M34 -4 L50 26 L44 26 Z" fill="#000" fill-opacity=".18"/>
<circle cx="50" cy="40" r="23" fill="url(#md${k})"/>
<circle cx="50" cy="40" r="18.5" fill="#FFF8E6"/><circle cx="50" cy="40" r="16.5" fill="none" stroke="${rim}" stroke-width="1" stroke-dasharray="2 2"/>
<text x="50" y="${unit ? 44 : 47}" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="17" fill="#7A1F2E">${num}</text>
<text x="50" y="52" text-anchor="middle" font-family="'Courier New', monospace" font-weight="700" font-size="${unit.length > 3 ? 5.2 : 6.5}" letter-spacing="${unit.length > 3 ? 0 : .12}em" fill="#7A1F2E">${unit}</text>
</svg>
<div style="position: absolute; left: 0; right: 0; top: 64px; text-align: center; ${hand}; font-size: 16px; font-weight: 700; line-height: 1; color: #FFE7A0">${cat}</div>
<div style="position: absolute; left: 2px; right: 2px; top: 82px; text-align: center; font: 600 10px/1.25 Onest, sans-serif; color: #FFF3E4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden">${detail}</div></div>`

  const ribbonBanner = `<svg width="236" height="34" viewBox="0 0 236 34" aria-hidden="true" style="position: absolute; left: 52px; top: 310px; z-index: 4; overflow: visible; filter: drop-shadow(0 3px 2px rgb(0 0 0 / .4))">
<path d="M0 8 H26 V30 H0 L9 19 Z" fill="#B8862E"/><path d="M236 8 H210 V30 H236 L227 19 Z" fill="#B8862E"/>
<path d="M20 30 L26 34 V30 Z M216 30 L210 34 V30 Z" fill="#6E4A12"/>
<path d="M20 2 H216 V30 H20 Z" fill="#E8B54A"/><path d="M20 2 H216 V8 H20 Z" fill="#FFF0B0" fill-opacity=".55"/>
<text x="118" y="23" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="21" fill="#5A0F1E">yılın rekorları</text></svg>`

  const confetti7 = Array.from({ length: 26 }, (_, i) => {
    const x = (i * 71) % 330 + 4, y = (i * 47) % 460 + 4, c = ['#F2C14E', '#FFF0B0', '#F7B6C8', '#A8E3D1', '#E8B54A'][i % 5]
    return i % 3 === 0 ? `<span style="position: absolute; left: ${x}px; top: ${y}px; width: 4px; height: 9px; background: ${c}; transform: rotate(${i * 37}deg); opacity: .85; pointer-events: none"></span>` : `<span style="position: absolute; left: ${x}px; top: ${y}px; width: ${3 + i % 3}px; height: ${3 + i % 3}px; border-radius: 50%; background: ${c}; opacity: .75; pointer-events: none"></span>`
  }).join('')

  const page7 = `<div class="paper left" style="color: ${ink}; background: radial-gradient(ellipse 70% 40% at 50% 0%, rgb(255 226 150 / .5), transparent 70%), linear-gradient(180deg, rgb(0 0 0 / .15), transparent 25%, rgb(0 0 0 / .35)), repeating-linear-gradient(90deg, #4E0C1A 0, #7E1A2E 9px, #A8293F 15px, #7E1A2E 22px, #4E0C1A 30px)">
<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="position: absolute; inset: 0; pointer-events: none; mix-blend-mode: screen">
<defs><linearGradient id="beam7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF2C4" stop-opacity=".55"/><stop offset="1" stop-color="#FFF2C4" stop-opacity="0"/></linearGradient></defs>
<path d="M-10 -10 L40 -10 L200 330 L110 340 Z" fill="url(#beam7)" opacity=".5"/><path d="M350 -10 L300 -10 L140 330 L230 340 Z" fill="url(#beam7)" opacity=".5"/></svg>
<svg width="${W}" height="34" viewBox="0 0 ${W} 34" aria-hidden="true" style="position: absolute; left: 0; bottom: 0; z-index: 1"><path d="M0 34 V14 ${Array.from({ length: 12 }, (_, i) => `Q${f(i * 28.3 + 14.2)} 30 ${f((i + 1) * 28.3)} 14`).join(' ')} V34 Z" fill="#3A0712" fill-opacity=".6"/></svg>
${confetti7}
${trophy(6, 16, .9, false)}${trophy(296, 16, .9, true)}
${marquee}
${star(30, 92, 14, 12)}${star(300, 210, 12, -18, '#FFF0B0')}${star(150, 214, 11, 20, '#F7B6C8')}${star(10, 300, 13, -8)}
${envelopes}
${ribbonBanner}
${medal(60, 0, '{{y.fastNum}}', 'GÜN', 'en hızlı kitabın', '{{y.fastDetail}}', '#E8B54A', '#B42A35', '#F2D08A')}
${medal(166, 1, '{{y.streakNum}}', 'GÜN', 'en uzun serin', '{{y.streakDetail}}', '#D9DEE6', '#2F5D8A', '#E8EEF6')}
${medal(268, 2, '{{y.bestNum}}', 'İÇERİK', 'en dolu günün', '{{y.bestDetail}}', '#E59A6E', '#2F6B4A', '#F4E6C8')}
${pnum(7, '#FFE7A0')}
</div>`

  // ---------- Sayfa 8 ----------
  const flagCols = ['#E8476A', '#2E9FD8', '#8A5AD8', '#FF8C42', '#20A37A', '#E84393']
  const letters = [...'ARKADAŞ', ' ', ...'LİGİ']
  let flags = '', fi = 0
  letters.forEach((ch, i) => {
    const t = (i + .5) / letters.length, x = 8 + t * 324, y = 14 + Math.sin(t * Math.PI) * 18
    if (ch === ' ') return
    const c = flagCols[fi++ % flagCols.length], rot = (t - .5) * -14
    flags += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)})"><path d="M-12 0 H12 L0 30 Z" fill="${c}"/><path d="M-12 0 H12 L10 4 H-10 Z" fill="#000" fill-opacity=".15"/><path d="M-12 0 L0 30" stroke="#fff" stroke-opacity=".25" stroke-width="1"/><text y="16" text-anchor="middle" font-family="'Arial Black', Impact, sans-serif" font-weight="900" font-size="12.5" fill="#fff">${ch}</text></g>`
  })
  const bunting = `<svg width="${W}" height="60" viewBox="0 0 ${W} 60" aria-hidden="true" style="position: absolute; left: 0; top: 0; z-index: 4; overflow: visible; filter: drop-shadow(0 2px 1.5px rgb(120 60 0 / .35))"><path d="M-4 12 Q170 50 344 12" fill="none" stroke="#7A4A1E" stroke-width="1.6"/>${flags}</svg>`

  const avPat = {
    z: 'repeating-linear-gradient(45deg, #FF8C42 0 6px, #FFB070 6px 12px)',
    e: 'radial-gradient(circle, #FFFFFF 0 2px, transparent 2.5px) 0 0 / 9px 9px, #E8476A',
    m: 'repeating-linear-gradient(0deg, #2E9FD8 0 5px, #6CC3F0 5px 10px)',
    d: 'radial-gradient(circle, #FFE45C 0 2px, transparent 2.5px) 0 0 / 8px 8px, #8A5AD8',
    c: 'repeating-linear-gradient(-45deg, #20A37A 0 5px, #5CCAA2 5px 10px)',
    l: 'radial-gradient(circle, #fff 0 1.6px, transparent 2px) 0 0 / 7px 7px, #E84393'
  }
  const podiumCol = `<sc-for list="{{y.podium}}" as="c"><span style="position: absolute; left: {{c.avL}}px; top: {{c.avT}}px; width: 54px; height: 54px; border-radius: 50%; background: {{c.pat}}; box-shadow: 0 0 0 3px #fff, 0 4px 6px rgb(120 60 0 / .35); display: grid; place-items: center; font: 900 25px/1 'Arial Black', Impact, sans-serif; color: #fff; text-shadow: 0 2px 0 rgb(0 0 0 / .25); z-index: 4">{{c.ch}}</span>
<div style="position: absolute; left: {{c.nameL}}px; width: 100px; top: {{c.nameT}}px; text-align: center; ${hand}; font-size: 21px; font-weight: 700; line-height: 1; color: ${ink}; z-index: 4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{c.name}}</div>
<div style="position: absolute; left: {{c.pillL}}px; width: 72px; top: {{c.pillT}}px; height: 20px; border-radius: 999px; background: #2E2520; color: #FFE45C; display: grid; place-items: center; font: 700 11px/1 Onest, sans-serif; z-index: 4">{{c.n}} içerik</div>
<div style="position: absolute; left: {{c.colL}}px; top: {{c.top}}px; width: 96px; height: {{c.h}}px; border-radius: 6px 6px 0 0; background: {{c.grad}}; box-shadow: inset 0 3px 0 rgb(255 255 255 / .45), inset -8px 0 0 rgb(0 0 0 / .08), 0 4px 0 rgb(120 60 0 / .25); z-index: 3; display: grid; place-items: start center; padding-top: 8px; box-sizing: border-box"><span style="font: 900 {{c.rankFs}}px/1 'Arial Black', Impact, sans-serif; color: {{c.numC}}; text-shadow: 0 2px 0 rgb(255 255 255 / .5)">{{c.rank}}</span></div></sc-for>`
  const crown = `<svg width="40" height="28" viewBox="0 0 40 28" aria-hidden="true" style="position: absolute; left: 150px; top: 76px; z-index: 5; transform: rotate(8deg); filter: drop-shadow(0 2px 1px rgb(120 60 0 / .4))"><path d="M3 24 L1 6 L11 14 L20 2 L29 14 L39 6 L37 24 Z" fill="#F2C14E" stroke="#B8862E" stroke-width="1.4" stroke-linejoin="round"/><rect x="3" y="21" width="34" height="5" rx="1.5" fill="#E0A82E"/><circle cx="20" cy="15" r="2.6" fill="#E8476A"/><circle cx="11" cy="17" r="1.8" fill="#2E9FD8"/><circle cx="29" cy="17" r="1.8" fill="#20A37A"/></svg>`
  const podium = `${podiumCol}
${crown}
<span style="position: absolute; left: 0; right: 0; top: 288px; height: 6px; background: #C07A48; box-shadow: 0 2px 0 rgb(120 60 0 / .3); z-index: 3"></span>`
  const senTag = `<div style="position: absolute; left: {{y.tagL}}px; top: {{y.tagT}}px; z-index: 6; transform: rotate({{y.tagR}}deg); padding: 4px 9px 5px; background: #fff; border-radius: 4px; box-shadow: 0 3px 4px rgb(120 60 0 / .3); ${hand}; font-size: 17px; font-weight: 700; line-height: 1; color: #E8476A">{{y.tagText}}</div>
<sc-if value="{{y.tagArrow}}" hint-placeholder-val="{{ true }}"><svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true" style="position: absolute; left: 34px; top: 116px; z-index: 6; overflow: visible"><path d="M4 2 C2 14 8 20 16 22" fill="none" stroke="#E8476A" stroke-width="2.2" stroke-linecap="round"/><path d="M11 17 L17 22.5 L10.5 25" fill="none" stroke="#E8476A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></sc-if>`

  const table = `<sc-if value="{{y.hasRows}}" hint-placeholder-val="{{ true }}"><div style="position: absolute; left: 16px; top: 304px; width: 308px; height: 92px; z-index: 4; background: #FFFDF6; border-radius: 6px; transform: rotate(-1deg); box-shadow: 0 5px 8px rgb(120 60 0 / .28)">
${washi('left: 128px; top: -10px; width: 60px; transform: rotate(3deg)', '#2E9FD8', '#8FD3F5')}
<sc-for list="{{y.rows}}" as="r"><div style="position: absolute; left: 10px; right: 10px; top: {{r.top}}px; height: 24px; display: flex; align-items: center; gap: 8px">
<span style="width: 20px; font: 900 14px/1 'Arial Black', Impact, sans-serif; color: #B98A3A; text-align: center">{{r.place}}</span>
<span style="width: 24px; height: 24px; border-radius: 50%; background: {{r.pat}}; display: grid; place-items: center; font: 900 11px/1 'Arial Black', sans-serif; color: #fff; flex: none">{{r.ch}}</span>
<span style="width: 58px; ${hand}; font-size: 20px; font-weight: 700; line-height: 1; color: ${ink}; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">{{r.name}}</span>
<span style="flex: 1; height: 10px; border-radius: 999px; background: #F1E6D0; overflow: hidden"><span style="display: block; height: 100%; width: {{r.w}}%; border-radius: 999px; background: repeating-linear-gradient(45deg, {{r.c1}} 0 5px, {{r.c2}} 5px 10px)"></span></span>
<span style="width: 26px; text-align: right; font: 700 13px/1 Onest, sans-serif; color: ${ink}">{{r.n}}</span></div><sc-if value="{{r.line}}" hint-placeholder-val="{{ true }}"><span style="position: absolute; left: 14px; right: 14px; top: {{r.lineT}}px; border-top: 1.5px dashed #E6D7BC"></span></sc-if></sc-for>
</div></sc-if>
<sc-if value="{{y.noRows}}" hint-placeholder-val="{{ false }}"><div style="position: absolute; left: 30px; top: 312px; width: 280px; z-index: 4; padding: 12px 14px; box-sizing: border-box; background: #FFFDF6; border-radius: 6px; transform: rotate(-1deg); box-shadow: 0 5px 8px rgb(120 60 0 / .28); text-align: center; ${hand}; font-size: 20px; font-weight: 700; line-height: 1.1; color: ${ink}">{{y.leagueNote}}</div></sc-if>`
  const titleSticker = (x, y, rot, bg, fg, big, small) => `<div style="position: absolute; left: ${x}px; top: ${y}px; width: 136px; z-index: 5; transform: rotate(${rot}deg); padding: 4px 10px 5px; box-sizing: border-box; border-radius: 999px; background: ${bg}; box-shadow: 0 0 0 2.5px #fff, 0 4px 5px rgb(120 60 0 / .3); text-align: center; color: ${fg}">
<div style="${hand}; font-size: 17px; font-weight: 700; line-height: 1">${big}</div><div style="font: 600 9.5px/1.15 Onest, sans-serif; margin-top: 1px">${small}</div></div>`
  const confetti8 = Array.from({ length: 22 }, (_, i) => { const x = (i * 83) % 330 + 4, y = 60 + (i * 41) % 240, c = flagCols[i % 6]; return `<span style="position: absolute; left: ${x}px; top: ${y}px; width: ${i % 2 ? 5 : 8}px; height: ${i % 2 ? 5 : 3}px; border-radius: ${i % 2 ? '50%' : '1px'}; background: ${c}; transform: rotate(${i * 29}deg); opacity: .85; pointer-events: none; z-index: 2"></span>` }).join('')

  const page8 = `<div class="paper right" style="color: ${ink}; background: radial-gradient(circle, rgb(255 255 255 / .35) 1.3px, transparent 1.8px) 0 0 / 14px 14px, repeating-conic-gradient(from 0deg at 50% 46%, #FFD54A 0 7.5deg, #FFC93A 7.5deg 15deg), #FFD54A">
<span style="position: absolute; inset: 0; background: radial-gradient(circle at 50% 46%, rgb(255 250 220 / .7), transparent 60%); pointer-events: none"></span>
${bunting}
<div style="position: absolute; left: 0; right: 0; top: 52px; text-align: center; z-index: 4; ${hand}; font-size: 21px; font-weight: 700; color: #7A3A12">2026'da en çok bitirenler</div>
${confetti8}
${podium}
${senTag}
${table}
<sc-if value="{{y.filmChamp}}" hint-placeholder-val="{{ true }}">${titleSticker(16, 414, -3, '#2E9FD8', '#fff', 'film canavarı', '{{y.filmChamp}}')}</sc-if><sc-if value="{{y.bookChamp}}" hint-placeholder-val="{{ true }}">${titleSticker(170, 412, 3, '#E8476A', '#fff', 'kitap kurdu', '{{y.bookChamp}}')}</sc-if>
${pnum(8, '#7A3A12')}
</div>`

  const css = `.foil7{background:linear-gradient(180deg,#FFF4C8 0%,#F2C14E 45%,#A9781E 56%,#FBE7A8 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgb(255 200 90 / .45))}
.mq{animation:mq 1.2s steps(2) infinite}.mq2{animation-delay:-.6s}
@keyframes mq{50%{opacity:.25}}
.env{position:absolute;width:148px;height:110px;padding:0;border:0;background:transparent;cursor:pointer;z-index:4;font:inherit;transition:transform .25s ease}
.env:hover{transform:translateY(-2px)}
.env:focus-visible{outline:2px solid #FFE45C;outline-offset:3px;border-radius:8px}
.env-back{position:absolute;left:0;right:0;top:38px;bottom:0;border-radius:5px;box-shadow:0 5px 8px rgb(0 0 0 / .4)}
.env-card{position:absolute;left:9px;right:9px;top:42px;height:64px;border-radius:4px;background:#FFFDF6;box-shadow:0 0 0 1.5px #E8C877 inset,0 2px 4px rgb(0 0 0 / .25);display:flex;flex-direction:column;align-items:center;padding:7px 6px 0;box-sizing:border-box;transition:transform .5s cubic-bezier(.3,1.4,.5,1) .2s,opacity .3s ease .2s;z-index:2}
.env-typ{font:700 8px/1 'Courier New',monospace;letter-spacing:.18em;color:#A9781E}
.env-title{margin-top:4px;font:700 14px/1.1 Georgia,serif;color:#2E2520;text-align:center;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.env-stars{margin-top:3px;display:flex;gap:3px}
.env-pocket{position:absolute;left:0;right:0;top:38px;bottom:0;border-radius:5px;z-index:3;clip-path:polygon(0 26%,50% 58%,100% 26%,100% 100%,0 100%);background-image:radial-gradient(circle,rgb(255 255 255 / .5) 1px,transparent 1.5px);background-size:9px 9px}
.env-pocket::after{content:"";position:absolute;inset:0;background:linear-gradient(160deg,transparent 40%,rgb(0 0 0 / .08))}
.env-flap{position:absolute;left:0;right:0;top:38px;height:40px;clip-path:polygon(0 0,100% 0,50% 100%);transform-origin:50% 0;border-radius:5px 5px 0 0;filter:brightness(.97)}
.env-seal{position:absolute;left:64px;top:62px;width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#E0505E,#9E1F2C 70%);box-shadow:0 2px 3px rgb(0 0 0 / .35),inset 0 0 0 2px rgb(255 255 255 / .12);display:grid;place-items:center;z-index:6;transition:opacity .25s ease}
.env-cat{position:absolute;left:0;right:0;bottom:3px;text-align:center;font-family:'Caveat',cursive;font-size:20px;font-weight:700;line-height:1;color:#3A1A10;z-index:5}
.env-hint{position:absolute;left:0;right:0;top:16px;text-align:center;font-family:'Caveat',cursive;font-size:17px;font-weight:700;line-height:1;color:#FFE7A0;z-index:1;transition:opacity .25s ease}`

  const awMeta = awards.map(a => ({ i: a.i, x: a.x, y: a.y, rot: a.rot, cat: a.cat, typ: a.typ, c0: a.c[0], c1: a.c[1], c2: a.c[2] }))
  // Kürsü ve tablo çizim değerleri (view.cjs bunlarla doldurur)
  const leagueLook = { avPat: ['z', 'e', 'm', 'd', 'c', 'l'].map(k => avPat[k]), flagCols,
    podium: [[170, 204, 84, 'linear-gradient(180deg, #FFE27A, #E0A82E)', '#8A5A12'], [70, 228, 60, 'linear-gradient(180deg, #F1F4F8, #B9C2CE)', '#5A6676'], [270, 246, 42, 'linear-gradient(180deg, #F2B98C, #C07A48)', '#6E3A18']] }
  return { page7, page8, css, awMeta, leagueLook }
}
