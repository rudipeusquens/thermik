// Läuft auf jeder Seite: Phasenmenü, Merken, Vergleichen, Zähler, Suche
import { STUFEN, bereichName, person } from '../data/stammdaten'
import * as z from './zustand'
import { BASIS, icon, kugel, link, markiere, umschalterText } from './vorlagen'
import { esc } from './format'
import { $, $$, fuelle, melde, menue } from './ui'

/* ── Phase ändern ── */
export function verschiebe(id: string, nach: number) {
  const v = z.finde(id)
  if (!v || v.stufe === nach || nach < 0 || nach > 4) return
  const von = v.stufe
  z.setzeStufe(id, nach)
  for (const k of $$(`[data-kugel="${id}"]`)) fuelle(k, von, nach)
  melde(`„${v.titel}“ ist jetzt in der Phase ${STUFEN[nach].name}.`, { stufe: [von, nach], knopf: 'Rückgängig', tun: () => { z.setzeStufe(id, von); for (const k of $$(`[data-kugel="${id}"]`)) fuelle(k, nach, von) } })
}
const schalte = (art: 'merken' | 'vergleichen', id: string) => {
  const v = z.finde(id)!, l = art === 'merken' ? z.merkliste() : z.vergleich(), an = l.includes(id)
  const setze = art === 'merken' ? z.setzeMerkliste : z.setzeVergleich
  if (!an && art === 'vergleichen' && l.length >= z.MAX_VERGLEICH) return melde('Im Vergleich sind schon vier Projekte. Nimm zuerst eines heraus.', { knopf: 'Vergleich öffnen', tun: () => { location.href = `${BASIS}vergleich/` } })
  setze(an ? l.filter((x) => x !== id) : [...l, id])
  const ziel = art === 'merken' ? 'Merkliste' : 'Vergleich'
  melde(an ? `„${v.titel}“ entfernt.` : art === 'merken' ? `„${v.titel}“ gemerkt.` : `„${v.titel}“ ist im Vergleich.`,
    an ? { knopf: 'Rückgängig', tun: () => setze(l) } : { knopf: `${ziel} öffnen`, tun: () => { location.href = `${BASIS}${ziel.toLowerCase()}/` } })
}
document.addEventListener('click', (e) => {
  const t = (e.target as Element).closest<HTMLElement>('[data-stufe-von],[data-weiter],[data-merken],[data-vergleichen],[data-palette]')
  if (!t) return
  const d = t.dataset
  if (d.stufeVon) { const v = z.finde(d.stufeVon)!; menue(t, 'Phase wählen', STUFEN.map((s, i) => ({ wert: String(i), html: `${kugel(i)}<span>${s.name}</span>`, an: i === v.stufe })), (w) => verschiebe(v.id, +w)) }
  else if (d.weiter) verschiebe(d.weiter, z.finde(d.weiter)!.stufe + 1)
  else if (d.merken) schalte('merken', d.merken)
  else if (d.vergleichen) schalte('vergleichen', d.vergleichen)
  else palette()
})
const zaehler = () => {
  for (const [n, l] of [['merkliste', z.merkliste()], ['vergleich', z.vergleich()]] as const) { const el = $(`[data-zahl="${n}"]`); el.textContent = String(l.length); el.hidden = !l.length }
  // Umschalter außerhalb neu gezeichneter Listen nachführen
  for (const b of $$('[data-merken],[data-vergleichen]')) {
    const m = 'merken' in b.dataset, an = (m ? z.merkliste() : z.vergleich()).includes((m ? b.dataset.merken : b.dataset.vergleichen)!)
    b.setAttribute('aria-pressed', String(an))
    if (b.classList.contains('rund')) { b.title = umschalterText(m ? 'merken' : 'vergleichen', an); b.ariaLabel = `${b.title}: ${z.finde((m ? b.dataset.merken : b.dataset.vergleichen)!)!.titel}` }
    const s = b.querySelector('span'); if (s) s.textContent = m ? (an ? 'Gemerkt' : 'Merken') : an ? 'Im Vergleich' : 'Vergleichen'
  }
}
z.beiWechsel((was) => { zaehler(); if (was === 'einstellungen' || !was) Object.assign(document.documentElement.dataset, z.einstellungen()) }); zaehler()

/* ── Suchfenster, auch als Auswahl fürs Vergleichen ── */
type Eintrag = { gruppe: string; html: string; text: string; tun: () => void }
const dlg = $<HTMLDialogElement>('#palette'), feld = $<HTMLInputElement>('input', dlg), liste = $('#p-liste'), leer = $('.p-leer', dlg)
let alle: Eintrag[] = [], sicht: Eintrag[] = [], pos = 0
export const projektEintraege = (tun: (id: string) => void, ohne: string[] = []): Eintrag[] => z.alle().filter((v) => !ohne.includes(v.id)).map((v) => ({ gruppe: 'Projekte', text: `${v.titel} ${bereichName(v.bereich)} ${person(v.person).name} ${STUFEN[v.stufe].name}`, html: `${kugel(v.stufe)}<span>${esc(v.titel)}</span><small>${bereichName(v.bereich)}</small>`, tun: () => tun(v.id) }))
function ziele(): Eintrag[] {
  const seite = (ic: string, text: string, pfad: string): Eintrag => ({ gruppe: 'Seiten', text, html: `${icon(ic)}<span>${text}</span>`, tun: () => { location.href = BASIS + pfad } })
  return [seite('projekte', 'Projekte', ''), seite('zeitplan', 'Zeitplan', 'zeitplan/'), seite('auswertung', 'Auswertung', 'auswertung/'), seite('vergleich', 'Vergleich', 'vergleich/'), seite('merken', 'Merkliste', 'merkliste/'), seite('einstellungen', 'Einstellungen', 'einstellungen/'), ...projektEintraege((id) => { location.href = link({ id }) })]
}
export function palette(eintraege = ziele(), platzhalter = 'Projekt oder Seite suchen') {
  if (dlg.open) return
  alle = eintraege; feld.value = ''; feld.placeholder = platzhalter; feld.setAttribute('aria-label', platzhalter); suche(); dlg.showModal(); feld.focus()
}
function suche() {
  const w = feld.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  sicht = alle.filter((e) => w.every((s) => e.text.toLowerCase().includes(s)))
  // Treffer am Wortanfang des Namens zuerst, ohne die Gruppen zu zerreißen
  if (w.length) { const r = (e: Eintrag) => (e.text.toLowerCase().startsWith(w[0]) ? 0 : 1); const g = [...new Set(sicht.map((e) => e.gruppe))]; sicht = g.flatMap((n) => sicht.filter((e) => e.gruppe === n).sort((a, b) => r(a) - r(b))) }
  pos = 0
  liste.innerHTML = sicht.map((e, i) => `${e.gruppe !== sicht[i - 1]?.gruppe ? `<p role="presentation">${e.gruppe}</p>` : ''}<div role="option" id="p-${i}" data-i="${i}">${w.length ? e.html.replace(/<span>(.*?)<\/span>/, (_, t) => `<span>${markiere(new DOMParser().parseFromString(t, 'text/html').body.textContent!, w.join(' '))}</span>`) : e.html}</div>`).join('')
  leer.hidden = !!sicht.length; leer.textContent = `Nichts gefunden für „${feld.value}“. Versuche einen Bereich oder einen Namen.`
  zeige()
}
function zeige() {
  for (const o of $$('[role=option]', liste)) o.setAttribute('aria-selected', String(+o.dataset.i! === pos))
  if (sicht.length) { feld.setAttribute('aria-activedescendant', `p-${pos}`); (pos ? $(`#p-${pos}`) : liste.firstElementChild!).scrollIntoView({ block: 'nearest' }) } else feld.removeAttribute('aria-activedescendant')
}
const los = (i: number) => { const e = sicht[i]; if (e) { dlg.close(); e.tun() } }
feld.addEventListener('input', suche)
dlg.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (sicht.length) { pos = (pos + (e.key === 'ArrowDown' ? 1 : -1) + sicht.length) % sicht.length; zeige() } }
  else if (e.key === 'Enter' && e.target === feld) { e.preventDefault(); los(pos) }
})
liste.addEventListener('pointermove', (e) => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o && +o.dataset.i! !== pos) { pos = +o.dataset.i!; zeige() } })
dlg.addEventListener('click', (e) => { const o = (e.target as Element).closest<HTMLElement>('[data-i]'); if (o) los(+o.dataset.i!); else if (e.target === dlg || (e.target as Element).closest('[data-zu]')) dlg.close() })

// Chrome verschluckt Klicks, solange die Überblendung zwischen zwei Seiten läuft. Dann: Überblendung beenden und den Klick nachreichen.
addEventListener('pagereveal', (e) => {
  const u = (e as Event & { viewTransition?: { skipTransition(): void; finished: Promise<void> } | null }).viewTransition
  if (!u) return
  const ende = new AbortController()
  addEventListener('pointerdown', (d) => {
    if (d.button !== 0 || d.target !== document.documentElement) return
    u.skipTransition()
    addEventListener('click', (k) => {
      if (k.target !== document.documentElement) return
      const ziel = document.elementFromPoint(k.clientX, k.clientY)?.closest<HTMLElement>('a, button, input, textarea, label')
      ziel?.focus(); ziel?.click()
    }, { once: true, capture: true })
  }, { capture: true, signal: ende.signal })
  u.finished.finally(() => ende.abort())
})
