import { BEREICHE, HEUTE, PERSONEN, STUFEN } from '../data/stammdaten'
import './app'
import { datum, dauer, esc, plusTage, seit, tage } from './format'
import { $, $$, menue, tippsIn } from './ui'
import { icon, kugel, link } from './vorlagen'
import * as z from './zustand'
const NAME = 292, ZOOM: Record<string, number> = { quartale: 1.5, monate: 3.4 }
/** Skala: volle Quartale von der ersten Idee bis kurz nach dem letzten geplanten Betrieb */
const quartal = (d: string, plus = 0) => { const j = +d.slice(0, 4), q = Math.floor((+d.slice(5, 7) - 1) / 3) + plus; return `${j + Math.floor(q / 4)}-${String((((q % 4) + 4) % 4) * 3 + 1).padStart(2, '0')}-01` }
const alleTermine = z.alle().flatMap((v) => v.termine).sort(), VON = quartal(alleTermine[0]), BIS = quartal(alleTermine.at(-1)!, 2)
const GRUPPEN: Record<string, [string, (v: z.Stand) => string, { id: string; name: string }[]]> = {
  bereich: ['Nach Bereich', (v) => v.bereich, [...BEREICHE]], stufe: ['Nach Phase', (v) => STUFEN[v.stufe].id, [...STUFEN]], person: ['Nach Person', (v) => v.person, [...PERSONEN]],
}
const p = new URLSearchParams(location.search), wahl = (k: string, l: object, s: string) => { const w = p.get(k) ?? ''; return Object.hasOwn(l, w) ? w : s }
let zoom = wahl('zoom', ZOOM, 'quartale'), gruppe = wahl('gruppe', GRUPPEN, 'bereich'), ms = p.get('meilensteine') === '1'
const zp = $('#zp'), pxT = () => ZOOM[zoom], X = (d: string) => Math.round(tage(VON, d) * pxT())
function zeichne(mitte?: string) {
  const l = z.alle(), breite = X(BIS), alt = zp.scrollTop
  const mon: string[] = []; for (let j = +VON.slice(0, 4), m = +VON.slice(5, 7); ; m === 12 ? (j++, (m = 1)) : m++) { const d = `${j}-${String(m).padStart(2, '0')}-01`; if (d >= BIS) break; mon.push(d) }
  const jahre = [VON, ...mon.filter((d) => d.endsWith('-01-01') && d !== VON)]
  const schritt = zoom === 'monate' ? 1 : 3
  const ticks = mon.filter((_, i) => i % schritt === 0)
  const bz = (d: string) => { const m = +d.slice(5, 7); return zoom === 'monate' ? new Date(`${d}T12:00Z`).toLocaleDateString('de-DE', { month: 'short', timeZone: 'UTC' }) : `Q${(m + 2) / 3}` }
  const zeile = (v: z.Stand) => {
    const segm = v.termine.map((t, i) => {
      const a = X(t), ende = i < 4 ? v.termine[i + 1] : plusTage(t < HEUTE ? HEUTE : t, 100)
      // laufende Phase reicht mindestens bis heute, auch wenn die nächste überfällig ist
      const e = X(i === v.stufe && ende < HEUTE ? HEUTE : ende > BIS ? BIS : ende)
      const start = i === v.stufe + 1 && v.ueberfaellig ? X(HEUTE) : a
      if (e <= start) return ''
      return `<i class="zp-seg s${i} ${i > v.stufe ? 'plan' : ''} ${i === 4 ? 'offen' : ''}" style="left:${start}px;width:${e - start - 2}px" data-tipp="${v.id}:${i}">${e - start > 22 && i !== v.stufe ? kugel(i) : e - start > 22 ? kugel(i, 'an') : ''}</i>`
    }).join('')
    const meil = ms ? v.meilensteine.map((m, i) => `<i class="zp-ms ${m.fertig ? 'fertig' : m.am < HEUTE ? 'offen-spaet' : ''}" style="left:${X(m.am)}px" data-tipp="${v.id}:m${i}"></i>`).join('') : ''
    return `<a class="zp-zeile" data-b="${v.bereich}" href="${link(v)}" data-tipp="${v.id}:${v.stufe}" aria-label="${esc(v.titel)}, ${STUFEN[v.stufe].name} seit ${datum(v.termine[v.stufe])}${v.stufe < 4 ? `, ${STUFEN[v.stufe + 1].name} geplant ${datum(v.termine[v.stufe + 1])}` : ''}"><span class="zp-name">${kugel(v.stufe)}<span>${esc(v.titel)}</span>${v.ueberfaellig ? `<span class="zp-warn">${icon('uhr')}</span>` : ''}</span><span class="zp-bahn" style="width:${breite}px">${segm}${meil}</span></a>`
  }
  const [, von, gr] = GRUPPEN[gruppe]
  zp.innerHTML = `<div class="zp-innen" style="width:${NAME + breite}px"><div class="zp-kopf"><div class="zp-ecke">Projekt</div><div class="zp-skala" style="width:${breite}px">${jahre.map((d) => `<b style="left:${X(d)}px"><span>${d.slice(0, 4)}</span></b>`).join('')}${ticks.map((d) => `<span class="${d.endsWith('01-01') ? 'jahr' : ''}" style="left:${X(d)}px">${X(HEUTE) - X(d) > 0 && X(HEUTE) - X(d) < 78 ? '' : bz(d)}</span>`).join('')}<em style="left:${X(HEUTE)}px">Heute</em></div></div>
  <div class="zp-gitter" aria-hidden="true">${ticks.map((d) => `<i class="${d.endsWith('01-01') ? 'jahr' : ''}" style="left:${X(d)}px"></i>`).join('')}<i class="heute" style="left:${X(HEUTE)}px"></i></div>
  ${gr.map((g) => { const d = l.filter((v) => von(v) === g.id).sort((a, b) => a.termine[0].localeCompare(b.termine[0])); return d.length ? `<section aria-label="${g.name}"><h2 class="zp-gruppe"><span>${gruppe === 'bereich' ? `<i class="farbe" data-b="${g.id}"></i>` : ''}${g.name}<span class="zahl">${d.length}</span></span></h2>${d.map(zeile).join('')}</section>` : '' }).join('')}</div>`
  for (const b of $$('#zoom button')) b.setAttribute('aria-pressed', String(b.dataset.wert === zoom))
  $('#zp-legende').hidden = gruppe === 'bereich' // sonst stehen die Farben an den Überschriften
  $('#gruppieren span').textContent = GRUPPEN[gruppe][0]; $<HTMLInputElement>('#mit-ms').checked = ms
  zp.scrollTop = alt; if (mitte) zp.scrollLeft = X(mitte) - (zp.clientWidth - NAME) * 0.52
}
const mitte = () => plusTage(VON, Math.round((zp.scrollLeft + (zp.clientWidth - NAME) * 0.52) / pxT()))
function merke() { const q = new URLSearchParams(); if (zoom !== 'quartale') q.set('zoom', zoom); if (gruppe !== 'bereich') q.set('gruppe', gruppe); if (ms) q.set('meilensteine', '1'); history.replaceState(null, '', location.pathname + (q.size ? `?${q}` : '')) }
$('#zoom').addEventListener('click', (e) => { const w = (e.target as Element).closest<HTMLElement>('[data-wert]')?.dataset.wert; if (w) { const m = mitte(); zoom = w; merke(); zeichne(m) } })
$('#gruppieren').addEventListener('click', (e) => menue(e.currentTarget as HTMLElement, 'Gruppieren', Object.entries(GRUPPEN).map(([k, [n]]) => ({ wert: k, html: `<span>${n}</span>`, an: k === gruppe })), (w) => { const m = mitte(); gruppe = w; merke(); zp.scrollTop = 0; zeichne(m) }))
$('#mit-ms').addEventListener('change', (e) => { ms = (e.target as HTMLInputElement).checked; merke(); zeichne(mitte()) })
tippsIn(zp, (el) => {
  const [id, i] = (el as HTMLElement).dataset.tipp!.split(':'), v = z.finde(id)!
  if (i.startsWith('m')) { const m = v.meilensteine[+i.slice(1)]; return `<b>${esc(m.t)}</b><span>${datum(m.am)}, ${m.fertig ? 'erledigt' : 'offen'}</span>` }
  const n = +i, a = v.termine[n], b = v.termine[n + 1]
  // über dem (evtl. gekürzten) Namen steht der volle Titel
  const titel = el.classList.contains('zp-zeile') ? `<b>${esc(v.titel)}</b>` : ''
  return `${titel}<b data-b="${v.bereich}">${kugel(n)}${STUFEN[n].name}</b><span>${n > v.stufe ? 'geplant ab' : 'seit'} ${datum(a)}</span>${b && n <= v.stufe ? `<span>${n < v.stufe ? `dauerte ${dauer(tage(a, b))}` : b < HEUTE ? `${STUFEN[n + 1].name} ${seit(tage(b, HEUTE))} überfällig` : `${STUFEN[n + 1].name} geplant ab ${datum(b)}`}</span>` : ''}`
})
z.beiWechsel((w) => { if (['stufen', 'meilensteine', ''].includes(w)) zeichne(mitte()) })
zeichne(HEUTE)
let br = zp.clientWidth; new ResizeObserver(() => { if (Math.abs(zp.clientWidth - br) > 1) { const m = mitte(); br = zp.clientWidth; zeichne(m) } }).observe(zp)
