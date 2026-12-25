// Tasarım tuvalindeki iki panoyu (masaüstü oda + telefon) üretir ve site için src/yearSummary/generated/ altına yazar.
// Çalıştırma: node design/year-summary/build-site.cjs
// Sitede yalnızca <!--site--> … <!--/site--> arasındaki sahne kullanılır; tuvaldeki açıklamalar ve "Ekrana git" düğmeleri girmez.
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')

const here = __dirname
for (const script of ['gen7.cjs', 'gen-mobile.cjs']) execFileSync(process.execPath, [path.join(here, script)], { stdio: 'inherit' })

const target = path.join(here, '..', '..', 'src', 'yearSummary', 'generated')
fs.mkdirSync(target, { recursive: true })

function split(file) {
  const src = fs.readFileSync(path.join(here, 'out', file), 'utf8')
  const helmet = src.match(/<helmet>([\s\S]*?)<\/helmet>/)[1]
  const css = [...helmet.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n')
  const a = src.indexOf('<!--site-->'), b = src.indexOf('<!--/site-->')
  if (a < 0 || b < a) throw new Error(file + ': site işaretleri bulunamadı')
  const html = src.slice(a + '<!--site-->'.length, b)
  const open = (html.match(/<div[\s>]/g) || []).length, close = (html.match(/<\/div>/g) || []).length
  if (open !== close) throw new Error(`${file}: sahnede açılan ve kapanan div sayısı tutmuyor (${open}/${close})`)
  const js = src.match(/data-dc-script[^>]*>([\s\S]*?)<\/script>/)[1]
  return { css, html, js }
}

const header = `// Bu dosya üretilmiştir, elle değiştirme: design/year-summary/build-site.cjs
/* eslint-disable */
`
for (const [file, name] of [['YilOzetiOda.dc.html', 'desktop'], ['YilOzetiMobil.dc.html', 'mobile']]) {
  let { css, html, js } = split(file)
  // Sitede Onest, "Onest Variable" adıyla yüklü (npm: @fontsource-variable/onest).
  // Betikte ad bir JS dizesinin içinde durur; tırnaklar kaçışlı yazılır.
  const onest = (text, q) => text.replace(/\bOnest\b(?! Variable)/g, `${q}Onest Variable${q}`)
  css = onest(css, "'"); html = onest(html, "'"); js = onest(js, "\\'")
  const out = `${header}export const css = ${JSON.stringify(css)}
export const html = ${JSON.stringify(html)}
export function createLogic(DCLogic, document) {
${js}
return Component
}
`
  fs.writeFileSync(path.join(target, name + '.js'), out)
  console.log(name, Math.round(out.length / 1024) + ' KB')
}
