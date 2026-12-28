import { bildAdresse } from '../data/bilder'
import { palette, projektEintraege } from './app'
import { esc } from './format'
import { $, kopiere, melde, mitFokus, setzeHtml } from './ui'
import { VERGLEICHSZEILEN, icon, kugel, link, stufenKnopf } from './vorlagen'
import * as z from './zustand'
// Ein geteilter Link (?v=a,b) hat Vorrang vor der eigenen Auswahl. Hat diese Seite die Adresse selbst geschrieben
// (Zurück-Taste, Neuladen), gilt der gespeicherte Stand, der inzwischen neuer sein kann.
const geteilt = new URLSearchParams(location.search).get('v')
if (geteilt && !(history.state?.eigen && z.dauerhaft())) z.setzeVergleich(geteilt.split(','), true)
const nur = $<HTMLInputElement>('#nur-unterschiede')
function zeichne() {
  const ids = z.vergleich(), l = ids.map((id) => z.finde(id)!), n = l.length
  history.replaceState({ eigen: true }, '', location.pathname + (n ? `?v=${ids.join(',')}` : ''))
  $('#v-knoepfe').hidden = !n
  mitFokus(() => {
    if (!n) return void ($('#v-inhalt').innerHTML = `<div class="leer"><span class="leer-kugeln">${kugel(1, 'riesig')}${kugel(3, 'riesig')}</span><h2>Zwei bis vier Projekte nebeneinander</h2><p>Wähle hier aus oder tippe in der Projektliste auf ${icon('vergleich')}.</p><button class="knopf haupt" data-dazu>Projekte auswählen</button></div>`)
    // Immer vier gleich breite Plätze, damit sich beim Hinzufügen nichts verschiebt
    const frei = z.MAX_VERGLEICH - n
    const reihen = [['Phase', (v: z.Stand) => stufenKnopf(v)] as const, ...VERGLEICHSZEILEN].map(([t, f]) => { const w = l.map(f), kern = t === 'Phase' ? l.map((v) => String(v.stufe)) : w; return { t, w, gleich: n > 1 && kern.every((x) => x === kern[0]) } }).filter((r) => !(nur.checked && r.gleich))
    setzeHtml($('#v-inhalt'), `<table class="v-tabelle"><thead><tr><td></td>${l.map((v) => `<th scope="col" data-id="${v.id}"><a href="${link(v)}"><img src="${bildAdresse(v)}" alt="" width="1200" height="675"><span>${esc(v.titel)}</span></a><button class="symbolknopf" data-raus="${v.id}" aria-label="${esc(v.titel)} entfernen" title="Entfernen">${icon('zu')}</button></th>`).join('')}${frei ? `<td class="v-plus"><button data-dazu>${icon('plus')}<span>Projekt hinzufügen</span></button></td>${'<td></td>'.repeat(frei - 1)}` : ''}</tr></thead><tbody>${reihen.map((r) => `<tr class="${r.gleich ? 'gleich' : ''}"><th scope="row">${r.t}</th>${r.w.map((w, i) => `<td data-id="${l[i].id}">${w}</td>`).join('')}${frei ? `<td colspan="${frei}"></td>` : ''}</tr>`).join('')}</tbody></table>`)
  })
}
$('#v-inhalt').addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-dazu],[data-raus]'); if (!t) return
  if (t.dataset.raus) { const vor = z.vergleich(); z.setzeVergleich(vor.filter((x) => x !== t.dataset.raus)); melde('Aus dem Vergleich genommen.', { knopf: 'Rückgängig', tun: () => z.setzeVergleich(vor) }) }
  else palette(projektEintraege((id) => { z.setzeVergleich([...z.vergleich(), id]); $('[data-dazu]')?.focus() }, z.vergleich()), 'Projekt zum Vergleichen suchen')
})
nur.addEventListener('change', zeichne)
$('#v-link').addEventListener('click', () => kopiere(location.href, 'Link kopiert.'))
$('#v-leeren').addEventListener('click', () => { const vor = z.vergleich(); z.setzeVergleich([]); melde('Vergleich geleert.', { knopf: 'Rückgängig', tun: () => z.setzeVergleich(vor) }) })
z.beiWechsel((w) => { if (['stufen', 'vergleich', 'meilensteine', ''].includes(w)) zeichne() })
zeichne()
