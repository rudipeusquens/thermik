// HTML-Bausteine als reine Funktionen: beim Bauen (Astro) und im Browser dieselben.
import { BEREICHE, STUFEN, HEUTE, bereichName, kuerzel, person } from '../data/stammdaten'
import type { Stand } from './zustand'
import { amortText, datum, datumKurz, dauer, esc, euro, seit, tage } from './format'
export const BASIS = import.meta.env.BASE_URL

export const icon = (n: string, k = '') => `<svg class="i ${k}" aria-hidden="true"><use href="#i-${n}"/></svg>`
/** Kreisausschnitt der Kugel als Pfad, n = 0 bis 4 Viertel (auch Zwischenwerte, damit er sich füllen kann) */
export function ausschnitt(n: number) {
  if (n <= 0) return 'M80 80Z'
  if (n >= 4) return 'M80 35a45 45 0 1 1 0 90a45 45 0 1 1 0-90Z'
  const w = (n * Math.PI) / 2, r = (x: number) => Math.round(x * 100) / 100
  return `M80 80V35A45 45 0 ${n > 2 ? 1 : 0} 1 ${r(80 + 45 * Math.sin(w))} ${r(80 - 45 * Math.cos(w))}Z`
}
/** Status-Kugel: Ring und Kreisausschnitt */
export const kugel = (stufe: number, k = '', attr = '') =>
  `<svg class="kugel ${k}" data-s="${stufe}" viewBox="0 0 160 160" aria-hidden="true" ${attr}><circle class="k-ring" cx="80" cy="80" r="70"/><path class="k-fuell" d="${ausschnitt(stufe)}"/></svg>`
/** Knopf mit Kugel und Name; öffnet das Phasenmenü (siehe aktionen.ts) */
export const stufenKnopf = (v: Stand, text = true) =>
  `<button class="stufe${text ? '' : ' nur-kugel'}" data-stufe-von="${v.id}" aria-haspopup="menu" aria-label="Phase von ${esc(v.titel)}: ${STUFEN[v.stufe].name}. Ändern">${kugel(v.stufe, '', `data-kugel="${v.id}"`)}${text ? `<span>${STUFEN[v.stufe].name}</span>` : ''}</button>`
export const avatar = (id: string) => `<span class="avatar" data-p="${id}" title="${person(id).name}">${kuerzel(id)}</span>`
export const bereich = (id: string) => `<span class="bereich"><i class="farbe" data-b="${id}"></i>${bereichName(id)}</span>`
export const markiere = (t: string, q: string) => {
  const w = q.trim().split(/\s+/).filter(Boolean).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!w.length) return esc(t)
  return t.split(new RegExp(`(${w.join('|')})`, 'gi')).map((s, i) => (i % 2 ? `<mark>${esc(s)}</mark>` : esc(s))).join('')
}
export const link = (v: { id: string }) => `${BASIS}projekte/${v.id}/`
export const spaet = (v: Stand) => v.ueberfaellig ? `<span class="spaet" title="${STUFEN[v.stufe + 1].name} war für den ${datum(v.ueberfaellig)} geplant">${icon('uhr')}<span>${dauer(tage(v.ueberfaellig, HEUTE))}<span class="v-lang"> im Verzug</span></span></span>` : ''
export const umschalterText = (art: 'merken' | 'vergleichen', an: boolean) => (art === 'merken' ? (an ? 'Von der Merkliste nehmen' : 'Merken') : an ? 'Aus dem Vergleich nehmen' : 'Vergleichen')
export const umschalter = (art: 'merken' | 'vergleichen', v: Stand, an: boolean) => {
  const n = umschalterText(art, an)
  return `<button class="rund" data-${art}="${v.id}" aria-pressed="${an}" title="${n}" aria-label="${n}: ${esc(v.titel)}">${icon(art === 'merken' ? 'merken' : 'vergleich')}</button>`
}
type Wahl = { q?: string; gemerkt?: string[]; verglichen?: string[] }
/** Textstelle rund um den ersten Treffer, wenn er nicht schon in Titel oder Kurztext steht */
export function fundstelle(v: Stand, q: string) {
  const w = q.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const offen = w.find((s) => !`${v.titel} ${v.kurz}`.toLowerCase().includes(s))
  if (!offen) return v.kurz
  const t = [...v.text, v.ziel, `${person(v.person).name}, ${bereichName(v.bereich)}, ${v.standort}`, ...v.meilensteine.map((m) => m.t)].find((s) => s.toLowerCase().includes(offen))
  if (!t) return v.kurz
  const p = t.toLowerCase().indexOf(offen), a = p < 50 ? 0 : t.indexOf(' ', p - 45) + 1
  return (a ? '… ' : '') + t.slice(a, a + 150) + (a + 150 < t.length ? ' …' : '')
}
export const karte = (v: Stand, w: Wahl = {}, bild: string) => `<li class="karte" data-id="${v.id}">
  <div class="karte-bild"><img src="${bild}" alt="" width="1200" height="675" loading="lazy"></div>
  <div class="karte-knoepfe">${umschalter('merken', v, !!w.gemerkt?.includes(v.id))}${umschalter('vergleichen', v, !!w.verglichen?.includes(v.id))}</div>
  <h2><a href="${link(v)}">${markiere(v.titel, w.q ?? '')}</a></h2>
  <p>${markiere(fundstelle(v, w.q ?? ''), w.q ?? '')}</p>
  <div class="karte-fuss">${stufenKnopf(v)}${spaet(v) || bereich(v.bereich)}${avatar(v.person)}</div>
</li>`
export const tabelle = (l: Stand[], w: Wahl = {}) => `<table class="tabelle"><thead><tr><th>Projekt</th><th>Phase</th><th>Bereich</th><th aria-label="Verantwortlich"><span class="breit">Verantwortlich</span><span class="schmal">Wer</span></th><th class="z">Budget</th><th class="z" aria-label="Jährlicher Nutzen"><span class="breit">Jährlicher Nutzen</span><span class="schmal">Nutzen/Jahr</span></th><th>Nächste Phase</th><th><span class="nur-vorlesen">Aktionen</span></th></tr></thead><tbody>${l.map((v) => `<tr data-id="${v.id}">
  <td class="t-titel"><a href="${link(v)}">${markiere(v.titel, w.q ?? '')}</a>${w.q?.trim() && !w.q.trim().toLowerCase().split(/\s+/).every((s) => v.titel.toLowerCase().includes(s)) ? `<small>${markiere(fundstelle(v, w.q), w.q)}</small>` : ''}</td><td>${stufenKnopf(v)}</td><td>${bereich(v.bereich)}</td><td><span class="person">${avatar(v.person)}<span class="p-name">${markiere(person(v.person).name, w.q ?? '')}</span></span></td>
  <td class="z">${euro(v.budget)}</td><td class="z">${euro(v.nutzen)}</td><td>${spaet(v) || (v.stufe < 4 ? datumKurz(v.termine[v.stufe + 1]) : '<span class="leise">Abgeschlossen</span>')}</td>
  <td class="t-knoepfe">${umschalter('merken', v, !!w.gemerkt?.includes(v.id))}${umschalter('vergleichen', v, !!w.verglichen?.includes(v.id))}</td></tr>`).join('')}</tbody></table>`
export const board = (l: Stand[], w: Wahl = {}) => `<div class="board">${STUFEN.map((s, i) => { const d = l.filter((v) => v.stufe === i); return `<section class="spalte" data-spalte="${i}" aria-label="${s.name}">
  <header>${kugel(i)}<h2>${s.name}</h2><span class="zahl">${d.length}</span></header>
  <ul>${d.map((v) => `<li class="bk" data-id="${v.id}">
    <a href="${link(v)}" draggable="false">${markiere(v.titel, w.q ?? '')}</a>
    ${v.ueberfaellig ? spaet(v) : `<span class="bk-termin">${v.stufe < 4 ? `<span class="lang">${STUFEN[v.stufe + 1].name} </span>ab ${datumKurz(v.termine[v.stufe + 1])}` : `Seit ${datumKurz(v.termine[4])}`}</span>`}
    <div class="bk-fuss">${stufenKnopf(v, false)}${bereich(v.bereich)}${avatar(v.person)}</div></li>`).join('')}${d.length ? '' : `<li class="spalte-leer">${s.was} Karte hierher ziehen.</li>`}</ul></section>` }).join('')}</div>`
export const mini = (v: Stand, bild: string, grund = '') => `<li class="mini"><a href="${link(v)}"><img src="${bild}" alt="" width="1200" height="675" loading="lazy"><b>${esc(v.titel)}</b><span class="mini-fuss">${kugel(v.stufe, '', `data-kugel="${v.id}"`)}${STUFEN[v.stufe].name}</span>${grund ? `<small>${esc(grund)}</small>` : ''}</a></li>`

export const verlauf = (v: Stand) => `<ol class="verlauf">${STUFEN.map((s, i) => {
  const da = i <= v.stufe, naechste = i === v.stufe + 1
  const zeitraum = i < v.stufe ? (v.termine[i] < v.termine[i + 1] ? dauer(tage(v.termine[i], v.termine[i + 1])) : '') : i === v.stufe && i < 4 ? seit(tage(v.termine[i], HEUTE)) : ''
  return `<li class="${i === v.stufe ? 'jetzt' : da ? 'war' : 'kommt'}"${i === v.stufe ? ' aria-current="step"' : ''}>${kugel(i, 'gross')}<b>${s.name}</b><time datetime="${v.termine[i]}">${da ? '' : 'geplant '}${datumKurz(v.termine[i])}</time>${zeitraum ? `<span class="spanne">${zeitraum}</span>` : ''}<p>${da ? esc(v.notizen[i] ?? '') : naechste && v.ueberfaellig ? 'Termin verstrichen' : ''}</p></li>`
}).join('')}</ol>`
export const meilensteine = (v: Stand) => `<ul class="meilensteine">${v.meilensteine.map((m, i) => `<li><label><input type="checkbox" data-meilenstein="${i}" ${m.fertig ? 'checked' : ''}><span class="kasten">${icon('haken')}</span><span class="m-text">${esc(m.t)}</span><time class="${!m.fertig && m.am < HEUTE ? 'zu-spaet' : ''}" datetime="${m.am}">${datumKurz(m.am)}</time></label></li>`).join('')}</ul>`
export const stufenTafel = (v: Stand) => `<div class="tafel">${kugel(v.stufe, 'riesig', `data-kugel="${v.id}"`)}<div><b>${STUFEN[v.stufe].name}</b><span>${v.stufe < 4 ? `seit ${datumKurz(v.termine[v.stufe])}` : `seit ${datumKurz(v.termine[4])}, abgeschlossen`}</span></div>
  ${v.stufe < 4 ? `<button class="knopf haupt" data-weiter="${v.id}">Weiter zu ${STUFEN[v.stufe + 1].name}</button>` : ''}<button class="knopf" data-stufe-von="${v.id}" aria-haspopup="menu">Phase wählen</button>${spaet(v)}</div>`

export type Zeile = [string, (v: Stand) => string]
export const VERGLEICHSZEILEN: Zeile[] = [
  ['Bereich', (v) => bereich(v.bereich)], ['Verantwortlich', (v) => `<span class="person">${avatar(v.person)}${person(v.person).name}</span>`], ['Standort', (v) => v.standort],
  ['Ziel', (v) => esc(v.ziel)], ['Budget', (v) => euro(v.budget)], ['Ausgegeben', (v) => euro(v.ausgegeben)], ['Jährlicher Nutzen', (v) => euro(v.nutzen)], ['Amortisation', (v) => `nach ${amortText(v)}`],
  ['Begonnen', (v) => datumKurz(v.termine[0])], ['Im Betrieb', (v) => (v.stufe === 4 ? `seit ${datumKurz(v.termine[4])}` : `geplant ${datumKurz(v.termine[4])}`)], ['Verzug', (v) => spaet(v) || 'Keiner'],
  ['Meilensteine', (v) => `${v.meilensteine.filter((m) => m.fertig).length} von ${v.meilensteine.length} erledigt`],
]
export const aehnliche = (v: Stand, l: Stand[]) => l.filter((o) => o.id !== v.id).map((o) => ({ o, gleich: o.themen.filter((t) => v.themen.includes(t)), p: o.themen.filter((t) => v.themen.includes(t)).length * 2 + (o.bereich === v.bereich ? 1 : 0) })).sort((a, b) => b.p - a.p || a.o.nr - b.o.nr).slice(0, 3)
export const THEMEN: Record<string, string> = { daten: 'Daten', wartung: 'Wartung', kunde: 'Kundennutzen', energie: 'Energie', geraet: 'Gerätebau', messung: 'Messtechnik', automatisierung: 'Automatisierung', material: 'Material', halle: 'Halle', planung: 'Planung', umwelt: 'Umwelt', mieten: 'Mietmodell' }
export { BEREICHE, STUFEN }
