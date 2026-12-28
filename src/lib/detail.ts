import { $, $$, mitFokus } from './ui'
import { STUFEN, kugel, meilensteine, stufenTafel, verlauf } from './vorlagen'
import { BASIS, link } from './vorlagen'
import * as z from './zustand'
const id = $('[data-detail]').dataset.detail!
function zeichne() {
  const v = z.finde(id)!
  mitFokus(() => {
    $('#verlauf').innerHTML = verlauf(v); $('#tafel').innerHTML = stufenTafel(v); $('#meilensteine').innerHTML = meilensteine(v)
    $('#m-zahl').textContent = `${v.meilensteine.filter((m) => m.fertig).length} von ${v.meilensteine.length}`
    for (const f of $$('#aehnlich .mini-fuss')) { const o = z.finde($('[data-kugel]', f).dataset.kugel!)!; f.innerHTML = `${kugel(o.stufe, '', `data-kugel="${o.id}"`)}${STUFEN[o.stufe].name}` }
  })
}
zeichne()
z.beiWechsel((w) => { if (['stufen', 'meilensteine', ''].includes(w)) zeichne() })
$('#meilensteine').addEventListener('change', (e) => { const t = e.target as HTMLInputElement; z.setzeMeilenstein(id, +t.dataset.meilenstein!, t.checked) })

const n = $<HTMLTextAreaElement>('#notiz'); n.value = z.notiz(id)
let uhr = 0, getippt = false
const sichere = () => { clearTimeout(uhr); if (getippt) { getippt = false; z.setzeNotiz(id, n.value); $('#notiz-stand').textContent = 'Gespeichert' } }
n.addEventListener('input', () => { getippt = true; $('#notiz-stand').textContent = ''; clearTimeout(uhr); uhr = window.setTimeout(sichere, 400) })
n.addEventListener('blur', sichere); addEventListener('pagehide', sichere)
z.beiWechsel((w) => { if ((w === 'notizen' || !w) && !getippt && n.value !== z.notiz(id)) { n.value = z.notiz(id); $('#notiz-stand').textContent = '' } })

// Blättern folgt der zuletzt gefilterten Liste, wenn dieses Projekt darin vorkommt
try {
  const a = JSON.parse(sessionStorage.getItem('thermik:auswahl') ?? 'null') as { adresse: string; ids: string[] } | null
  if (a?.ids.includes(id) && a.adresse.startsWith(BASIS)) {
    const i = a.ids.indexOf(id), l = a.ids.length
    $<HTMLAnchorElement>('#zurueck').href = a.adresse; $('#position').textContent = `${i + 1} von ${l}`
    $<HTMLAnchorElement>('[data-schritt=k]').href = link({ id: a.ids[(i + l - 1) % l] }); $<HTMLAnchorElement>('[data-schritt=j]').href = link({ id: a.ids[(i + 1) % l] })
    for (const s of $$('.blaettern a')) s.hidden = l < 2
  }
} catch { /* gesperrt */ }

const lk = $<HTMLDialogElement>('#leuchtkasten'), bilder = $$<HTMLImageElement>('.galerie img'); let b = 0
const zeige = (i: number) => { b = (i + bilder.length) % bilder.length; const g = $<HTMLImageElement>('img', lk); g.src = bilder[b].src; g.alt = bilder[b].alt; $('#lk-text').textContent = bilder[b].alt; $('#lk-zahl').textContent = `${b + 1} von ${bilder.length}` }
$('.galerie').addEventListener('click', (e) => { const k = (e.target as Element).closest<HTMLElement>('[data-bild]'); if (k) { zeige(+k.dataset.bild!); lk.showModal() } })
lk.addEventListener('click', (e) => { const u = (e.target as Element).closest<HTMLElement>('[data-um]'); if (u) zeige(b + +u.dataset.um!); else if (e.target === lk || (e.target as Element).closest('.lk-zu')) lk.close() })
lk.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') zeige(b - 1); if (e.key === 'ArrowRight') zeige(b + 1) })
lk.addEventListener('close', () => $(`[data-bild="${b}"]`).focus())
