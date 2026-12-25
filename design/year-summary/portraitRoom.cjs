// Telefona özel dikey oda (600×1300 birim → 390×844): masaüstü odasının parçaları yeniden dizilir.
// Sol üstte perdeli pencere, ortada çelenk ve şömine, sağda tam boy ağaç, en önde masa ve ajanda.
module.exports = (s, L = {}) => {
  const cut = (a, b) => { const i = s.indexOf(a), j = b ? s.indexOf(b) : s.length; if (i < 0 || j < 0) throw new Error('bölüm yok: ' + a); return s.slice(i, j) }
  const open = s.indexOf('>') + 1
  const WALL0 = '<rect width="1200" height="470" fill="url(#wall)"/>'
  const defs = s.slice(open, s.indexOf(WALL0))
  const wallPart = cut(WALL0, '<!-- pencere -->')
  const floorAt = wallPart.indexOf('<rect y="470" width="1200" height="230" fill="url(#floor)"/>')
  const planks = wallPart.slice(floorAt + '<rect y="470" width="1200" height="230" fill="url(#floor)"/>'.length)
  const win = cut('<!-- pencere -->', '<!-- çelenk -->')
  const wreath = cut('<!-- çelenk -->', '<!-- şömine -->')
  const fire = cut('<!-- şömine -->', '<!-- halı -->')
  const rug = cut('<!-- halı -->', '<!-- ağaç -->')
  const tree = cut('<!-- ağaç -->', '<!-- masa -->')
  const desk = cut('<!-- masa -->', '<rect class="fireglow"')
  const tail = cut('<rect class="fireglow"', '</svg>')
  const PW = 600, PH = 1300, FL = 800
  const g = (t, c) => `<g transform="${t}">${c}</g>`
  // yerleşim (birim): şömine 0.8 ölçekte merkez x 230, zemine oturur; ağaç 1.2 ölçekte sağda; masa 1.35 ölçekte önde
  const P = Object.assign({ fireS: .8, fireX: 230, treeS: 1.2, treeX: 470, treeY: 890, deskS: 1.6, deskX: 290, deskY: 1150, winS: .84, winX: 8, winY: 26, rugX: 300, rugY: 1010, rugS: .95 }, L)
  const fireT = `translate(${P.fireX - 500 * P.fireS} ${FL - 470 * P.fireS}) scale(${P.fireS})`
  const treeT = `translate(${P.treeX - 1000 * P.treeS} ${P.treeY - 560 * P.treeS}) scale(${P.treeS})`
  const deskT = `translate(${P.deskX - 520 * P.deskS} ${P.deskY - 600 * P.deskS}) scale(${P.deskS})`
  const rugT = `translate(${P.rugX - 560 * P.rugS} ${P.rugY - 626 * P.rugS}) scale(${P.rugS})`
  const panels = Array.from({ length: 4 }, (_, i) => { const x = 14 + i * 150; return `<rect x="${x}" y="${FL - 94}" width="122" height="74" rx="3" fill="#000" fill-opacity=".08"/><path d="M${x} ${FL - 20} V${FL - 94} H${x + 122}" stroke="#000" stroke-opacity=".35" stroke-width="2" fill="none"/><path d="M${x + 122} ${FL - 94} V${FL - 20} H${x}" stroke="#C48A58" stroke-opacity=".35" stroke-width="2" fill="none"/>` }).join('')
  const wall = `<rect width="${PW}" height="${FL}" fill="url(#wall)"/>
<rect width="${PW}" height="${FL - 110}" fill="url(#damask)"/><rect width="${PW}" height="${FL - 110}" fill="url(#wallShade)"/>
<rect width="${PW}" height="22" fill="#E9DDC9"/><rect y="22" width="${PW}" height="6" fill="#B8A98F"/><rect y="28" width="${PW}" height="10" fill="#000" fill-opacity=".25" filter="url(#blur4)"/>
<rect y="${FL - 110}" width="${PW}" height="110" fill="url(#wains)"/>${panels}
<rect y="${FL - 116}" width="${PW}" height="10" fill="#7A5238"/><rect y="${FL - 116}" width="${PW}" height="2" fill="#C48A58" fill-opacity=".6"/>
<rect y="${FL - 12}" width="${PW}" height="12" fill="#2E1D12"/>
<rect y="${FL}" width="${PW}" height="${PH - FL}" fill="url(#floor)"/>
${g(`translate(-300 ${FL}) scale(1 ${((PH - FL) / 230).toFixed(3)}) translate(0 -470)`, planks)}`
  const svg = `<svg viewBox="0 0 ${PW} ${PH}" width="390" height="844" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="display: block">${defs}
${wall}
${g(`translate(${P.winX} ${P.winY}) scale(${P.winS})`, win)}
${g(fireT, wreath)}
${g(fireT, fire)}
${g(rugT, rug)}
${g(treeT, tree)}
${g(deskT, desk)}
${g(`scale(${PW / 1200} ${PH / 700})`, tail)}
</svg>`
  // masadaki ajandanın telefondaki yeri (px)
  const k = 390 / PW, px = (515 - 520) * P.deskS + P.deskX, py = (528 - 600) * P.deskS + P.deskY
  return { svg, deskPx: Math.round(px * k), deskPy: Math.round(py * k) }
}
