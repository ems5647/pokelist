// Dev-only "where is this in the code?" picker. Loaded from main.jsx only when running `npm run dev`,
// so it never ships in the built site.
//
//   Hold Alt and hover  → outlines the element and shows its file:line
//   Alt + click         → pins a panel with the JSX location, the component it's in,
//                         and the CSS rules that style it, each with an "Open" button (opens VS Code)
//                         plus, when the visible text isn't written in that JSX line (it arrives
//                         through a variable), the source lines where that text is actually written
//   Esc                 → closes the panel
import stylesRaw from '../styles.css?raw'

const ROOT = '/src/'
const rel = (file) => {
  const f = file.replace(/\\/g, '/')
  const i = f.indexOf(ROOT)
  return i >= 0 ? f.slice(i + 1) : f
}

function fiberOf(el) {
  for (let n = el; n; n = n.parentElement) {
    const k = Object.keys(n).find((key) => key.startsWith('__reactFiber'))
    if (k) return n[k]
  }
  return null
}

// In dev, plugin-react's hot-reload preamble is added before JSX line numbers are recorded, so they
// run high by a fixed amount per file (~19 lines). Work out each file's offset once: collect every
// element from that file currently on the page and pick the offset where "<Name" sits at the
// recorded column on the most lines.
const rawCache = {}
const rawSource = (file) =>
  (rawCache[file] ||= import(/* @vite-ignore */ `/${file}?raw`).then((m) => m.default.split(/\r?\n/)).catch(() => null))
const offsets = {}

function sourcesInTree(file) {
  const rootEl = document.getElementById('root')
  const key = Object.keys(rootEl).find((k) => k.startsWith('__reactContainer'))
  const out = []
  const container = key && rootEl[key]
  const stack = container ? [container.stateNode?.current || container] : [] // the live tree, not a stale copy
  while (stack.length && out.length < 400) {
    const f = stack.pop()
    if (!f) continue
    const src = f._debugSource
    if (src && rel(src.fileName) === file) {
      const name = typeof f.type === 'string' ? f.type : f.type?.displayName || f.type?.name
      if (name) out.push({ line: src.lineNumber, col: src.columnNumber, name })
    }
    if (f.sibling) stack.push(f.sibling)
    if (f.child) stack.push(f.child)
  }
  return out
}

function offsetFor(file) {
  return (offsets[file] ||= rawSource(file).then((lines) => {
    if (!lines) return 0
    const samples = sourcesInTree(file)
    let best = 0
    let bestScore = -1
    for (let k = 0; k <= 40; k++) {
      let score = 0
      for (const s of samples) if ((lines[s.line - k - 1] || '').slice(s.col - 1).startsWith(`<${s.name}`)) score++
      if (score > bestScore) (best = k), (bestScore = score)
    }
    return best
  }))
}

let pending = []
const fixedOffset = {}
function fixLine(loc) {
  if (loc.file in fixedOffset) return loc.line - fixedOffset[loc.file]
  pending.push(offsetFor(loc.file).then((k) => (fixedOffset[loc.file] = k)))
  return loc.line
}
/** sourceOf, after each file's offset is known so line numbers are exact. */
async function sourceOfFixed(el) {
  pending = []
  sourceOf(el)
  await Promise.all(pending)
  return sourceOf(el)
}

/** The element's own JSX line, plus the nearest component that rendered it. */
function sourceOf(el) {
  let f = fiberOf(el)
  let own = null
  let component = null
  while (f) {
    if (f._debugSource) {
      const loc = { file: rel(f._debugSource.fileName), line: f._debugSource.lineNumber, col: f._debugSource.columnNumber }
      const name = typeof f.type === 'string' ? f.type : f.type?.displayName || f.type?.name || 'Component'
      if (!own) {
        own = { ...loc, tag: name, line: fixLine(loc) }
      } else if (typeof f.type === 'function') {
        component = { ...loc, name, line: fixLine(loc) }
        if (own) break
      }
    }
    f = f.return
  }
  return { own, component }
}

// Rules in styles.css whose selector really matches this element (ignoring :hover-style states),
// skipping the global reset lines that match everything.
const cssLines = stylesRaw.split('\n')
const matchesLoosely = (el, sel) => {
  const bare = sel.replace(/::?[\w-]+(\([^)]*\))?/g, '').trim()
  if (!bare || bare === '*') return false
  try {
    return el.matches(bare)
  } catch {
    return false
  }
}
function cssFor(el) {
  const hits = []
  let depth = 0
  cssLines.forEach((text, i) => {
    const t = text.trim()
    if (t.startsWith('@media') || t.startsWith('@supports')) return void depth++
    if (!text.includes('{') || t.startsWith('/*') || t.startsWith('@') || t.startsWith(':root')) return
    const selector = text.slice(0, text.indexOf('{')).trim()
    if (/^\[class\]|^\*|^html|^body/.test(selector)) return
    const parts = selector.split(',').map((x) => x.trim())
    if (parts.some((p) => matchesLoosely(el, p))) hits.push({ file: 'src/styles.css', line: i + 1, selector })
  })
  return hits.slice(0, 10)
}

// ---------- where does the visible text come from? ----------
// Every source file, loaded only when needed (raw text, for searching)
const sourceFiles = import.meta.glob(['/src/**/*.{js,jsx}', '!/src/dev/**'], { query: '?raw', import: 'default' })
let allSources = null
const loadSources = () =>
  (allSources ||= Promise.all(
    Object.entries(sourceFiles).map(async ([path, load]) => [path.slice(1), (await load()).split(/\r?\n/)]),
  ))

/** The text pieces React rendered into this element (one per text node), worth searching for. */
function textPieces(el) {
  const out = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  for (let n = walker.nextNode(); n && out.length < 6; n = walker.nextNode()) {
    const t = n.nodeValue.trim().replace(/\s+/g, ' ')
    if (t.length >= 2 && /\p{L}/u.test(t) && !out.includes(t)) out.push(t)
  }
  return out
}

/**
 * For text that isn't written near the element's JSX line (it came in through a variable), find the
 * source lines where it is written. Quoted strings and JSX text rank first.
 */
async function textOrigins(el, own) {
  const pieces = textPieces(el)
  if (!pieces.length) return []
  const files = await loadSources()
  const ownLines = own ? files.find(([f]) => f === own.file)?.[1] || [] : []
  const nearOwn = ownLines.slice(Math.max(0, own?.line - 3), (own?.line || 0) + 12).join('\n')
  const hits = []
  for (const piece of pieces) {
    if (nearOwn.includes(piece)) continue // written right there in the markup: nothing to trace
    const esc = piece.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const strong = new RegExp(`['"\`>]\\s*${esc}\\s*['"\`<]`)
    const found = []
    for (const [file, lines] of files) {
      lines.forEach((line, i) => {
        if (line.includes(piece) && !/^\s*(import|export \* from)\b/.test(line)) found.push({ file, line: i + 1, piece, score: strong.test(line) ? 2 : 1 })
      })
    }
    found.sort((a, b) => b.score - a.score)
    hits.push(...found.slice(0, 3))
    if (!found.length) hits.push({ piece, missing: true })
  }
  return hits.slice(0, 8)
}

const open = (file, line) => fetch(`/__open-in-editor?file=${encodeURIComponent(`${file}:${line}`)}`)

// ---------- UI ----------
const css = `
.sp-box { position: fixed; pointer-events: none; z-index: 99998; outline: 2px dashed #c93d6e; outline-offset: 1px; background: rgba(242,181,212,.18); }
.sp-tag { position: fixed; z-index: 99999; pointer-events: none; background: #5a3a5c; color: #fffafd; font: 12px/1.3 ui-monospace, Consolas, monospace; padding: 3px 6px; white-space: nowrap; }
.sp-panel { position: fixed; z-index: 99999; right: 12px; bottom: 12px; width: min(440px, calc(100vw - 24px)); max-height: 60vh; overflow: auto;
  background: #fffafd; color: #5a3a5c; border: 3px solid #5a3a5c; box-shadow: 4px 4px 0 #d9739f; font: 13px/1.45 ui-monospace, Consolas, monospace; }
.sp-panel header { display: flex; justify-content: space-between; align-items: center; background: #b8507f; color: #fffafd; padding: 4px 8px; }
.sp-panel header button { background: none; border: 0; color: inherit; font: inherit; cursor: pointer; font-size: 16px; }
.sp-panel section { padding: 6px 8px; border-top: 1px dotted #e3b6cf; }
.sp-panel h4 { margin: 0 0 3px; font: inherit; font-weight: 700; color: #7d5a7b; text-transform: uppercase; font-size: 11px; letter-spacing: .05em; }
.sp-row { display: flex; gap: 6px; align-items: baseline; justify-content: space-between; padding: 2px 0; }
.sp-row code { overflow-wrap: anywhere; }
.sp-row small { color: #7d5a7b; }
.sp-row button { flex-shrink: 0; background: #f2b5d4; border: 2px solid #5a3a5c; color: #5a3a5c; font: inherit; font-size: 11px; padding: 0 6px; cursor: pointer; }
.sp-text { color: #7d5a7b; font-style: italic; overflow-wrap: anywhere; }
.sp-hint { color: #7d5a7b; font-size: 11px; }
`
const style = Object.assign(document.createElement('style'), { textContent: css })
document.head.appendChild(style)
const box = Object.assign(document.createElement('div'), { className: 'sp-box' })
const tag = Object.assign(document.createElement('div'), { className: 'sp-tag' })
let panel = null
let hovered = null

function hide() {
  box.remove()
  tag.remove()
  hovered = null
}

function label(el, { own } = sourceOf(el)) {
  const cls = [...el.classList].slice(0, 2).map((c) => '.' + c).join('')
  return `${own ? `${own.file.replace('src/', '')}:${own.line}` : '(no source)'}  ${el.tagName.toLowerCase()}${cls}`
}

function show(el) {
  hovered = el
  const r = el.getBoundingClientRect()
  Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' })
  tag.textContent = label(el)
  document.body.append(box, tag)
  sourceOfFixed(el).then((src) => hovered === el && (tag.textContent = label(el, src)))
  const tw = tag.offsetWidth
  Object.assign(tag.style, {
    left: Math.max(4, Math.min(r.left, innerWidth - tw - 4)) + 'px',
    top: (r.top > 24 ? r.top - 22 : r.bottom + 4) + 'px',
  })
}

function row(file, line, note) {
  const div = document.createElement('div')
  div.className = 'sp-row'
  const code = document.createElement('code')
  code.textContent = `${file}:${line}`
  const left = document.createElement('span')
  left.append(code)
  if (note) left.append(Object.assign(document.createElement('small'), { textContent: '  ' + note }))
  const btn = Object.assign(document.createElement('button'), { textContent: 'Open', title: 'Open in VS Code' })
  btn.onclick = () => open(file, line)
  div.append(left, btn)
  return div
}

function section(title, ...children) {
  const s = document.createElement('section')
  s.append(Object.assign(document.createElement('h4'), { textContent: title }), ...children)
  return s
}

async function pin(el) {
  panel?.remove()
  const { own, component } = await sourceOfFixed(el)
  panel = document.createElement('div')
  panel.className = 'sp-panel'
  const head = document.createElement('header')
  head.append(Object.assign(document.createElement('span'), { textContent: `<${el.tagName.toLowerCase()}> source` }))
  const x = Object.assign(document.createElement('button'), { textContent: '×', title: 'Close (Esc)' })
  x.onclick = () => panel.remove()
  head.append(x)
  panel.append(head)

  const text = (el.innerText || el.getAttribute('aria-label') || el.alt || '').trim().replace(/\s+/g, ' ')
  if (text) panel.append(section('Text', Object.assign(document.createElement('div'), { className: 'sp-text', textContent: `“${text.slice(0, 140)}${text.length > 140 ? '…' : ''}”` })))
  if (own) panel.append(section('Markup (JSX)', row(own.file, own.line, `<${own.tag}>`)))
  if (component) panel.append(section('Used in', row(component.file, component.line, component.name)))
  const origins = await textOrigins(el, own)
  if (origins.length) {
    const short = (t) => `“${t.length > 30 ? t.slice(0, 30) + '…' : t}”`
    panel.append(
      section(
        'Text is written in',
        ...origins.map((o) =>
          o.missing
            ? Object.assign(document.createElement('div'), { className: 'sp-hint', textContent: `${short(o.piece)} — built from data or pieces, not written anywhere as-is` })
            : row(o.file, o.line, short(o.piece)),
        ),
      ),
    )
  }
  const rules = cssFor(el)
  if (rules.length) panel.append(section('Styles', ...rules.map((h) => row(h.file, h.line, h.selector.length > 48 ? h.selector.slice(0, 48) + '…' : h.selector))))
  if (!own && !rules.length) panel.append(section('Not found', Object.assign(document.createElement('div'), { className: 'sp-hint', textContent: 'No source info for this element.' })))
  panel.append(Object.assign(document.createElement('section'), { className: 'sp-hint', textContent: 'Alt + hover to inspect · Alt + click to pin · Esc to close' }))
  document.body.appendChild(panel)
}

const inUI = (el) => el.closest?.('.sp-panel')

addEventListener('mousemove', (e) => {
  if (!e.altKey || inUI(e.target)) return hovered && hide()
  if (e.target !== hovered) show(e.target)
}, true)
addEventListener('keyup', (e) => e.key === 'Alt' && hide())
addEventListener('blur', hide)
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && panel) panel.remove()
  if (e.key === 'Alt') e.preventDefault() // stop the browser menu bar from grabbing focus
}, true)
addEventListener('click', (e) => {
  if (!e.altKey || inUI(e.target)) return
  e.preventDefault()
  e.stopPropagation()
  hide()
  pin(e.target)
}, true)

console.info('[source picker] Hold Alt and hover to see where an element lives in the code. Alt + click to pin it.')
