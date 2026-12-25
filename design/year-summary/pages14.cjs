// Sayfa 14: yıl sonu fişi. Bütün yıl uzun bir kasa fişinde satır satır: türler, toplam, en yoğun ay, ortalama puan, 10/10'lar,
// lig sırası, favoriler, kişilik sonucu (kazındıysa) ve sticker. "Özetini indir" aynı fişi hikâye boyunda (1080×1920) çizer.
const ST = require('./stickers.cjs')
module.exports = ({ hand, arts }) => {
  const pnum = (n, c) => `<div style="position: absolute; right: 16px; bottom: 10px; z-index: 6; ${hand}; font-size: 19px; font-weight: 700; color: ${c}">${n}</div>`
  const ico = d => `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
  const dl = ico('<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>')
  const again = ico('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>')
  const pre = s => s.replace(/id="([a-zA-Z]+)"/g, 'id="f14$1"').replace(/url\(#([a-zA-Z]+)\)/g, 'url(#f14$1)')
  const defsInner = ST.defs.match(/<defs>[\s\S]*<\/defs>/)[0]
  // Üç sticker seviyesinin hepsi: sayfada kişinin seviyesi görünür, indirilen resme de o çizilir.
  const stickerSvg = arts.map(art => `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="-10 -10 140 140">${defsInner}<g filter="url(#die)">${art()}</g></svg>`)
  const stickerInline = arts.map((art, i) => `<sc-if value="{{y.tier${i}}}" hint-placeholder-val="{{ ${i === 2} }}">${pre(`<svg width="62" height="62" viewBox="-6 -6 132 132" style="display: block; overflow: visible" aria-hidden="true">${defsInner}<g filter="url(#die)">${art()}</g></svg>`).replace(/f14/g, 'f14t' + i)}</sc-if>`).join('')

  const row = (a, b, cls = '') => `<div class="f14r ${cls}"><span>${a}</span><i></i><span>${b}</span></div>`
  let sd = 3; const r = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646 }
  const confetti = Array.from({ length: 40 }, (_, i) => `<span style="position: absolute; left: ${Math.round(r() * 330)}px; top: ${Math.round(r() * 460)}px; width: ${4 + (i % 3) * 2}px; height: ${8 + (i % 2) * 3}px; background: ${['#FFD86B', '#FF8FB8', '#8FE3C8', '#FFFFFF'][i % 4]}; transform: rotate(${Math.round(r() * 180)}deg); border-radius: 1px; opacity: .85"></span>`).join('')

  const page14 = `<div class="paper right" style="background: radial-gradient(80% 60% at 20% 10%, #6A3A9E, transparent 60%), linear-gradient(160deg, #2A1B5E, #4A1F5E 60%, #1C1240)">
${confetti}
<div class="f14rc">
<span class="f14tape"></span>
<div class="f14h">KOLEKSİYONUM</div>
<div class="f14s">2026 YIL SONU FİŞİ</div>
<div class="f14s" style="font-size: 9px">01.01.2027 · 00:00</div>
<div class="f14d"></div>
<sc-for list="{{y.rc.kinds}}" as="r">${row('{{r.0}}', '{{r.1}}')}</sc-for>
<div class="f14d"></div>
${row('TOPLAM', '{{y.total}} İÇERİK', 'b')}
<div class="f14d"></div>
<sc-for list="{{y.rc.stats}}" as="r">${row('{{r.0}}', '{{r.1}}')}</sc-for>
<div class="f14d"></div>
<div class="f14s" style="text-align: left; margin: 2px 0">YILIN FAVORİLERİ</div>
<sc-for list="{{y.rc.favs}}" as="r">${row('{{r.0}}', '{{r.1}}')}</sc-for>
<div class="f14d"></div>
${row('HİKÂYEN', '{{sumStory}}')}${row('STICKER', '{{y.rc.sticker}}')}
<div class="f14bar">${Array.from({ length: 38 }, (_, i) => `<i style="width: ${[1, 2, 1, 3, 1, 2][i % 6]}px"></i>`).join('')}</div>
<div class="f14s" style="${hand}; font-size: 17px; letter-spacing: 0">2027'de görüşmek üzere!</div>
</div>
<div style="position: absolute; right: 6px; top: 8px; z-index: 3; transform: rotate(12deg)">${stickerInline}</div>
<div class="f14b"><button onClick="{{sumDownload}}" class="f14go">${dl}{{sumBtn}}</button><button onClick="{{restart}}" class="f14again">${again}Baştan başla</button></div>
${pnum(14, '#FFE3A0')}
</div>`

  const css = `.f14rc{position:absolute;left:38px;top:12px;width:236px;box-sizing:content-box;padding:12px 14px 14px;background:#FFFDF6;transform:rotate(-2deg);font-family:'Courier New',monospace;color:#2A2A2A;box-shadow:0 12px 24px rgb(0 0 0 / .45);clip-path:polygon(0 0,100% 0,100% 98%,94% 100%,88% 98%,82% 100%,76% 98%,70% 100%,64% 98%,58% 100%,52% 98%,46% 100%,40% 98%,34% 100%,28% 98%,22% 100%,16% 98%,10% 100%,4% 98%,0 100%)}
.f14tape{position:absolute;left:88px;top:-10px;width:62px;height:18px;opacity:.9;background:repeating-linear-gradient(90deg,#FF8FB8 0 8px,#FFC2D8 8px 16px)}
.f14h{text-align:center;font:900 17px/1 'Courier New',monospace;letter-spacing:.08em}
.f14s{text-align:center;font-size:10px;font-weight:700;letter-spacing:.06em;margin-top:3px}
.f14d{border-top:1.5px dashed #555;margin:4px 0}
.f14r{display:flex;align-items:baseline;gap:4px;font-size:10px;line-height:1.22;font-weight:700}
.f14r i{flex:1;min-width:8px;border-bottom:1.5px dotted #888;transform:translateY(-3px)}
.f14r span:first-child{flex:none}
.f14r span:last-child{text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.f14r.b{font-size:13px}
.f14bar{display:flex;gap:1.5px;justify-content:center;height:15px;margin:5px 0 0}.f14bar i{background:#2A2A2A}
.f14b{position:absolute;left:0;right:0;top:422px;z-index:5;display:flex;justify-content:center;gap:8px}
.f14b button{height:36px;display:inline-flex;align-items:center;gap:6px;padding:0 13px;border-radius:999px;font:700 12.5px/1 Onest,sans-serif;cursor:pointer;white-space:nowrap}
.f14go{border:0;background:#FFD86B;color:#2A1B5E;box-shadow:0 3px 0 #B8902E}
.f14go:hover{background:#FFE48F}
.f14go:active{transform:translateY(2px);box-shadow:0 1px 0 #B8902E}
.f14again{background:transparent;color:#FFD86B;border:1.5px solid #FFD86B}
.f14again:hover{background:rgb(255 216 107 / .12)}
.f14b button:focus-visible{outline:3px solid #fff;outline-offset:3px}`

  // Hikâye resmi: 360×640 birimlik tasarım, 1080×1920 çizilir
  const drawJs = `
  drawSum(x, w, h, d) {
    const u = w / 360, W = 360, H = h / u;
    x.save(); x.scale(u, u);
    let g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2A1B5E'); g.addColorStop(.6, '#4A1F5E'); g.addColorStop(1, '#1C1240');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const rg = x.createRadialGradient(W * .2, H * .1, 0, W * .2, H * .1, 300); rg.addColorStop(0, 'rgba(106,58,158,.9)'); rg.addColorStop(1, 'rgba(106,58,158,0)'); x.fillStyle = rg; x.fillRect(0, 0, W, H);
    let sd = 5; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; };
    const cols = ['#FFD86B', '#FF8FB8', '#8FE3C8', '#FFFFFF'];
    for (let i = 0; i < 70; i++) { x.save(); x.translate(rnd() * W, rnd() * H); x.rotate(rnd() * 3); x.globalAlpha = .85; x.fillStyle = cols[i % 4]; x.fillRect(-2, -5, 4 + (i % 3) * 2, 9 + (i % 2) * 3); x.restore(); }
    const RX = 48, RW = 264, RY = 58, LH = 15.5;
    const rows = [];
    rows.push(['h', 'KOLEKSİYONUM'], ['s', '2026 YIL SONU FİŞİ'], ['s2', '01.01.2027 · 00:00'], ['-']);
    d.kinds.forEach(k => rows.push(['r', k[0], String(k[1])])); rows.push(['-'], ['b', 'TOPLAM', d.count + ' İÇERİK'], ['-']);
    d.stats.forEach(k => rows.push(['r', k[0], k[1]])); rows.push(['-'], ['t', 'YILIN FAVORİLERİ']);
    d.favs.forEach(k => rows.push(['r', k[0], k[1]])); rows.push(['-'], ['r', 'HİKÂYEN', d.result ? d.result.toLocaleUpperCase('tr') : '10. SAYFADA KAZI'], ['r', 'STICKER', d.sticker], ['bar'], ['c', "2027'de görüşmek üzere!"]);
    const hOf = r => r[0] === 'h' ? 24 : r[0] === '-' ? 11 : r[0] === 'b' ? 20 : r[0] === 'bar' ? 28 : r[0] === 'c' ? 26 : r[0] === 's2' ? 14 : LH;
    const RH = 22 + rows.reduce((a, r) => a + hOf(r), 0) + 12;
    x.save(); x.translate(RX + RW / 2, RY + RH / 2); x.rotate(-.035); x.translate(-RW / 2, -RH / 2);
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 24; x.shadowOffsetY = 12;
    x.beginPath(); x.moveTo(0, 0); x.lineTo(RW, 0); x.lineTo(RW, RH - 6);
    for (let i = 0; i <= 18; i++) x.lineTo(RW - i * RW / 18, RH - (i % 2 ? 0 : 6));
    x.closePath(); x.fillStyle = '#FFFDF6'; x.fill();
    x.shadowColor = 'transparent';
    x.save(); x.translate(RW / 2, -2); x.rotate(.02); for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#FFC2D8' : '#FF8FB8'; x.globalAlpha = .9; x.fillRect(-36 + i * 8, -9, 8, 20); } x.restore(); x.globalAlpha = 1;
    let y = 22; const P = 16, mono = "'Courier New', monospace";
    rows.forEach(r => {
      const k = r[0], hh = hOf(r);
      x.fillStyle = '#2A2A2A'; x.textBaseline = 'alphabetic';
      if (k === 'h') { x.font = '900 21px ' + mono; x.textAlign = 'center'; x.fillText(r[1], RW / 2, y + 16); }
      else if (k === 's' || k === 's2') { x.font = '700 ' + (k === 's' ? 12 : 10.5) + 'px ' + mono; x.textAlign = 'center'; x.fillText(r[1], RW / 2, y + 11); }
      else if (k === '-') { x.strokeStyle = '#555'; x.lineWidth = 1.5; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(P, y + 5); x.lineTo(RW - P, y + 5); x.stroke(); x.setLineDash([]); }
      else if (k === 't') { x.font = '700 12px ' + mono; x.textAlign = 'left'; x.fillText(r[1], P, y + 11); }
      else if (k === 'r' || k === 'b') {
        x.font = (k === 'b' ? '900 15px ' : '700 11.5px ') + mono; x.textAlign = 'left'; x.fillText(r[1], P, y + 11);
        const lw = x.measureText(r[1]).width; let val = r[2]; x.textAlign = 'right';
        while (x.measureText(val).width > RW - P * 2 - lw - 16 && val.length > 2) val = val.slice(0, -2) + '…';
        x.fillText(val, RW - P, y + 11); const vw = x.measureText(val).width;
        x.strokeStyle = '#888'; x.lineWidth = 1.3; x.setLineDash([1.3, 2.6]); x.beginPath(); x.moveTo(P + lw + 4, y + 9); x.lineTo(RW - P - vw - 4, y + 9); x.stroke(); x.setLineDash([]);
      }
      else if (k === 'bar') { let bx = RW / 2 - 70; let i = 0; x.fillStyle = '#2A2A2A'; while (bx < RW / 2 + 70) { const bw = [1, 2, 1, 3, 1, 2][i % 6]; x.fillRect(bx, y + 4, bw, 20); bx += bw + 1.6; i++; } }
      else if (k === 'c') { x.font = "700 20px Caveat, cursive"; x.textAlign = 'center'; x.fillText(r[1], RW / 2, y + 18); }
      y += hh;
    });
    x.restore();
    if (d.img) { x.save(); x.translate(300, 70); x.rotate(.2); x.drawImage(d.img, -46, -46, 92, 92); x.restore(); }
    x.fillStyle = '#FFE3A0'; x.font = "700 26px Caveat, cursive"; x.textAlign = 'center'; x.fillText('bütün yılım tek fişte', W / 2, Math.min(H - 30, RY + RH + 52));
    x.restore();
  }`

  return { page14, css, drawJs, stickerSvg }
}
