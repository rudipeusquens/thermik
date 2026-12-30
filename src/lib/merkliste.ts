import { bildAdresse } from '../data/bilder'
import { STUFEN, person } from '../data/stammdaten'
import './app'
import { esc } from './format'
import { $, kopiere, melde, mitFokus, setzeHtml } from './ui'
import { BASIS, icon, karte, kugel, link } from './vorlagen'
import * as z from './zustand'
function zeichne() {
  const ids = z.merkliste(), l = ids.map((id) => z.finde(id)!), w = { gemerkt: ids, verglichen: z.vergleich() }
  $('#m-knoepfe').hidden = !l.length; $('#m-vergleich').hidden = l.length < 2
  $('#m-vergleich span').textContent = l.length > z.MAX_VERGLEICH ? 'Erste vier vergleichen' : 'Vergleichen'
  mitFokus(() => { setzeHtml($('#m-inhalt'), l.length ? `<ul class="karten">${l.map((v) => { const n = z.notiz(v.id); return karte(v, w, bildAdresse(v)).replace('<div class="karte-fuss">', () => `${n ? `<p class="karte-notiz">${esc(n)}</p>` : ''}<div class="karte-fuss">`) }).join('')}</ul>` : `<div class="leer">${kugel(0, 'riesig')}<h2>Noch nichts gemerkt</h2><p>Tippe auf einer Karte auf ${icon('merken')}, um ein Projekt für das nächste Treffen bereitzulegen.</p><a class="knopf haupt" href="${BASIS}">Projekte ansehen</a></div>`) })
}
$('#m-vergleich').addEventListener('click', () => { location.href = `${BASIS}vergleich/?v=${z.merkliste().slice(0, z.MAX_VERGLEICH).join(',')}` })
$('#m-kopieren').addEventListener('click', () => kopiere(z.merkliste().map((id) => { const v = z.finde(id)!, n = z.notiz(id); return `${v.titel} (${STUFEN[v.stufe].name}, ${person(v.person).name})\n${v.kurz}\n${n ? `Notiz: ${n}\n` : ''}${new URL(link(v), location.href)}` }).join('\n\n'), 'Merkliste kopiert.'))
$('#m-leeren').addEventListener('click', () => { const vor = z.merkliste(); z.setzeMerkliste([]); melde('Merkliste geleert.', { knopf: 'Rückgängig', tun: () => z.setzeMerkliste(vor) }) })
z.beiWechsel((w) => { if (w !== 'einstellungen') zeichne() })
zeichne()
