import { ausschnitt, icon, kugel } from './vorlagen'
export const $ = <T extends Element = HTMLElement>(s: string, w: ParentNode = document) => w.querySelector<T>(s)!
export const $$ = <T extends Element = HTMLElement>(s: string, w: ParentNode = document) => [...w.querySelectorAll<T>(s)]

/** Zeichnet neu und gibt den Fokus an dasselbe Bedienelement zurück */
export function mitFokus(zeichne: () => void) {
  const a = document.activeElement as HTMLElement | null, id = a?.closest<HTMLElement>('[data-id]')?.dataset.id
  const art = a && ['data-stufe-von', 'data-merken', 'data-vergleichen', 'data-weiter', 'data-meilenstein', 'data-weg', 'data-q', 'data-wert'].find((x) => a.hasAttribute(x))
  const wert = art && a!.getAttribute(art)
  zeichne()
  if (!a || a.isConnected) return
  const ort = id ? document.querySelector(`[data-id="${id}"]`) : document
  const ziel = art ? (ort ?? document).querySelector<HTMLElement>(`[${art}="${CSS.escape(wert!)}"]`) : id ? ort?.querySelector<HTMLElement>('h2 a, a:not([tabindex])') : null
  ;(ziel ?? $('#inhalt')).focus({ preventScroll: !!ziel })
}

/** Setzt HTML neu und behält schon geladene Bilder, damit beim Filtern nichts aufblitzt */
export function setzeHtml(ort: HTMLElement, html: string) {
  const alt = new Map<string, HTMLImageElement[]>()
  for (const b of $$<HTMLImageElement>('img', ort)) { const s = b.getAttribute('src')!; alt.set(s, [...(alt.get(s) ?? []), b]) }
  const t = document.createElement('template'); t.innerHTML = html
  for (const b of $$<HTMLImageElement>('img', t.content)) { const a = alt.get(b.getAttribute('src')!)?.pop(); if (a) b.replaceWith(a) }
  ort.replaceChildren(t.content)
}

let offen: { el: HTMLElement; anker: HTMLElement } | null = null, klickZu: HTMLElement | null = null
// Ein Klick auf den Knopf eines offenen Menüs soll es schließen, nicht gleich wieder öffnen
addEventListener('pointerdown', (e) => { klickZu = offen?.anker.contains(e.target as Node) ? offen.anker : null }, true)
export type Option = { wert: string; html: string; an?: boolean; hinweis?: string }
/** Aufklappmenü unter einem Knopf: Pfeiltasten, Pos1/Ende, Anfangsbuchstabe, Esc */
export function menue(anker: HTMLElement, titel: string, optionen: Option[], wahl: (w: string) => void) {
  if (klickZu === anker) { klickZu = null; return }
  offen?.el.hidePopover()
  const el = document.createElement('div')
  el.className = 'menue'; el.popover = 'auto'; el.setAttribute('role', 'menu'); el.setAttribute('aria-label', titel)
  el.innerHTML = `<p>${titel}</p>` + optionen.map((o) => `<button role="menuitemradio" tabindex="-1" aria-checked="${!!o.an}" data-wert="${o.wert}">${o.html}${o.hinweis ? `<kbd>${o.hinweis}</kbd>` : ''}${o.an ? icon('haken', 'ende') : ''}</button>`).join('')
  document.body.append(el)
  el.showPopover()
  const r = anker.getBoundingClientRect(), h = el.offsetHeight, b = el.offsetWidth
  el.style.left = `${Math.max(8, Math.min(r.left, innerWidth - b - 8))}px`
  el.style.top = `${r.bottom + 6 + h > innerHeight - 8 ? Math.max(8, r.top - h - 6) : r.bottom + 6}px`
  anker.setAttribute('aria-expanded', 'true')
  offen = { el, anker }
  const k = $$<HTMLButtonElement>('button', el)
  ;(k.find((x) => x.getAttribute('aria-checked') === 'true') ?? k[0]).focus()
  el.addEventListener('click', (e) => { const w = (e.target as Element).closest<HTMLElement>('[data-wert]'); if (w) { anker.focus({ preventScroll: true }); el.hidePopover(); wahl(w.dataset.wert!) } })
  el.addEventListener('keydown', (e) => {
    const i = k.indexOf(document.activeElement as HTMLButtonElement)
    const z = e.key === 'ArrowDown' ? (i + 1) % k.length : e.key === 'ArrowUp' ? (i - 1 + k.length) % k.length : e.key === 'Home' ? 0 : e.key === 'End' ? k.length - 1 : /^[a-zäöü]$/i.test(e.key) && !e.ctrlKey && !e.metaKey ? k.findIndex((x) => x.textContent!.trim().toLowerCase().startsWith(e.key.toLowerCase())) : -1
    if (e.key === 'Tab') { e.preventDefault(); el.hidePopover(); anker.focus() } else if (z >= 0) { e.preventDefault(); k[z].focus() }
    e.stopPropagation()
  })
  el.addEventListener('toggle', (e) => {
    if ((e as ToggleEvent).newState !== 'closed') return
    if (el.contains(document.activeElement)) anker.focus({ preventScroll: true })
    anker.removeAttribute('aria-expanded'); el.remove(); if (offen?.el === el) offen = null
  })
}

/** Kurze Meldung unten, wahlweise mit Kugel, die sich füllt, und Knopf */
export function melde(text: string, o: { stufe?: [number, number]; knopf?: string; tun?: () => void } = {}) {
  const ort = $('#meldungen'); ort.replaceChildren()
  const el = document.createElement('div'); el.className = 'meldung'
  if (o.stufe) el.insertAdjacentHTML('beforeend', kugel(o.stufe[0], 'gross'))
  const t = document.createElement('span'); t.textContent = text; el.append(t)
  if (o.knopf) { const b = document.createElement('button'); b.textContent = o.knopf; b.onclick = () => { el.remove(); o.tun?.(); if (document.activeElement === document.body) $('#inhalt').focus({ preventScroll: true }) }; el.append(b) }
  ort.append(el)
  if (o.stufe) fuelle($('.kugel', el), ...o.stufe)
  let uhr = 0; const los = () => { uhr = window.setTimeout(() => el.remove(), 7000) }
  el.onmouseenter = el.onfocus = () => clearTimeout(uhr); el.onmouseleave = los
  el.addEventListener('focusin', () => clearTimeout(uhr)); el.addEventListener('focusout', los); los()
}
/** Kugel sichtbar von einer Phase zur anderen füllen */
export function fuelle(k: Element, von: number, nach: number) {
  const pfad = k.querySelector('.k-fuell')!, los = performance.now(), ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches
  k.setAttribute('data-s', String(nach)); k.classList.add('fuellt')
  const bild = (t: number) => {
    const x = ruhig ? 1 : Math.min(1, Math.max(0, (t - los) / 600)), e = 1 - (1 - x) ** 3
    if (k.getAttribute('data-s') !== String(nach)) return // inzwischen eine andere Phase
    pfad.setAttribute('d', ausschnitt(von + (nach - von) * e))
    if (x < 1) requestAnimationFrame(bild); else k.classList.remove('fuellt')
  }
  bild(los)
}

let tipp: HTMLElement | null = null
/** Hinweis an einem Diagrammelement; html kommt nur aus eigenen Daten und ist bereits maskiert */
export function zeigeTipp(ziel: Element, html: string, x?: number, y?: number) {
  tipp ??= document.body.appendChild(Object.assign(document.createElement('div'), { className: 'tipp' }))
  tipp.innerHTML = html; tipp.hidden = false
  const r = ziel.getBoundingClientRect(), px = x ?? r.left + r.width / 2, py = y ?? r.top
  tipp.style.left = `${Math.max(8, Math.min(px - tipp.offsetWidth / 2, innerWidth - tipp.offsetWidth - 8))}px`
  tipp.style.top = `${py - tipp.offsetHeight - 12 < 8 ? (y ?? r.bottom) + 16 : py - tipp.offsetHeight - 12}px`
}
export const tippWeg = () => { if (tipp) tipp.hidden = true }
/** Hinweise für alle [data-tipp] in einem Bereich, für Maus und Tastatur */
export function tippsIn(ort: HTMLElement, html: (el: HTMLElement | SVGElement) => string) {
  const f = (e: Event) => { const t = (e.target as Element).closest<SVGElement>('[data-tipp]'); if (!t) return tippWeg(); const m = e as PointerEvent; zeigeTipp(t, html(t), e.type === 'focusin' ? undefined : m.clientX, e.type === 'focusin' ? undefined : m.clientY) }
  ort.addEventListener('pointermove', f); ort.addEventListener('focusin', f)
  ort.addEventListener('pointerleave', tippWeg); ort.addEventListener('focusout', tippWeg); ort.addEventListener('scroll', tippWeg, true)
}
export async function kopiere(text: string, ok: string) {
  try { await navigator.clipboard.writeText(text); melde(ok) } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(t); t.select()
    const g = document.execCommand('copy'); t.remove(); melde(g ? ok : 'Kopieren ist hier gesperrt. Bitte aus der Adresszeile übernehmen.')
  }
}
