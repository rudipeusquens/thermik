// Projektliste: Filter, Suche, Sortierung und Ansicht stehen vollständig in der Adresse
import { bildAdresse } from '../data/bilder'
import { BEREICHE, PERSONEN, STUFEN, bereichName, person } from '../data/stammdaten'
import { verschiebe } from './app'
import { amortisation } from './format'
import { alsGeist, gleite, lande } from './gleiten'
import { $, $$, fuelle, menue, mitFokus, setzeHtml } from './ui'
import { avatar, board, icon, karte, kugel, tabelle } from './vorlagen'
import * as z from './zustand'

const SORT: Record<string, [string, (a: z.Stand, b: z.Stand) => number]> = {
  neu: ['Neueste zuerst', (a, b) => b.termine[0].localeCompare(a.termine[0])],
  stufe: ['Weiteste Phase', (a, b) => b.stufe - a.stufe || a.titel.localeCompare(b.titel, 'de')],
  termin: ['Nächster Termin', (a, b) => (a.termine[a.stufe + 1] ?? '9').localeCompare(b.termine[b.stufe + 1] ?? '9')],
  nutzen: ['Größter Nutzen', (a, b) => b.nutzen - a.nutzen],
  rasch: ['Schnellste Amortisation', (a, b) => amortisation(a) - amortisation(b)],
  name: ['Name', (a, b) => a.titel.localeCompare(b.titel, 'de')],
}
const FILTER = [
  { k: 'phase', name: 'Phase', werte: STUFEN.map((s, i) => ({ id: s.id as string, name: s.name as string, html: kugel(i) })), von: (v: z.Stand) => STUFEN[v.stufe].id as string },
  { k: 'bereich', name: 'Bereich', werte: BEREICHE.map((b) => ({ id: b.id as string, name: b.name as string, html: `<i class="farbe" data-b="${b.id}"></i>` })), von: (v: z.Stand) => v.bereich as string },
  { k: 'person', name: 'Verantwortlich', werte: PERSONEN.map((p) => ({ id: p.id as string, name: p.name as string, html: avatar(p.id) })), von: (v: z.Stand) => v.person as string },
]
type Lage = { q: string; sort: string; ansicht: string; f: Record<string, string[]> }
function liesAdresse(): Lage {
  const p = new URLSearchParams(location.search), a = p.get('ansicht') ?? '', s = p.get('sortierung') ?? ''
  return { q: p.get('q') ?? '', sort: Object.hasOwn(SORT, s) ? s : 'neu', ansicht: ['tabelle', 'board'].includes(a) ? a : 'karten', f: Object.fromEntries(FILTER.map((f) => [f.k, [...new Set((p.get(f.k) ?? '').split(','))].filter((w) => f.werte.some((x) => x.id === w))])) }
}
let lage = liesAdresse()
function adresse(l: Lage) {
  const p = new URLSearchParams()
  if (l.q.trim()) p.set('q', l.q.trim())
  for (const f of FILTER) if (l.f[f.k].length) p.set(f.k, l.f[f.k].join(','))
  if (l.sort !== 'neu') p.set('sortierung', l.sort)
  if (l.ansicht !== 'karten') p.set('ansicht', l.ansicht)
  const s = p.toString().replaceAll('%2C', ',')
  return location.pathname + (s ? `?${s}` : '')
}
function setze(neu: Partial<Lage>, ersetzen = false) {
  lage = { ...lage, ...neu }
  history[ersetzen ? 'replaceState' : 'pushState'](null, '', adresse(lage)); zeichne()
}
const text = (v: z.Stand) => [v.titel, v.kurz, ...v.text, v.ziel, bereichName(v.bereich), person(v.person).name, v.standort, STUFEN[v.stufe].name, ...v.meilensteine.map((m) => m.t)].join(' ').toLowerCase()
const passt = (v: z.Stand, ohne = '') => FILTER.every((f) => f.k === ohne || !lage.f[f.k].length || lage.f[f.k].includes(f.von(v))) && lage.q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => text(v).includes(w))

const seite = $('#liste-seite'), ergebnis = $('#ergebnis'), such = $<HTMLInputElement>('#suche')
function zeichne() {
  const l = z.alle(), treffer = l.filter((v) => passt(v)).sort((a, b) => SORT[lage.sort][1](a, b) || a.nr - b.nr)
  const w = { q: lage.q, gemerkt: z.merkliste(), verglichen: z.vergleich() }
  seite.dataset.ansicht = lage.ansicht
  if (such.value !== lage.q && document.activeElement !== such) such.value = lage.q
  $('#anzahl').textContent = treffer.length === l.length ? String(l.length) : `${treffer.length} von ${l.length}`
  $('#sortieren span').textContent = SORT[lage.sort][0]; $('#sortieren').title = `Sortieren: ${SORT[lage.sort][0]}`; $('#sortieren').ariaLabel = `Sortieren nach: ${SORT[lage.sort][0]}`
  for (const b of $$('#ansicht button')) b.setAttribute('aria-pressed', String(b.dataset.wert === lage.ansicht))
  $('#filter-leeren').hidden = !FILTER.some((f) => lage.f[f.k].length); $('#suche-leeren').hidden = !lage.q
  const rollen = $$('.spalte ul', ergebnis).map((u) => u.scrollTop)
  mitFokus(() => {
    $('#filter').innerHTML = FILTER.map((f) => `<fieldset><legend>${f.name}</legend>${f.werte.map((x) => { const n = l.filter((v) => passt(v, f.k) && f.von(v) === x.id).length; return `<label class="${n ? '' : 'null'}"><input type="checkbox" data-wert="${f.k}:${x.id}" ${lage.f[f.k].includes(x.id) ? 'checked' : ''}><span class="kasten">${icon('haken')}</span>${x.html}<span class="f-name">${x.name}</span><span class="zahl">${n}</span></label>` }).join('')}</fieldset>`).join('')
    setzeHtml(ergebnis, !treffer.length ? `<div class="leer">${kugel(0, 'riesig')}<h2>Kein Projekt passt dazu</h2><p>Nimm einen Filter heraus oder suche nach einem anderen Wort.</p><button class="knopf haupt" id="alles-zeigen">Alle ${l.length} Projekte zeigen</button></div>`
      : lage.ansicht === 'tabelle' ? tabelle(treffer, w) : lage.ansicht === 'board' ? board(treffer, w) : `<ul class="karten">${treffer.map((v) => karte(v, w, bildAdresse(v))).join('')}</ul>`)
  })
  if (lage.ansicht === 'board') $$('.spalte ul', ergebnis).forEach((u, i) => { u.scrollTop = rollen[i] ?? 0 })
  // Detailseite blättert durch genau diese Auswahl
  try { sessionStorage.setItem('thermik:auswahl', JSON.stringify({ adresse: adresse(lage), ids: treffer.map((v) => v.id) })) } catch { /* gesperrt */ }
}
const leeren = () => { such.value = ''; setze({ q: '', f: Object.fromEntries(FILTER.map((f) => [f.k, []])) }) }
const schalte = (wert: string) => { const [k, id] = wert.split(':'), a = lage.f[k]; setze({ f: { ...lage.f, [k]: a.includes(id) ? a.filter((x) => x !== id) : [...a, id] } }) }

such.value = lage.q
such.addEventListener('input', () => setze({ q: such.value }, true))
such.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (such.value) { e.preventDefault(); such.value = ''; setze({ q: '' }, true) } else such.blur() } })
$('#filter').addEventListener('change', (e) => schalte((e.target as HTMLElement).dataset.wert!))
$('#filter-leeren').addEventListener('click', () => { setze({ f: Object.fromEntries(FILTER.map((f) => [f.k, []])) }); $('#filter input').focus() })
$('#ansicht').addEventListener('click', (e) => { const w = (e.target as Element).closest<HTMLElement>('[data-wert]')?.dataset.wert; if (w && w !== lage.ansicht) setze({ ansicht: w }) })
$('#sortieren').addEventListener('click', (e) => menue(e.currentTarget as HTMLElement, 'Sortieren nach', Object.entries(SORT).map(([k, [n]]) => ({ wert: k, html: `<span>${n}</span>`, an: k === lage.sort })), (w) => setze({ sort: w })))
$('#suche-leeren').addEventListener('click', () => { such.value = ''; setze({ q: '' }, true); such.focus() })
ergebnis.addEventListener('click', (e) => { if ((e.target as Element).closest('#alles-zeigen')) { leeren(); such.focus() } })
addEventListener('popstate', () => { lage = liesAdresse(); such.value = lage.q; zeichne() })
let abgelegt: HTMLElement | null = null // Karte an der Maus, die gerade losgelassen wurde
z.beiWechsel((w) => {
  if (w === 'stufen' && lage.ansicht === 'board') { const g = abgelegt; abgelegt = null; gleite(ergebnis, zeichne, g) }
  else if (['stufen', 'meilensteine', ''].includes(w)) zeichne()
})

/* ── Board: Karten ziehen (Maus, Stift); ohne Maus über den Phasenknopf der Karte ── */
let zug: { id: string; karte: HTMLElement; geist: HTMLElement | null; x: number; y: number; dx: number; dy: number; mx: number; my: number; ziel: HTMLElement | null } | null = null
let klickSperre = false
ergebnis.addEventListener('pointerdown', (e) => {
  const k = (e.target as Element).closest<HTMLElement>('.bk')
  if (!k || e.button || e.pointerType === 'touch' || (e.target as Element).closest('button')) return
  const r = k.getBoundingClientRect(); klickSperre = false
  zug = { id: k.dataset.id!, karte: k, geist: null, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, mx: e.clientX, my: e.clientY, ziel: null }
})
addEventListener('pointermove', (e) => {
  if (!zug) return
  if (!zug.geist) {
    if (Math.hypot(e.clientX - zug.x, e.clientY - zug.y) < 6) return
    zug.geist = alsGeist(zug.karte); zug.karte.classList.add('gezogen'); document.body.classList.add('zieht'); getSelection()?.removeAllRanges(); requestAnimationFrame(schiebe)
  }
  zug.mx = e.clientX; zug.my = e.clientY; folge()
})
/** Karte folgt dem Zeiger, die Spalte darunter leuchtet auf */
function folge() {
  if (!zug?.geist) return
  const { mx, my } = zug
  zug.geist.style.transform = `translate(${mx - zug.dx}px, ${my - zug.dy}px) rotate(1.5deg)`
  const s = document.elementsFromPoint(mx, my).map((x) => x.closest<HTMLElement>('.spalte')).find(Boolean) ?? null
  if (s !== zug.ziel) { zug.ziel?.classList.remove('ziel'); s?.classList.add('ziel'); zug.ziel = s; const k = $('.kugel', zug.geist); fuelle(k, +k.dataset.s!, +(s?.dataset.spalte ?? z.finde(zug.id)!.stufe)) }
}
/** Am Rand der Fläche rollt das Board mit (schmale Fenster) */
function schiebe() {
  if (!zug?.geist) return
  const r = ergebnis.getBoundingClientRect(), vor = ergebnis.scrollLeft
  if (zug.mx > r.right - 56) ergebnis.scrollLeft += 12; else if (zug.mx < r.left + 56) ergebnis.scrollLeft -= 12
  if (ergebnis.scrollLeft !== vor) folge()
  requestAnimationFrame(schiebe)
}
function ende(ablegen: boolean) {
  if (!zug) return
  const { id, geist, karte: k, ziel } = zug; zug = null
  if (!geist) return
  klickSperre = true; setTimeout(() => (klickSperre = false), 50)
  k.classList.remove('gezogen'); ziel?.classList.remove('ziel'); document.body.classList.remove('zieht')
  // In derselben Spalte oder daneben losgelassen: Die Karte kehrt an ihren Platz zurück
  if (ablegen && ziel && +ziel.dataset.spalte! !== z.finde(id)!.stufe) { abgelegt = geist; verschiebe(id, +ziel.dataset.spalte!) }
  else lande(geist, $$('.bk', ergebnis).find((x) => x.dataset.id === id) ?? null, false)
}
addEventListener('pointerup', () => ende(true)); addEventListener('pointercancel', () => ende(false))
addEventListener('keydown', (e) => { if (e.key === 'Escape' && zug) { e.preventDefault(); ende(false) } })
ergebnis.addEventListener('click', (e) => { if (klickSperre) { e.preventDefault(); e.stopPropagation() } }, true)

/* ── Scrollposition beim Zurückkommen ── */
const rolle = $('#ergebnis')
addEventListener('pagehide', () => { try { sessionStorage.setItem('thermik:rolle', JSON.stringify([location.href, rolle.scrollTop])) } catch { /* gesperrt */ } })
zeichne(); seite.style.visibility = ''
try { const [h, y] = JSON.parse(sessionStorage.getItem('thermik:rolle') ?? '[]'); if (h === location.href && (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type !== 'navigate' || document.referrer.includes('/projekte/') && h === location.href) rolle.scrollTop = y } catch { /* gesperrt */ }
