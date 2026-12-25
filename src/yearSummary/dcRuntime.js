// Yılın özeti tasarım tuvalinde (design/year-summary) üretilen şablonu sitede çalıştırır.
// Şablon dili küçük: {{a.b}} delikleri (öznitelik ve metin), onClick="{{fn}}", <sc-if value> ve <sc-for list as>.
// Sayfa bir kez kurulur; her durum değişiminde yalnızca değişen öznitelik ve metinler güncellenir, böylece
// CSS geçişleri (sayfa çevirme, zarf açılması) kesilmez.

const HOLE = /\{\{\s*([^}]+?)\s*\}\}/g
const get = (scope, path) => path.split('.').reduce((value, key) => value == null ? value : value[key], scope)
const fill = (text, scope) => text.replace(HOLE, (_, path) => { const v = get(scope, path); return v == null || typeof v === 'function' ? '' : String(v) })

export class DCLogic {
  constructor(props) { this.props = props; this.state = {} }
  setState(patch) {
    Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch)
    this._render?.()
  }
}

// Bir şablon parçasını (DocumentFragment) bağlar: dönen block.update(scope) delikleri doldurur.
function bind(fragment) {
  const bindings = []
  const walk = node => {
    if (node.nodeType === 3) {
      if (node.data.includes('{{')) { const tpl = node.data; bindings.push(scope => { const v = fill(tpl, scope); if (node.data !== v) node.data = v }) }
      return
    }
    if (node.nodeType !== 1) return
    const tag = node.localName
    if (tag === 'sc-if' || tag === 'sc-for') {
      // İç parça şablonun etkisiz belgesinde kalır; canlı belgeye geçseydi doldurulmamış src="{{…}}" adresleri istenirdi.
      const anchor = document.createComment(tag), inner = node.ownerDocument.createDocumentFragment()
      while (node.firstChild) inner.appendChild(node.firstChild)
      node.replaceWith(anchor)
      if (tag === 'sc-if') {
        const expr = (node.getAttribute('value') || '').replace(HOLE, '$1').trim()
        let block = null
        bindings.push(scope => {
          const on = Boolean(get(scope, expr))
          if (on && !block) { block = instantiate(inner); anchor.after(block.fragment) }
          if (!on && block) { block.remove(); block = null }
          if (block) block.update(scope)
        })
      } else {
        const list = (node.getAttribute('list') || '').replace(HOLE, '$1').trim(), as = node.getAttribute('as') || 'item'
        const blocks = []
        bindings.push(scope => {
          const items = get(scope, list) || []
          while (blocks.length > items.length) blocks.pop().remove()
          while (blocks.length < items.length) {
            const block = instantiate(inner), last = blocks.at(-1)
            ;(last ? last.end : anchor).after(block.fragment); blocks.push(block)
          }
          blocks.forEach((block, i) => block.update({ ...scope, [as]: items[i] }))
        })
      }
      return
    }
    for (const attr of [...node.attributes]) {
      if (!attr.value.includes('{{')) continue
      const name = attr.name, tpl = attr.value
      if (/^on[a-z]+$/i.test(name)) {
        const path = tpl.replace(HOLE, '$1').trim(), event = name.slice(2).toLowerCase()
        node.removeAttribute(name)
        let current = null
        node.addEventListener(event, e => { if (typeof current === 'function') current(e) })
        bindings.push(scope => { current = get(scope, path) })
      } else if (name === 'hint-placeholder-val' || name === 'hint-placeholder-count') node.removeAttribute(name)
      else {
        node.setAttribute(name, '')
        bindings.push(scope => { const v = fill(tpl, scope); if (node.getAttribute(name) !== v) node.setAttribute(name, v) })
      }
    }
    for (const child of [...node.childNodes]) walk(child)
  }
  for (const child of [...fragment.childNodes]) walk(child)
  return bindings
}

// Her blok iki boş yorumla çevrilir; iç içe sc-if/sc-for düğümleri hep bu ikisinin arasında kalır, silme kolaylaşır.
function instantiate(source) {
  const fragment = source.cloneNode(true)
  const bindings = bind(fragment)
  const start = document.createComment(''), end = document.createComment('')
  fragment.prepend(start); fragment.append(end)
  return {
    fragment, end,
    update: scope => bindings.forEach(b => b(scope)),
    remove() { for (let n = start; n;) { const next = n.nextSibling; n.remove(); if (n === end) break; n = next } },
  }
}

/** Şablonu root içine kurar. logic: DCLogic türevi; renderVals() delik değerlerini verir. Dönen fonksiyon sökme içindir. */
export function mountTemplate(root, html, logic, afterRender) {
  const tpl = document.createElement('template')
  tpl.innerHTML = html
  const block = instantiate(tpl.content)
  root.appendChild(block.fragment)
  let queued = false, alive = true
  const render = () => { if (alive) { block.update(logic.renderVals()); afterRender?.() } }
  logic._render = () => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; render() }) }
  render()
  return () => { alive = false; logic._render = null; block.remove() }
}
