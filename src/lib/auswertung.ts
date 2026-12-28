import { BEREICHE, HEUTE, STUFEN, bereichName } from '../data/stammdaten'
import './app'
import { amortText, datumKurz, dauer, esc, euro, seit, tage, zahl } from './format'
import { $, $$, tippsIn } from './ui'
import { kugel, link } from './vorlagen'
import * as z from './zustand'
const MON = 30.44
let ber = new URLSearchParams(location.search).get('bereich') ?? ''
if (!BEREICHE.some((b) => b.id === ber)) ber = ''
const JETZT = 7 // Platz des laufenden Quartals: sieben davor, vier danach
let quartal = JETZT
const QUARTALE = Array.from({ length: 12 }, (_, i) => { const n = +HEUTE.slice(0, 4) * 4 + Math.floor((+HEUTE.slice(5, 7) - 1) / 3) + i - JETZT, j = Math.floor(n / 4), q = (n % 4) + 1, name = `Q${q} ${j}`; return { name, q, j, ende: i === JETZT ? HEUTE : `${j}-${['03-31', '06-30', '09-30', '12-31'][q - 1]}`, plan: i > JETZT, titel: i === JETZT ? `${name}, Stand heute` : `Ende ${name}${i > JETZT ? ', geplant' : ''}` } })
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0 }
const stufeAm = (v: z.Stand, q: (typeof QUARTALE)[number]) => { let s = -1; v.termine.forEach((t, i) => { if (t <= q.ende && (q.plan || i <= v.stufe)) s = i }); return q.plan ? Math.max(s, v.stufe) : s }
const tab = (kopf: string[], zeilen: string[][]) => `<table class="tabelle schlank"><thead><tr>${kopf.map((k, i) => `<th class="${i ? 'z' : ''}">${k}</th>`).join('')}</tr></thead><tbody>${zeilen.map((r) => `<tr>${r.map((c, i) => `<td class="${i ? 'z' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`
type Kasten = [number, number, number, number]
/** Legt eine Beschriftung an die erste freie Stelle, sonst entfällt sie (Hinweis und Tabelle nennen den Namen) */
function platz(belegt: Kasten[], stellen: [number, number, 'start' | 'end' | 'middle'][], text: string, rechts: number, links = 0) {
  const b = text.length * 7.1
  for (const [x, y, a] of stellen) {
    const l = a === 'start' ? x : a === 'end' ? x - b : x - b / 2, k: Kasten = [l, y - 11, l + b, y + 4]
    if (k[0] < links || k[2] > rechts || belegt.some((o) => k[0] < o[2] && k[2] > o[0] && k[1] < o[3] && k[3] > o[1])) continue
    belegt.push(k); return `<text class="name" x="${x}" y="${y}" text-anchor="${a}">${esc(text)}</text>`
  }
  return ''
}
const name = (v: z.Stand) => `<a href="${link(v)}">${esc(v.titel)}</a>`

function zeichne() {
  const alle = z.alle(), l = alle.filter((v) => !ber || v.bereich === ber)
  for (const b of $$('#a-bereich button')) b.setAttribute('aria-pressed', String(b.dataset.wert === ber))
  stau(alle, l); nutzen(l); bestand(l)
}
/* 1 – Wie lange liegt ein Projekt schon in seiner Phase, verglichen mit dem Üblichen? */
function stau(alle: z.Stand[], l: z.Stand[]) {
  const ort = $('#stau .d-bild'), B = ort.clientWidth, li = 92, re = 24, ZH = 62, H = 4 * ZH + 34
  const ueblich = [0, 1, 2, 3].map((i) => median(alle.filter((v) => v.stufe > i).map((v) => tage(v.termine[i], v.termine[i + 1]))) / MON)
  const d = l.filter((v) => v.stufe < 4).map((v) => { const m = tage(v.termine[v.stufe], HEUTE) / MON; return { v, m, lang: m > ueblich[v.stufe] } }).sort((a, b) => a.m - b.m)
  const max = Math.max(8, Math.ceil((Math.max(...d.map((x) => x.m), ...ueblich) + 0.25) / 2) * 2), X = (m: number) => li + (m / max) * (B - li - re)
  const n = d.filter((x) => x.lang).length
  $('#stau-t').textContent = n ? `${n === 1 ? 'Ein Projekt steckt' : `${n} Projekte stecken`} länger in der Phase als üblich` : 'Kein Projekt steckt länger in der Phase als üblich'
  let s = '', namen = ''; const belegt: Kasten[] = []
  for (let m = 0; m <= max; m += 2) s += `<line class="gitter" x1="${X(m)}" x2="${X(m)}" y1="4" y2="${4 * ZH}"/><text class="achse" x="${X(m)}" y="${4 * ZH + 20}" text-anchor="${m === max ? 'end' : 'middle'}">${m === max ? `${m} Monate` : m}</text>`
  for (let i = 0; i < 4; i++) {
    const y = i * ZH + ZH / 2 + 4; let letzte: { x: number; e: number }[] = []
    s += `<text class="reihe" x="0" y="${y + 4}">${STUFEN[i].name}</text><line class="${i === 3 ? 'achslinie' : 'gitter'}" x1="${li}" x2="${B - re}" y1="${y + ZH / 2 - 2}" y2="${y + ZH / 2 - 2}"/><line class="referenz" x1="${X(ueblich[i])}" x2="${X(ueblich[i])}" y1="${y - 24}" y2="${y + 24}"/><text class="achse" x="${X(ueblich[i]) + 6}" y="${y - 16}">${i ? '' : 'üblich '}${zahl(ueblich[i], 1)}</text>`
    belegt.push([X(ueblich[i]) - 3, y - 26, X(ueblich[i]) + (i ? 30 : 66), y - 12])
    const reihe = d.filter((q) => q.v.stufe === i)
    for (const [j, p] of reihe.entries()) {
      const x = X(p.m); let e = 0; while (letzte.some((o) => o.e === e && x - o.x < 17)) e++
      letzte.push({ x, e }); const yy = y + 3 + (e % 2 ? -1 : 1) * Math.ceil(e / 2) * 15
      s += `<a href="${link(p.v)}" class="punkt ${p.lang ? 'lang' : ''}" data-tipp="${p.v.id}" aria-label="${esc(p.v.titel)}, ${seit(tage(p.v.termine[i], HEUTE))} in ${STUFEN[i].name}"><circle class="treff" cx="${x}" cy="${yy}" r="13"/><circle cx="${x}" cy="${yy}" r="6"/></a>`
      belegt.push([x - 8, yy - 8, x + 8, yy + 8])
      // Reicht der Name bis unter den nächsten Punkt, endet er lieber unter dem eigenen
      const eng = reihe[j + 1] && x + p.v.titel.length * 3.55 > X(reihe[j + 1].m) - 8
      if (p.lang) namen += platz(belegt, [...(eng ? [[x + 8, yy + 22, 'end'] as [number, number, 'end']] : []), [x, yy + 22, 'middle'], [x, yy - 12, 'middle'], [x + 14, yy + 4, 'start'], [x + 8, yy + 22, 'end']], p.v.titel, B + 24, li)
    }
  }
  ort.innerHTML = `<svg width="${B}" height="${H}" role="group" aria-label="Verweildauer je Phase">${s}${namen}</svg><p class="legende"><span><i class="lp lang"></i>länger als üblich</span><span><i class="lp"></i>bisher im üblichen Rahmen</span></p>`
  $('#stau-w').innerHTML = tab(['Projekt', 'Phase', 'Bisher', 'Üblich'], [...d].reverse().map((p) => [name(p.v), STUFEN[p.v.stufe].name, dauer(tage(p.v.termine[p.v.stufe], HEUTE)), dauer(ueblich[p.v.stufe] * MON)]))
}
/* 2 – Budget gegen Nutzen, mit Linien gleicher Rückzahldauer */
function nutzen(l: z.Stand[]) {
  const ort = $('#nutzen .d-bild'), B = ort.clientWidth, H = 400, li = 62, re = 66, ob = 14, un = 44
  const x0 = 20, x1 = 1000, y0 = 40, y1 = 700, lg = Math.log2
  const X = (b: number) => li + (lg(b / x0) / lg(x1 / x0)) * (B - li - re), Y = (n: number) => H - un - (lg(n / y0) / lg(y1 / y0)) * (H - un - ob)
  const beste = [...l].sort((a, b) => a.budget / a.nutzen - b.budget / b.nutzen), rasch = l.filter((v) => v.budget <= v.nutzen).length
  $('#nutzen-t').textContent = l.length ? `${rasch} von ${l.length} Projekten ${rasch === 1 ? 'verdient' : 'verdienen'} ihr Budget in einem Jahr zurück` : 'Keine Projekte in diesem Bereich'
  let s = ''
  for (const b of [25, 50, 100, 200, 400, 800]) s += `<line class="gitter" x1="${X(b)}" x2="${X(b)}" y1="${ob}" y2="${H - un}"/><text class="achse" x="${X(b)}" y="${H - un + 18}" text-anchor="middle">${b}</text>`
  for (const n of [50, 100, 200, 400]) s += `<line class="gitter" x1="${li}" x2="${B - re}" y1="${Y(n)}" y2="${Y(n)}"/><text class="achse" x="${li - 10}" y="${Y(n) + 4}" text-anchor="end">${n}</text>`
  s += `<text class="achse" x="${B - re}" y="${H - 6}" text-anchor="end">Budget in Tausend Euro</text><text class="achse" x="${li + 6}" y="${ob + 8}">Jährlicher Nutzen in Tausend Euro</text>`
  for (const [j, t] of [[0.5, '½ Jahr'], [1, '1 Jahr'], [2, '2 Jahre']] as const) { const a = Math.max(x0, y0 * j), e = Math.min(x1, y1 * j); s += `<line class="referenz" x1="${X(a)}" y1="${Y(a / j)}" x2="${X(e)}" y2="${Y(e / j)}"/><text class="achse stark" x="${X(e) + (e < x1 ? 0 : 6)}" y="${Y(e / j) + (e < x1 ? -3 : 4)}" text-anchor="${e < x1 ? 'middle' : 'start'}">${t}</text>` }
  const belegt: Kasten[] = l.map((v) => [X(v.budget) - 12, Y(v.nutzen) - 12, X(v.budget) + 12, Y(v.nutzen) + 12])
  const nah = new Set([...beste.slice(0, 2), ...beste.slice(-1), ...[...l].sort((a, b) => b.nutzen - a.nutzen).slice(0, 2)].map((v) => v.id))
  for (const v of l) { const x = X(v.budget), y = Y(v.nutzen); s += `<a href="${link(v)}" class="kpunkt" data-tipp="${v.id}" aria-label="${esc(v.titel)}: Budget ${euro(v.budget)}, jährlicher Nutzen ${euro(v.nutzen)}"><circle class="treff" cx="${x}" cy="${y}" r="15"/><circle class="hof" cx="${x}" cy="${y}" r="11"/><g transform="translate(${x - 9} ${y - 9})">${kugel(v.stufe).replace('<svg ', '<svg width="18" height="18" ')}</g>${nah.has(v.id) ? platz(belegt, [[x + 15, y + 4, 'start'], [x - 15, y + 4, 'end'], [x, y - 16, 'middle'], [x, y + 25, 'middle']], v.titel, B - re + 40, li) : ''}</a>` }
  ort.innerHTML = `<svg width="${B}" height="${H}" role="group" aria-label="Budget und Nutzen">${s}</svg><p class="legende">${STUFEN.map((t, i) => `<span>${kugel(i)}${t.name}</span>`).join('')}</p>`
  $('#nutzen-w').innerHTML = tab(['Projekt', 'Budget', 'Jährlicher Nutzen', 'Amortisation'], beste.map((v) => [name(v), euro(v.budget), euro(v.nutzen), `nach ${amortText(v)}`]))
}
/* 3 – Bestand je Phase über die Quartale, Betrieb unten */
function bestand(l: z.Stand[]) {
  const ort = $('#bestand .d-bild'), B = ort.clientWidth, H = 430, li = 30, un = 44, ob = 30, max = Math.max(4, l.length), Y = (n: number) => H - un - (n / max) * (H - un - ob), W = (B - li) / 12, b = Math.min(40, W * 0.62)
  const w = QUARTALE.map((q) => STUFEN.map((_, i) => l.filter((v) => stufeAm(v, q) === i)))
  const hJ = w[JETZT][4].length, pJ = w[11][4].length
  $('#bestand-t').textContent = pJ > hJ ? `Bis Ende ${QUARTALE[11].name} ${pJ - hJ === 1 ? 'soll ein weiteres Projekt' : `sollen ${pJ - hJ} weitere Projekte`} in Betrieb gehen` : `Bis Ende ${QUARTALE[11].name} ${hJ === 1 ? 'bleibt ein Projekt' : `bleiben ${hJ} Projekte`} im Betrieb`
  const st = max > 12 ? 6 : max > 6 ? 2 : 1; let s = ''
  for (let n = 0; n <= max; n += st) s += `<line class="${n ? 'gitter' : 'achslinie'}" x1="${li}" x2="${B}" y1="${Y(n)}" y2="${Y(n)}"/><text class="achse" x="${li - 8}" y="${Y(n) + 4}" text-anchor="end">${n}</text>`
  QUARTALE.forEach((q, i) => {
    const x = li + i * W + (W - b) / 2; let n = 0, r = ''
    for (let k = 4; k >= 0; k--) { const m = w[i][k].length; if (!m) continue; const y = Y(n + m), h = Y(n) - y; r += `<rect class="s${k}" x="${x}" y="${y + 1}" width="${b}" height="${Math.max(1, h - 2)}" rx="2.5"/>`; n += m }
    s += `<g class="saeule ${q.plan ? 'plan' : ''}" data-q="${i}" data-tipp="${i}" tabindex="${i === quartal ? 0 : -1}" role="button" aria-pressed="${i === quartal}" aria-label="${q.titel}: ${STUFEN.map((t, k) => `${t.name} ${w[i][k].length}`).join(', ')}"><rect class="feld" x="${li + i * W + 2}" y="${ob - 8}" width="${W - 4}" height="${H - un - ob + 34}" rx="7"/>${r}<text class="achse" x="${x + b / 2}" y="${H - un + 18}" text-anchor="middle">Q${q.q}</text></g>${q.q === 1 || !i ? `<text class="achse stark" x="${li + i * W + W / 2}" y="${H - 6}" text-anchor="middle">${q.j}</text>` : ''}`
  })
  const xh = li + (JETZT + 1) * W; s += `<line class="heutelinie" x1="${xh}" x2="${xh}" y1="4" y2="${H - un}"/><text class="heutetext" x="${xh + 7}" y="14">Plan ab heute</text>`
  ort.innerHTML = `<svg width="${B}" height="${H}" role="group" aria-label="Bestand je Quartal">${s}</svg><p class="legende">${STUFEN.map((t, i) => `<span><i class="lq s${i}"></i>${t.name}</span>`).join('')}</p>`
  const q = QUARTALE[quartal]
  $('#bestand-liste').innerHTML = `<h3>${q.titel}</h3>` + ([4, 3, 2, 1, 0].filter((k) => w[quartal][k].length).map((k) => `<div>${kugel(k)}<b>${STUFEN[k].name}</b><span class="zahl">${w[quartal][k].length}</span><p>${w[quartal][k].map(name).join(', ')}</p></div>`).join('') || '<p>Zu dieser Zeit lief hier noch kein Projekt.</p>')
  $('#bestand-w').innerHTML = tab(['Ende', ...STUFEN.map((t) => t.name), 'Summe'], QUARTALE.map((x, i) => [`${x.name}${x.plan ? ' (Plan)' : i === JETZT ? ' (heute)' : ''}`, ...w[i].map((a) => String(a.length)), String(w[i].reduce((a, c) => a + c.length, 0))]))
}
$('#a-bereich').addEventListener('click', (e) => { const w = (e.target as Element).closest<HTMLElement>('[data-wert]')?.dataset.wert; if (w === undefined) return; ber = w; history.replaceState(null, '', location.pathname + (ber ? `?bereich=${ber}` : '')); zeichne() })
for (const b of $$('[data-tabelle]')) b.addEventListener('click', () => { const w = $(`#${b.dataset.tabelle}-w`), d = $(`#${b.dataset.tabelle}`); w.hidden = !w.hidden; d.classList.toggle('als-tabelle', !w.hidden); b.textContent = w.hidden ? 'Als Tabelle' : 'Als Diagramm'; b.setAttribute('aria-expanded', String(!w.hidden)); if (w.hidden) zeichne() })
const waehle = (i: number) => { quartal = i; zeichne(); $(`[data-q="${i}"]`).focus() }
$('#bestand .d-bild').addEventListener('click', (e) => { const g = (e.target as Element).closest<SVGElement>('[data-q]'); if (g) waehle(+g.dataset.q!) })
$('#bestand .d-bild').addEventListener('keydown', (e) => { if (!(e.target as Element).closest('[data-q]')) return; const i = e.key === 'ArrowRight' ? Math.min(11, quartal + 1) : e.key === 'ArrowLeft' ? Math.max(0, quartal - 1) : -1; if (i >= 0) { e.preventDefault(); waehle(i) } })
const vt = (v: z.Stand, zeilen: string[]) => `<b>${esc(v.titel)}</b>${zeilen.map((t) => `<span>${t}</span>`).join('')}`
tippsIn($('#stau .d-bild'), (e) => { const v = z.finde(e.dataset.tipp!)!; return vt(v, [`${dauer(tage(v.termine[v.stufe], HEUTE))} in ${STUFEN[v.stufe].name}, seit ${datumKurz(v.termine[v.stufe])}`, bereichName(v.bereich)]) })
tippsIn($('#nutzen .d-bild'), (e) => { const v = z.finde(e.dataset.tipp!)!; return vt(v, [`${euro(v.nutzen)} jährlicher Nutzen`, `${euro(v.budget)} Budget`, `Amortisation nach ${amortText(v)}`]) })
tippsIn($('#bestand .d-bild'), (e) => { const q = QUARTALE[+e.dataset.tipp!], l = z.alle().filter((v) => !ber || v.bereich === ber); return `<b>${q.titel}</b>${[4, 3, 2, 1, 0].map((k) => `<span class="t-zeile">${kugel(k)}<strong>${l.filter((v) => stufeAm(v, q) === k).length}</strong>${STUFEN[k].name}</span>`).join('')}` })
let br = $('.a-innen').clientWidth; zeichne()
new ResizeObserver(() => { const b = $('.a-innen').clientWidth; if (Math.abs(b - br) > 2) { br = b; zeichne() } }).observe($('.a-innen'))
z.beiWechsel((w) => { if (w === 'stufen' || !w) zeichne() })
