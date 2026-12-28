// Board: Nach einem Phasenwechsel fliegt die Karte an ihren Platz, die anderen rücken sichtbar auf oder machen Platz
import { $$ } from './ui'

const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const WEICH = 'cubic-bezier(.2, 0, 0, 1)'
let landen: (() => void) | null = null

/** Kopie der Karte, die über dem Board schwebt */
export function alsGeist(k: HTMLElement) {
  const g = k.cloneNode(true) as HTMLElement
  g.classList.remove('gezogen', 'landet'); g.classList.add('geist'); g.style.width = `${k.offsetWidth}px`
  g.setAttribute('aria-hidden', 'true'); g.removeAttribute('data-id'); g.inert = true
  document.body.append(g)
  return g
}
const spalteVon = (k: HTMLElement) => k.closest<HTMLElement>('.spalte')!.dataset.spalte!
const karten = (ort: HTMLElement) => $$('.bk', ort).map((el) => ({ id: el.dataset.id!, el, r: el.getBoundingClientRect(), spalte: spalteVon(el) }))

/** Lässt den Geist zur Karte fliegen und dort liegen; bis dahin bleibt ihr Platz leer */
export function lande(geist: HTMLElement, k: HTMLElement | null, leuchten = true) {
  landen?.()
  if (!k || ruhig()) return geist.remove()
  const r = k.getBoundingClientRect()
  const flug = geist.animate({ transform: `translate(${r.left}px, ${r.top}px) rotate(0deg)` }, { duration: 340, easing: WEICH, fill: 'forwards' })
  k.classList.add('landet')
  const fertig = () => {
    if (landen !== fertig) return
    landen = null; flug.cancel(); geist.remove(); k.classList.remove('landet')
    if (leuchten) k.animate([{ boxShadow: '0 0 0 2px var(--marke)' }, { boxShadow: '0 0 0 2px var(--marke)', offset: 0.35 }, {}], { duration: 900, easing: 'ease-out' })
  }
  landen = fertig
  flug.onfinish = fertig
}

/** Führt `zeichne` aus und bewegt alle Karten vom alten an den neuen Platz. `geist`: die Karte, die gerade an der Maus hing */
export function gleite(ort: HTMLElement, zeichne: () => void, geist: HTMLElement | null) {
  if (ruhig()) { geist?.remove(); return zeichne() }
  landen?.()
  const vor = new Map(karten(ort).map((k) => [k.id, k]))
  zeichne()
  const gewechselt = $$('.bk', ort).filter((k) => vor.has(k.dataset.id!) && vor.get(k.dataset.id!)!.spalte !== spalteVon(k))
  const neu = gewechselt.length === 1 ? gewechselt[0] : null
  // Einsortiert wird nach der gewählten Reihenfolge, das kann weit unten sein: dorthin rollen, damit man die Karte ankommen sieht
  neu?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
  for (const { id, el, r } of karten(ort)) {
    const a = vor.get(id)
    if (!a || el === neu || a.r.left !== r.left || a.r.top === r.top) continue
    el.animate([{ transform: `translateY(${a.r.top - r.top}px)` }, { transform: 'none' }], { duration: 300, easing: WEICH })
  }
  if (!neu) return geist?.remove()
  if (!geist) {
    const a = vor.get(neu.dataset.id!)!
    geist = alsGeist(a.el); geist.style.width = `${a.r.width}px`; geist.style.transform = `translate(${a.r.left}px, ${a.r.top}px)`
  }
  lande(geist, neu)
}
