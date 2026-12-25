// Yılın özeti · telefon görünümü (390×844). Masaüstü panosunun sayfaları, kapağı, odası ve bütün davranışları aynen kullanılır;
// telefonda ajanda tek sayfa gösterilir, sayfalar oklarla ya da parmakla kaydırarak çevrilir.
const fs = require('fs'), path = require('path')
const parts = require('./out/mobile-parts.json')
const desk = fs.readFileSync(path.join(__dirname, 'out', 'YilOzetiOda.dc.html'), 'utf8')
const helmet = desk.match(/<helmet>([\s\S]*?)<\/helmet>/)[1]
const baseJs = desk.match(/data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1].replace('class Component extends DCLogic {', 'class Base extends DCLogic {')
if (!/class Base extends DCLogic/.test(baseJs)) throw new Error('sınıf bulunamadı')

const PW = 390, PH = 844, W = 340, H = 470
const SC = 1, PGL = 25, PGT = 92
const hand = "font-family: 'Caveat', cursive"
const ico = (d, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const x = ico('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>')
const left = ico('<path d="m15 18-6-6 6-6"/>', 26), right = ico('<path d="m9 18 6-6-6-6"/>', 26)
const volOn = '<path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/>'
const tableBg = 'background: radial-gradient(90% 60% at 30% -10%, rgb(255 170 80 / .45), transparent 60%), radial-gradient(60% 50% at 100% 100%, rgb(255 210 140 / .18), transparent 70%), repeating-linear-gradient(178deg, rgb(60 30 14 / 0) 0 38px, rgb(60 30 14 / .35) 38px 40px, rgb(60 30 14 / 0) 40px 96px), repeating-linear-gradient(176deg, rgb(255 255 255 / .03) 0 3px, rgb(0 0 0 / .04) 3px 7px), linear-gradient(170deg, #9A643D, #7E4E2E 55%, #5E3820)'
const sprinkles = Array.from({ length: 14 }, (_, i) => `<span style="position: absolute; left: ${(i * 53) % 92 + 3}%; top: ${(i * 37) % 94 + 2}%; width: ${5 + i % 3 * 2}px; height: ${5 + i % 3 * 2}px; background: ${['#E8C877', '#F4E6C8', '#C8323C'][i % 3]}; opacity: .55; transform: rotate(${i * 31}deg); clip-path: polygon(50% 0, 61% 39%, 100% 50%, 61% 61%, 50% 100%, 39% 61%, 0 50%, 39% 39%)"></span>`).join('')

// Oda: telefona özel dikey düzen (portraitRoom.cjs); açılışta kamera tepeden başlar, "Odaya gir" deyince masaya iner
const PR = require('./portraitRoom.cjs')(parts.roomSvg)
const deskX = PR.deskPx, deskY = PR.deskPy
const room = `<div style="position: absolute; inset: 0; transform-origin: ${deskX}px ${deskY}px; transform: {{mRoomT}}; filter: {{mRoomF}}; transition: transform 1.2s cubic-bezier(.65,0,.25,1), filter 1.2s ease">
<div style="position: absolute; inset: 0; transform-origin: 50% 0; transform: {{mCamT}}; transition: transform 2.2s cubic-bezier(.45,0,.2,1)">${PR.svg}</div>
</div>`

// Kitap: kapak ilk yaprak (iç yüzü 1. sayfa); sonra her yaprağın önü sağ sayfa (2, 4, …), arkası bir sonraki sol sayfa (3, 5, …); 14 en altta sağda.
// Kamera sol sayfa ile sağ sayfa arasında kayar; sağ sayfadan ileri gidince yaprak sırtından döner.
const P = parts.pages
const leafFaces = [[`${parts.coverFront}<button onClick="{{mOpen}}" aria-label="Ajandayı aç" class="mcoverbtn"></button>`, P[0]]]
for (let k = 1; k <= 6; k++) leafFaces.push([P[2 * k - 1], P[2 * k]])
const leaves = leafFaces.map(([front, back], k) => `<div class="mleaf" style="z-index: {{mL${k}Z}}; transform: {{mL${k}T}}; transition: {{mLTr${k}}}"><div class="mface {{mA${k}F}}" style="pointer-events: {{mL${k}F}}">${front}<span class="mveil" style="opacity: {{mL${k}FV}}"></span></div><div class="mface back {{mA${k}B}}" style="pointer-events: {{mL${k}B}}">${back}<span class="mveil" style="opacity: {{mL${k}BV}}"></span></div></div>`).reverse().join('\n')
const pages = `<span class="mbookshadow" style="opacity: {{mShOp}}"></span>
<div class="mbook" style="transform: {{mBookT}}; transition: {{mBookTr}}">
<div class="mbase {{mA7}}" style="position: absolute; left: ${W}px; top: 0; width: ${W}px; height: ${H}px; pointer-events: {{mBaseP}}">${P[13]}<span class="mveil" style="opacity: {{mBaseV}}"></span></div>
${leaves}
<span class="mgutter" style="opacity: {{mGutOp}}"></span>
</div>`

const phone = `<div class="ph" id="mPhone">
${parts.defs}
<sc-if value="{{mRoomOn}}" hint-placeholder-val="{{ true }}">
${room}
<sc-if value="{{mRoomHint}}" hint-placeholder-val="{{ false }}">
<span class="pulse" style="position: absolute; left: ${deskX - 16}px; top: ${deskY - 16}px; width: 32px; height: 32px; border-radius: 50%; border: 2px solid #FFE3A0; pointer-events: none"></span>
<div class="mhint" style="bottom: 40px">Masadaki ajandaya dokun</div>
<button onClick="{{mZoomIn}}" aria-label="Masadaki ajandaya yakınlaş" style="position: absolute; left: ${deskX - 70}px; top: ${deskY - 40}px; width: 140px; height: 80px; border: 0; background: transparent; cursor: pointer"></button>
</sc-if>
</sc-if>

<sc-if value="{{mBookOn}}" hint-placeholder-val="{{ false }}">
<div style="position: absolute; inset: 0; ${tableBg}"><span class="noise" style="opacity: .35"></span>${sprinkles}</div>
<div class="mtop">
<button onClick="{{mHome}}" aria-label="Odaya dön" class="mic">${x}</button>
<span style="${hand}; font-size: 24px; font-weight: 700; color: #FFE3A0">2026 özetin</span>
<button onClick="{{toggleMute}}" aria-label="{{muteLabel}}" aria-pressed="{{mutedStr}}" class="mic" style="visibility: {{muteVis}}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${volOn}<sc-if value="{{muted}}" hint-placeholder-val="{{ false }}"><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></sc-if><sc-if value="{{soundOn}}" hint-placeholder-val="{{ true }}"><path d="M16 9a5 5 0 0 1 0 6"/><path d="M19.364 18.364a9 9 0 0 0 0-12.728"/></sc-if></svg></button>
</div>
<div id="mStage" style="position: absolute; inset: 0; top: 56px; bottom: 120px; touch-action: pan-y">
${pages}
</div>
<div class="mcurls"><button onClick="{{mNext}}" class="curl curl-next" aria-label="Sayfayı çevir" style="visibility: {{mCurlN}}"></button><button onClick="{{mPrev}}" class="curl curl-prev" aria-label="Önceki sayfaya çevir" style="visibility: {{mCurlP}}"></button></div>
<div class="mhint" style="top: ${PGT + H + 14}px">{{mHint}}</div>
<div class="mnav">
<button onClick="{{mPrev}}" aria-label="Önceki sayfa" class="mnb" style="visibility: {{mPrevVis}}">${left}</button>
<div class="mprog"><span class="mspread"><i style="background: {{mSpL}}"></i><i style="background: {{mSpR}}"></i>{{mNumText}}</span><i><b style="width: {{mProg}}"></b></i></div>
<button onClick="{{mNext}}" aria-label="Sonraki sayfa" class="mnb" style="visibility: {{mNextVis}}">${right}</button>
</div>
</sc-if>

${parts.introOverlay}
</div>`

const chip = (label, fn) => `<button onClick="{{${fn}}}" aria-current="{{${fn}Cur}}" class="mchip" style="background: {{${fn}Bg}}; color: {{${fn}Fg}}">${label}</button>`
const chips = [['Açılış', 'jIntro'], ['Oda', 'jRoom'], ['Kapak', 'jCover'], ...Array.from({ length: 14 }, (_, i) => [`Sayfa ${i + 1}`, 'jP' + (i + 1)])]

const css = `
.ph{position:relative;width:${PW}px;height:${PH}px;border-radius:48px;overflow:hidden;background:#0D0A08;font-family:Onest,system-ui,sans-serif;color:#F4EDE2}
.mframe{padding:12px;border-radius:60px;background:linear-gradient(145deg,#2A2A2E,#0B0B0C);box-shadow:0 0 0 2px #3A3A40,0 30px 70px rgb(0 0 0 / .6)}
.mhint{position:absolute;left:50%;transform:translateX(-50%);max-width:340px;box-sizing:border-box;padding:9px 16px;border-radius:999px;background:rgb(20 14 10 / .7);backdrop-filter:blur(6px);font-size:14px;line-height:1.3;text-align:center;white-space:nowrap;pointer-events:none;z-index:20}
.mcover{position:absolute;width:${W}px;height:${H}px;padding:0;border:0;background:transparent;cursor:pointer;transform-origin:0 0;transform:scale(${SC});border-radius:5px 16px 16px 5px;box-shadow:0 24px 40px rgb(0 0 0 / .55)}
.mcover:focus-visible,.mic:focus-visible,.mnb:focus-visible,.mchip:focus-visible{outline:3px solid #FFE3A0;outline-offset:3px}
.mtop{position:absolute;left:0;right:0;top:0;height:56px;display:flex;align-items:center;justify-content:space-between;padding:6px 12px 0;box-sizing:border-box;z-index:20}
.mic{width:44px;height:44px;border-radius:50%;border:1px solid rgb(255 255 255 / .18);background:rgb(20 14 10 / .55);color:#F4EDE2;display:grid;place-items:center;cursor:pointer;padding:0}
.mbook{position:absolute;left:0;top:${PGT - 56}px;width:${W * 2}px;height:${H}px;perspective:2400px;transform-origin:0 0;transition:transform .55s cubic-bezier(.45,0,.3,1)}
.mleaf{position:absolute;left:${W}px;top:0;width:${W}px;height:${H}px;transform-origin:0 50%;transform-style:preserve-3d;transition:transform 1s cubic-bezier(.45,0,.3,1),z-index 0s linear .5s}
.mface{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.mface.back{transform:rotateY(180deg)}
/* Ekranda ve yanında olmayan sayfaların animasyonları durur: telefon boşuna boyamaz. */
.mface:not(.on) *,.mbase:not(.on) *{animation-play-state:paused!important}
/* Masaüstündeki gibi köşeden sayfa çevirme */
.mcurls{position:absolute;left:${PGL}px;top:${PGT}px;width:${W}px;height:0;z-index:15}
.mveil{position:absolute;inset:0;z-index:40;pointer-events:none;will-change:opacity;border-radius:3px 12px 12px 3px;background:linear-gradient(90deg,rgb(60 35 15 / .3),rgb(60 35 15 / .08) 30%,transparent 60%),#FBF6EC}
.back .mveil{border-radius:12px 3px 3px 12px;background:linear-gradient(270deg,rgb(60 35 15 / .3),rgb(60 35 15 / .08) 30%,transparent 60%),#FBF6EC}
.mslow{margin-top:20px;display:flex;align-items:center;gap:12px}
.mslow p{margin:0}
.mcoverbtn{position:absolute;inset:0;border:0;padding:0;background:transparent;cursor:pointer;border-radius:5px 16px 16px 5px}
.mcoverbtn:focus-visible{outline:3px solid #FFE3A0;outline-offset:3px}
.mgutter{position:absolute;left:${W - 26}px;top:0;width:52px;height:${H}px;z-index:60;pointer-events:none;background:linear-gradient(90deg,transparent,rgb(60 35 15 / .22) 40%,rgb(30 15 5 / .35) 50%,rgb(60 35 15 / .22) 60%,transparent);transition:opacity .4s ease}
.mbookshadow{position:absolute;left:${PGL + 10}px;width:${W - 20}px;top:${PGT + 30}px;height:${H - 20}px;border-radius:30px;background:rgb(0 0 0 / .55);filter:blur(18px);transition:opacity .3s ease;pointer-events:none}
.mspread{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}
.mspread i{display:inline-block;width:9px;height:13px;border-radius:2px;border:1.5px solid #E8C877}
.mspread i:nth-child(2){margin-right:6px}
.mpg{position:absolute;width:${W}px;height:${H}px;transform-origin:0 0;transform:scale(${SC});filter:drop-shadow(0 16px 24px rgb(0 0 0 / .45))}
.mpgin{position:absolute;inset:0;transform-origin:0 50%}
.mpg.in-next .mpgin{animation:mInN .55s cubic-bezier(.2,.7,.3,1);transform-origin:0 50%}
.mpg.in-prev .mpgin{animation:mInP .55s cubic-bezier(.2,.7,.3,1);transform-origin:100% 50%}
@keyframes mInN{from{transform:perspective(1400px) rotateY(-70deg);opacity:.2}}
@keyframes mInP{from{transform:perspective(1400px) rotateY(70deg);opacity:.2}}
.mnav{position:absolute;left:18px;right:18px;bottom:34px;display:flex;align-items:center;gap:14px;z-index:20}
.mnb{width:56px;height:56px;flex:none;border-radius:50%;border:0;background:#E8C877;color:#1A120C;display:grid;place-items:center;cursor:pointer;box-shadow:0 4px 0 #A8862E}
.mnb:active{transform:translateY(3px);box-shadow:0 1px 0 #A8862E}
.mprog{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:8px}
.mprog span{font-size:14px;font-weight:700;color:#FFF1D6}
.mprog i{display:block;width:100%;height:6px;border-radius:6px;background:rgb(255 255 255 / .18);overflow:hidden}
.mprog b{display:block;height:100%;border-radius:6px;background:#E8C877;transition:width .4s ease}
.ph .tkwrap{width:336px;margin:-300px 0 0 -168px}
.ph .tk{flex-direction:column;transform:rotate(-1.5deg)}
.ph .tkmain{border-radius:18px 18px 0 0;padding:28px 22px 22px 26px}
.ph .tkover{font-size:10px;letter-spacing:.14em}
.ph .tkyear{font-size:86px}
.ph .tkdone{font-size:34px}
.ph .tktext{font-size:13.5px}
.ph .tkbtns{flex-direction:column;align-items:stretch;gap:4px;margin-top:16px}
.ph .tkgo{justify-content:center}
.ph .tklater{height:44px}
.ph .tksound{justify-content:center}
.ph .tkwhere{flex-direction:column}
.ph .tkstub{width:auto;height:62px;border-left:0;border-top:3px dashed #FFF7E6;border-radius:0 0 18px 18px}
.ph .tkhole.t{left:-12px;top:-13px}
.ph .tkhole.b{left:auto;right:-12px;top:-13px;bottom:auto}
.ph .tkstubin{writing-mode:horizontal-tb}
.ph .tk>span:nth-child(2){left:226px !important}
.ph .tk>svg:last-child{left:290px !important;bottom:70px !important}
.ph .cf{display:none}
.ph .fw:nth-child(2){left:70px !important;top:96px !important}
.ph .fw:nth-child(3){left:330px !important;top:70px !important}
.ph .fw:nth-child(4){left:320px !important;top:780px !important}
.ph .fw:nth-child(5){left:60px !important;top:770px !important}
.ph .fw:nth-child(6){left:200px !important;top:30px !important}
.mboard{width:1280px;min-height:940px;box-sizing:border-box;padding:36px 40px;background:#15110E;color:#F4EDE2;font-family:Onest,system-ui,sans-serif;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:44px;align-items:start}
.minfo h1{margin:0;font:700 28px/1.15 Onest,sans-serif}
.minfo p{margin:10px 0 0;font-size:14px;line-height:1.55;color:#C9BBA8}
.minfo ul{margin:18px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px}
.minfo li{padding:12px 14px;border-radius:14px;background:rgb(255 255 255 / .06);font-size:13.5px;line-height:1.5;color:#E9DFD0}
.minfo li b{display:block;color:#FFE3A0;font-size:14px;margin-bottom:2px}
.mjump h2{margin:0 0 12px;font:700 16px/1.2 Onest,sans-serif}
.mjump div{display:flex;flex-wrap:wrap;gap:8px}
.mchip{height:40px;padding:0 14px;border:0;border-radius:999px;font:600 14px/1 Onest,sans-serif;cursor:pointer}
.mjump p{margin:16px 0 0;font-size:13px;line-height:1.5;color:#A8957E}
@media (prefers-reduced-motion: reduce){.mpg .mpgin{animation:none !important}}`

const info = `<div class="minfo">
<h1>Telefonda yılın özeti</h1>
<p>Ekran 390×844, yani orta boy bir telefonun gerçek ölçüsü. Sayfalar, kapak ve oda masaüstündekilerin aynısı; hepsi burada da çalışır.</p>
<ul>
<li><b>Açık kitap, tek sayfa</b>Ajanda telefonda da yan yana iki sayfalık açık bir kitap. Ekran bir seferde tek sayfayı gösterir, kenarda yandaki sayfanın şeridi görünür.</li>
<li><b>Sayfa çevirme</b>Kamera hep yakında kalır. Sol sayfadayken ileri dersen yana, sağ sayfaya geçer. Sağ sayfadan ileri dersen yaprak sırtına doğru kalkar, öbür yüzü yeni sol sayfanın üstüne iner. Dönerken alttaki sayfa boş kâğıt görünür, iki sayfa birbirine karışmaz.</li>
<li><b>Telefona özel dikey oda</b>Odadaki her şey telefona göre yeniden dizildi: sol üstte perdeli pencere, ortada çelenk ve şömine, sağda ağaç, en önde masa ve ajanda. Açılışta kamera tepeden başlar, Odaya gir deyince masaya iner.</li>
<li><b>Açılış bileti dikey</b>Koçan biletin altına iner, butonlar alt alta dizilir.</li>
<li><b>Aynı kalanlar</b>Müzik "Odaya gir" ile başlar, ses butonu üstte durur. Kutular, zarflar, test, kazıma, fener, kart ve sticker aynı çalışır.</li>
</ul>
</div>`
const jump = `<div class="mjump"><h2>Ekrana git</h2><div>${chips.map(([l, f]) => chip(l, f)).join('')}</div><div class="mslow"><button onClick="{{mSlowT}}" aria-pressed="{{mSlowP}}" class="mchip" style="background: {{mSlowBg}}; color: {{mSlowFg}}">Yavaş çekim</button><p>Sayfa çevirmeyi 4 kat yavaş oynatır, kontrol için.</p></div>
<p>Telefonda önce açılış bileti çıkar. "Odaya gir" dedikten sonra masadaki ajandaya dokunarak kapağa, kapağa dokunarak sayfalara geçersin.</p></div>`

const hints = ['', '', '', '', 'Kutulara dokun, o ayın bitirdikleri çıksın', 'Kutulara dokun, o ayın bitirdikleri çıksın', 'Zarflara dokun, kazananlar açıklansın', '', 'Ekrandaki soruları cevapla', 'Kartı parmağınla kazı', 'Bir dilek seç ve feneri uçur', 'Kartını yaz ve indir', "Sticker'ına dokun, soyup yapıştır", 'Özetini indir ya da baştan başla']

const js = `${baseJs}
class Component extends Base {
  constructor(p) {
    super(p);
    Object.assign(this.state, { mScr: 'room', mPage: 0, mZoom: false, mFl: null, mSlow: false });
  }
  cardTick() { super.cardTick(); this.swipeTick(); }
  // Parmakla kaydırma: kazıma kartı, yazı alanları ve butonlar hariç
  swipeTick() {
    const st = document.getElementById('mStage');
    if (!st || st === this._swEl) return;
    this._swEl = st;
    let sx = null, sy = 0;
    st.addEventListener('pointerdown', e => { if (e.target.closest('canvas, input, textarea, button, a')) { sx = null; return; } sx = e.clientX; sy = e.clientY; });
    st.addEventListener('pointercancel', () => { sx = null; });
    st.addEventListener('pointerup', e => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dy) < 90) this.mGo(dx < 0 ? 1 : -1);
    });
  }
  mGo(d) {
    if (this._busy) return;
    const p = this.state.mPage, n = p + d;
    if (n < 0 || n > 14) return;
    // aynı açık sayfada sol ↔ sağ: kamera yana geçer
    if ((p % 2 === 1 && n === p + 1) || (p % 2 === 0 && p > 0 && n === p - 1)) { this.setState({ mPage: n, openMonth: -1 }); return; }
    // yaprak çevirme, kamera hep yakın: 1) yaprak sırtına doğru kalkar, altı boş kâğıt
    // 2) yaprak dik durduğu an kamera öbür sayfaya geçer (iki görüntü de boş kâğıt, fark edilmez) 3) yaprak yeni sayfanın üstüne iner
    const k = d > 0 ? (p === 0 ? 0 : p / 2) : (p - 1) / 2;
    const D = this.state.mSlow ? 1700 : 430;
    this._busy = true;
    this.setState({ mFl: { k, fwd: d > 0, ph: 1 }, openMonth: -1 });
    setTimeout(() => {
      this.setState({ mFl: { k, fwd: d > 0, ph: 2 }, mPage: n });
      setTimeout(() => { this.setState({ mFl: null }); this._busy = false; }, D + 60);
    }, D);
  }
  renderVals() {
    const v = super.renderVals(), s = this.state;
    const introUp = s.intro !== 'off', scr = s.mScr, pg = s.mPage;
    const HINTS = ${JSON.stringify(hints)};
    // f: dönmüş yaprak sayısı; tek sayfalar solda, çift sayfalar sağda
    const f = pg === 0 ? 0 : Math.ceil(pg / 2), onLeft = pg % 2 === 1;
    const book = !introUp && scr === 'book';
    const out = {
      mRoomOn: introUp || scr === 'room', mBookOn: book,
      mRoomHint: !introUp && scr === 'room' && !s.mZoom,
      mRoomT: s.mZoom ? 'scale(3.4)' : 'none',
      mCamT: introUp && s.intro !== 'leaving' ? 'scale(1.3)' : 'none',
      mRoomF: introUp && s.intro !== 'leaving' ? 'brightness(.55) blur(1.5px) saturate(.95)' : s.mZoom ? 'blur(4px) brightness(.6)' : 'none',
      mZoomIn: () => { this.startMusic(); this.setState({ mZoom: true }); setTimeout(() => this.setState({ mScr: 'book', mPage: 0, mZoom: false }), 1150); },
      mOpen: () => this.mGo(1),
      mHome: () => this.setState({ mScr: 'room' }),
      mPrev: () => this.mGo(-1), mNext: () => this.mGo(1),
      mPrevVis: pg > 0 ? 'visible' : 'hidden', mNextVis: pg < 14 ? 'visible' : 'hidden',
      // köşe yalnızca gerçek yaprak çevirmede: sağ sayfanın sağında ileri, sol sayfanın solunda geri; kapakta köşe yok
      mCurlN: pg > 0 && !onLeft && pg < 14 ? 'visible' : 'hidden', mCurlP: onLeft ? 'visible' : 'hidden',
      mA7: pg >= 13 ? 'on' : '',
      mBookT: 'translate(' + (onLeft ? ${PGL} : ${PGL - W}) + 'px, 0px)',
      mBookTr: s.mFl ? 'none' : 'transform ' + (s.mSlow ? '2.2s' : '.55s') + ' cubic-bezier(.45,0,.3,1)',
      mShOp: 1,
      mSlowT: () => this.setState({ mSlow: !s.mSlow }), mSlowP: s.mSlow ? 'true' : 'false',
      mSlowBg: s.mSlow ? '#E8C877' : 'rgb(255 255 255 / .08)', mSlowFg: s.mSlow ? '#1A120C' : '#F4EDE2',
      mGutOp: f > 0 && f < 7 ? 1 : 0,
      mBaseP: f === 7 ? 'auto' : 'none',
      mBaseV: s.mFl && s.mFl.k === 6 ? 1 : 0,
      mSpL: pg > 0 && onLeft ? '#E8C877' : 'transparent', mSpR: pg > 0 && !onLeft ? '#E8C877' : 'transparent',
      mNumText: pg === 0 ? 'Kapak' : 'Sayfa ' + pg + ' / 14', mProg: Math.round(pg / 14 * 100) + '%',
      mHint: pg === 0 ? 'Açmak için ajandaya dokun' : HINTS[pg - 1] || (onLeft ? 'Yan sayfaya geçmek için sola kaydır' : 'Çevirmek için kaydır ya da köşeye dokun'),
      restart: () => this.setState({ mScr: 'room', mPage: 0, mZoom: false, mFl: null, openMonth: -1, sumMsg: '' })
    };
    const F = s.mFl, Dp = s.mSlow ? '1.7s' : '.43s';
    for (let k = 0; k <= 6; k++) {
      out['mA' + k + 'F'] = Math.abs(2 * k - pg) <= 1 ? 'on' : '';
      out['mA' + k + 'B'] = Math.abs(2 * k + 1 - pg) <= 1 ? 'on' : '';
      const fl = k < f, turning = F && F.k === k;
      out['mL' + k + 'T'] = turning && F.ph === 1 ? 'rotateY(-90deg)' : fl ? 'rotateY(-180deg)' : 'none';
      out['mL' + k + 'Z'] = turning ? 50 : fl ? 30 + k : 20 - k;
      out['mLTr' + k] = turning ? 'transform ' + Dp + (F.ph === 1 ? ' cubic-bezier(.55,0,.85,.45)' : ' cubic-bezier(.15,.55,.45,1)') : 'none';
      // dönen yaprağın altında kalan sayfa boş kâğıt görünür, iki sayfa birbirine karışmaz
      const underR = F && k === F.k + 1, underL = F && F.k >= 1 && k === F.k - 1;
      out['mL' + k + 'FV'] = underR ? 1 : 0;
      out['mL' + k + 'BV'] = underL ? 1 : 0;
      out['mL' + k + 'F'] = book && !fl && k === f ? 'auto' : 'none';
      out['mL' + k + 'B'] = book && fl && k === f - 1 ? 'auto' : 'none';
    }
    const cur = !introUp ? (scr === 'book' ? (pg ? 'jP' + pg : 'jCover') : 'jRoom') : 'jIntro';
    const jumps = { jIntro: () => this.setState({ intro: 'on', mScr: 'room', mZoom: false }), jRoom: () => { this.startMusic(); this.setState({ intro: 'off', mScr: 'room', mZoom: false }); }, jCover: () => { this.startMusic(); this.setState({ intro: 'off', mScr: 'book', mPage: 0 }); } };
    for (let i = 1; i <= 14; i++) jumps['jP' + i] = () => { this.startMusic(); this.setState({ intro: 'off', mScr: 'book', mPage: i, openMonth: -1 }); };
    Object.keys(jumps).forEach(k => { out[k] = jumps[k]; out[k + 'Cur'] = k === cur ? 'step' : 'false'; out[k + 'Bg'] = k === cur ? '#E8C877' : 'rgb(255 255 255 / .08)'; out[k + 'Fg'] = k === cur ? '#1A120C' : '#F4EDE2'; });
    return Object.assign(v, out);
  }
}`

const html = `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<title>Yılın özeti — telefon görünümü</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>${helmet.replace('</style>', css + '</style>')}</helmet>
<div class="mboard">
${info}
<div class="mframe"><!--site-->${phone}<!--/site--></div>
${jump}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":1280,"height":940}}'>
${js}
</script>
</body>
</html>
`
fs.writeFileSync(path.join(__dirname, 'out', 'YilOzetiMobil.dc.html'), html)
console.log('ok', Math.round(html.length / 1024) + ' KB')
