// 1 Ocak'tan sonra ilk girişte açılış: karanlık oda, havai fişekler, altın davetiye. "Odaya gir" ışıkları yakar ve müziği başlatır.
// "Sonra bakarım" deyince özetin nerede bekleyeceği gösterilir (zil bildirimi + profildeki "2026 özetim" kartı).
module.exports = ({ hand }) => {
  const star4 = (x, y, s, c) => `<path d="M${x} ${y - s} Q${x} ${y} ${x + s} ${y} Q${x} ${y} ${x} ${y + s} Q${x} ${y} ${x - s} ${y} Q${x} ${y} ${x} ${y - s} Z" fill="${c}"/>`
  const ico = (d, s = 18, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
  const door = ico('<path d="M11 20H2"/><path d="M11 4.562v16.157a1 1 0 0 0 1.242.97L19 20V5.562a2 2 0 0 0-1.515-1.94l-4-1A2 2 0 0 0 11 4.561z"/><path d="M11 4H8a2 2 0 0 0-2 2v14"/><path d="M14 12h.01"/><path d="M22 20h-3"/>')
  const bell = ico('<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>', 16)
  const user = ico('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>', 16)
  const vol = ico('<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/><path d="M16 9a5 5 0 0 1 0 6"/>', 14)

  // Havai fişekler: ışınlar merkezden dışa saçılır, sönerken düşer
  const burst = (x, y, r, c1, c2, d) => `<span class="fw" style="left: ${x}px; top: ${y}px; animation-delay: ${d}s">${Array.from({ length: 18 }, (_, i) => `<i style="--a: ${i * 20}deg; --r: ${r}px; background: ${i % 2 ? c2 : c1}; animation-delay: ${d}s"></i>`).join('')}</span>`
  const bursts = [burst(170, 150, 90, '#FFD86B', '#FF8FB8', 0), burst(1010, 120, 100, '#8FE3C8', '#FFFFFF', .9), burst(1050, 520, 70, '#FF8FB8', '#FFD86B', 1.7), burst(150, 520, 76, '#A9C8FF', '#FFD86B', 2.4), burst(600, 60, 60, '#FFFFFF', '#FFB86B', 3.1)].join('')
  const confetti = Array.from({ length: 34 }, (_, i) => {
    const x = (i * 137) % 1180 + 10, y = (i * 83) % 680 + 10
    if (x > 330 && x < 870 && y > 120 && y < 600) return ''
    const c = ['#FFD86B', '#FF8FB8', '#8FE3C8', '#A9C8FF', '#FFFFFF'][i % 5]
    return i % 3 ? `<span class="cf" style="left: ${x}px; top: ${y}px; width: ${4 + i % 3 * 2}px; height: ${9 + i % 4 * 2}px; background: ${c}; transform: rotate(${(i * 47) % 180}deg)"></span>`
      : `<svg class="cf" style="left: ${x}px; top: ${y}px" width="16" height="16" viewBox="-10 -10 20 20" aria-hidden="true">${star4(0, 0, 9, c)}</svg>`
  }).join('')

  const tape = (l, t, r, c1, c2) => `<span style="position: absolute; left: ${l}px; top: ${t}px; width: 96px; height: 26px; transform: rotate(${r}deg); background: repeating-linear-gradient(90deg, ${c1} 0 10px, ${c2} 10px 20px); opacity: .9; box-shadow: 0 2px 4px rgb(0 0 0 / .15); z-index: 3"></span>`
  const seal = `<svg width="74" height="74" viewBox="0 0 74 74" style="position: absolute; left: -38px; bottom: -36px; z-index: 4; transform: rotate(-14deg); filter: drop-shadow(0 4px 4px rgb(0 0 0 / .3))" aria-hidden="true"><path d="M37 3 C46 6 52 2 58 10 C66 14 68 22 70 30 C74 40 68 46 66 54 C62 64 54 66 46 70 C38 74 30 70 22 68 C12 64 8 56 5 48 C2 38 4 30 8 22 C12 12 22 8 28 5 Z" fill="#B42A35"/><circle cx="37" cy="37" r="22" fill="none" stroke="#8E1E28" stroke-width="2.4"/><circle cx="37" cy="37" r="17" fill="#C23A44"/>${star4(37, 37, 11, '#F2D08A')}</svg>`

  // Davetiye bilet: solda içerik, sağda kesik çizgili koçan
  const ticket = `<div class="tk">
${tape(28, -12, -8, '#FF8FB8', '#FFC2D8')}${tape(450, -10, 7, '#8FE3C8', '#C8F2E4')}
<div class="tkmain">
<div class="tkover">KOLEKSİYONUM · YILBAŞI ODASI</div>
<div class="tkyear" id="yoIntroTitle">2026</div>
<div class="tkdone">bitti, özetin hazır!</div>
<p class="tktext">Bir yılın bütün hikâyesi, kar yağan bir odada seni bekliyor.</p>
<sc-if value="{{introMain}}" hint-placeholder-val="{{ true }}">
<div class="tkbtns"><button onClick="{{enterRoom}}" class="tkgo">${door}Odaya gir</button><button onClick="{{introLater}}" class="tklater">Sonra bakarım</button></div>
<div class="tksound">${vol}müzikli bir oda, sesini açmayı unutma</div>
</sc-if>
<sc-if value="{{introWait}}" hint-placeholder-val="{{ false }}">
<div class="tkwait">Tamam! Özetin hiçbir yere gitmiyor, yıl boyunca buradan açabilirsin:</div>
<div class="tkwhere">
<div class="tkw"><span class="tkwi">${bell}</span><span><b>Bildirimler</b><small>2026 özetin hazır · şimdi</small></span></div>
<div class="tkw"><span class="tkwi">${user}</span><span><b>Profilinde</b><small>2026 özetim kartı</small></span></div>
</div>
<div class="tkbtns"><button onClick="{{enterRoom}}" class="tkgo">${door}Yine de şimdi gir</button></div>
</sc-if>
</div>
<div class="tkstub"><span class="tkhole t"></span><span class="tkhole b"></span><div class="tkstubin"><b>GİRİŞ</b><span>01.01.2027</span><span>00:00</span></div></div>
${seal}
<svg width="40" height="40" viewBox="-10 -10 20 20" style="position: absolute; right: 70px; top: -18px; z-index: 4" aria-hidden="true">${star4(0, 0, 9, '#FFD86B')}</svg>
<svg width="26" height="26" viewBox="-10 -10 20 20" style="position: absolute; left: 404px; bottom: -12px; z-index: 4" aria-hidden="true">${star4(0, 0, 9, '#FF8FB8')}</svg>
</div>`

  const overlay = `<sc-if value="{{introOn}}" hint-placeholder-val="{{ true }}"><div role="dialog" aria-modal="true" aria-labelledby="yoIntroTitle" class="intro" style="opacity: {{introOp}}">
<span class="introbg"></span>
${bursts}${confetti}
<div class="tkwrap" style="transform: {{introCardT}}">${ticket}</div>
</div></sc-if>`

  const css = `.intro{position:absolute;inset:0;z-index:80;pointer-events:auto;transition:opacity .9s ease}
.introbg{position:absolute;inset:0;background:radial-gradient(60% 60% at 50% 50%,rgb(40 22 10 / .3),rgb(6 4 3 / .6))}
.fw{position:absolute;width:0;height:0;pointer-events:none}
.fw i{position:absolute;left:-3px;top:-3px;width:6px;height:6px;border-radius:50%;opacity:0;box-shadow:0 0 8px currentColor;animation:fw 4s cubic-bezier(.15,.7,.3,1) infinite}
@keyframes fw{0%{transform:rotate(var(--a)) translateX(0) scale(.4);opacity:0}6%{opacity:1}45%{transform:rotate(var(--a)) translateX(var(--r)) scale(1);opacity:1}70%{transform:rotate(var(--a)) translateX(calc(var(--r) * 1.08)) translateY(14px) scale(.6);opacity:0}100%{opacity:0}}
.cf{position:absolute;border-radius:2px;opacity:.85;pointer-events:none}
.tkwrap{position:absolute;left:50%;top:50%;width:560px;margin:-170px 0 0 -280px;transition:transform .9s cubic-bezier(.5,0,.3,1)}
.tk{position:relative;display:flex;transform:rotate(-2deg);filter:drop-shadow(0 24px 40px rgb(0 0 0 / .55))}
.tkmain{position:relative;flex:1;min-width:0;padding:30px 30px 26px 36px;border-radius:18px 0 0 18px;background:#FFF7E6;background-image:radial-gradient(circle at 100% 0,rgb(255 216 107 / .35),transparent 40%),radial-gradient(circle,rgb(120 90 50 / .1) 1px,transparent 1.4px);background-size:auto,14px 14px;box-shadow:inset 0 0 0 6px #FFF7E6,inset 0 0 0 7.5px #D9A846,inset 0 0 0 10px #FFF7E6,inset 0 0 0 11px #D9A846}
.tkover{font:800 11px/1 Onest,sans-serif;letter-spacing:.18em;color:#9A6A1E}
.tkyear{margin-top:6px;font:italic 900 104px/.9 Georgia,serif;letter-spacing:-.02em;background:linear-gradient(180deg,#FFF1B8 0%,#F2C14E 38%,#B8862E 52%,#F7D77A 70%,#A8741E 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 0 #7E5418)}
.tkdone{margin-top:2px;${hand};font-size:40px;font-weight:700;line-height:1;color:#D63A6A}
.tktext{margin:10px 0 0;max-width:330px;font:500 14px/1.45 Onest,sans-serif;color:#5A4632}
.tkbtns{display:flex;align-items:center;gap:14px;margin-top:18px}
.tkgo{display:inline-flex;align-items:center;gap:9px;height:48px;padding:0 24px;border:0;border-radius:999px;background:linear-gradient(180deg,#FFE08A,#E8B23E);color:#3A2208;font:800 16px/1 Onest,sans-serif;cursor:pointer;box-shadow:0 4px 0 #B07E1E,0 8px 18px rgb(176 126 30 / .45);transition:transform .2s ease,box-shadow .2s ease}
.tkgo:hover{transform:translateY(-2px);box-shadow:0 6px 0 #B07E1E,0 12px 22px rgb(176 126 30 / .5)}
.tkgo:active{transform:translateY(3px);box-shadow:0 1px 0 #B07E1E,0 4px 10px rgb(176 126 30 / .4)}
.tklater{height:40px;padding:0 6px;border:0;background:transparent;color:#6E5636;font:600 14px/1 Onest,sans-serif;text-decoration:underline;text-underline-offset:4px;cursor:pointer}
.tklater:hover{color:#3A2208}
.tkgo:focus-visible,.tklater:focus-visible{outline:3px solid #D63A6A;outline-offset:3px}
.tksound{display:flex;align-items:center;gap:6px;margin-top:12px;font:500 12px/1 Onest,sans-serif;color:#7A6346}
.tkwait{margin-top:12px;max-width:340px;font:600 13.5px/1.4 Onest,sans-serif;color:#3A2A1A}
.tkwhere{display:flex;gap:10px;margin-top:10px}
.tkw{display:flex;align-items:center;gap:8px;padding:8px 12px 8px 8px;border-radius:14px;background:#fff;box-shadow:0 2px 6px rgb(90 60 20 / .15)}
.tkwi{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:#2A1E16;color:#FFE08A;flex:none}
.tkw b{display:block;font:700 13px/1.2 Onest,sans-serif;color:#2A1E16}
.tkw small{display:block;font:500 11px/1.3 Onest,sans-serif;color:#7A6346}
.tkstub{position:relative;width:96px;flex:none;border-radius:0 18px 18px 0;background:linear-gradient(180deg,#D63A6A,#A8264E);border-left:3px dashed #FFF7E6;display:grid;place-items:center}
.tkhole{position:absolute;left:-14px;width:24px;height:24px;border-radius:50%;background:#1A120C}
.tkhole.t{top:-12px}.tkhole.b{bottom:-12px}
.tkstubin{writing-mode:vertical-rl;display:flex;align-items:center;gap:12px;white-space:nowrap;color:#FFF1D6;font:600 13px/1 Onest,sans-serif;letter-spacing:.08em}
.tkstubin b{font-weight:800;font-size:15px;color:#FFE08A;letter-spacing:.2em}
@media (prefers-reduced-motion: reduce){.fw i{animation:none;opacity:.8;transform:rotate(var(--a)) translateX(var(--r))}.tkwrap,.intro{transition:none}}`

  return { overlay, css }
}
