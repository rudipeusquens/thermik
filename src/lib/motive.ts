// Zeichnet die Projektbilder: isometrische Szenen auf einfarbigem Grund. Wird nur beim Bauen gebraucht (src/pages/bilder/[datei].svg.ts).
// Licht für alle Bilder gleich: Es kommt von links oben, jeder Körper wirft seinen Schatten von selbst (siehe steht()).
type Grund = { grund: string; boden: string; koerper: string; dunkel: string; hell: string; linie: string; warm: string }
type Farben = Grund & { schatten: string; nacht: boolean }
const T: Record<string, [Grund, Grund]> = {
  produkt: [
    { grund: '#cfe6df', boden: '#b9d9d0', koerper: '#1d8272', dunkel: '#0b4f45', hell: '#f3fbf8', linie: '#5fa898', warm: '#ef7d55' },
    { grund: '#0e5247', boden: '#13604f', koerper: '#d7efe8', dunkel: '#7db9ab', hell: '#ffffff', linie: '#3c9080', warm: '#ff9a73' }],
  fertigung: [
    { grund: '#f3e2b8', boden: '#ead49d', koerper: '#d59a2b', dunkel: '#8a5b10', hell: '#fffaf0', linie: '#c39a48', warm: '#d9502f' },
    { grund: '#6d4a12', boden: '#7d571a', koerper: '#f3dba4', dunkel: '#c39a48', hell: '#fffaf0', linie: '#a77d31', warm: '#ff9a6b' }],
  service: [
    { grund: '#d2e2f2', boden: '#bdd3e9', koerper: '#3a78b5', dunkel: '#1b4a7a', hell: '#f6faff', linie: '#7ba6cf', warm: '#ee7a55' },
    { grund: '#1b4570', boden: '#225180', koerper: '#d5e5f5', dunkel: '#86acd2', hell: '#ffffff', linie: '#4c7fae', warm: '#ff9a77' }],
  logistik: [
    { grund: '#f5d9ce', boden: '#edc5b6', koerper: '#c9603f', dunkel: '#7f3019', hell: '#fff7f3', linie: '#d3927b', warm: '#1d8272' },
    { grund: '#74301d', boden: '#843b26', koerper: '#f7d8cc', dunkel: '#d3927b', hell: '#fff7f3', linie: '#ab5e47', warm: '#7fd0bd' }],
  vertrieb: [
    { grund: '#e4dbef', boden: '#d5c8e5', koerper: '#7f5ba6', dunkel: '#4c3069', hell: '#fbf8ff', linie: '#ab92c6', warm: '#ee7a55' },
    { grund: '#472d63', boden: '#533872', koerper: '#e4d8f1', dunkel: '#a98fc6', hell: '#ffffff', linie: '#7b5c9b', warm: '#ff9a77' }],
}
const B = 1200, H = 675, C = Math.cos(Math.PI / 6)
const r1 = (n: number) => Math.round(n * 10) / 10
function mix(a: string, b: string, t: number) {
  const z = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)
  return '#' + [0, 1, 2].map((i) => Math.round(z(a, i) * (1 - t) + z(b, i) * t).toString(16).padStart(2, '0')).join('')
}
/** Schattenversatz je Höheneinheit */
const LX = 0.46, LY = -0.13
function huelle(p: [number, number][]) {
  const s = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), kreuz = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const halb = (l: [number, number][]) => { const h: [number, number][] = []; for (const q of l) { while (h.length > 1 && kreuz(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q) } h.pop(); return h }
  return [...halb(s), ...halb(s.reverse())]
}
function zufall(seed: number) { let s = seed * 7919 + 13; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

/** Umriss der zuletzt gezeichneten Szene (ohne Schatten), zum Einmitten */
let kasten: [number, number, number, number] | null = null, messen = true

function szene(f: Farben, s = 62, ox = B / 2, oy = 300) {
  kasten = [1e9, 1e9, -1e9, -1e9]; messen = true
  const P = (x: number, y: number, z = 0): [number, number] => {
    const a = r1(ox + (x - y) * C * s), b = r1(oy + (x + y) * 0.5 * s - z * s)
    if (messen && kasten) kasten = [Math.min(kasten[0], a), Math.min(kasten[1], b), Math.max(kasten[2], a), Math.max(kasten[3], b)]
    return [a, b]
  }
  // Schatten: Körper melden sich beim Zeichnen, steht() legt alle zusammen als eine Fläche darunter (nichts wird doppelt dunkel)
  let wurf: { ebene: number; teile: string[] } | null = null
  const still = <R,>(tu: () => R) => { const m = messen; messen = false; const e = tu(); messen = m; return e }
  const wirf = (ecken: [number, number][], z0: number, h: number) => {
    if (!wurf || z0 + h <= wurf.ebene) return
    const a = Math.max(0, z0 - wurf.ebene), b = z0 + h - wurf.ebene, w = wurf
    const u = huelle(ecken.flatMap(([x, y]) => [a, b].map((n): [number, number] => [x + LX * n, y + LY * n])))
    still(() => w.teile.push(`<path d="M${u.map(([x, y]) => P(x, y, w.ebene).join(' ')).join('L')}Z"/>`))
  }
  /** Zeichnet, was auf einer Höhe steht, samt Schatten auf dieser Ebene */
  const steht = (ebene: number, zeichne: () => string) => {
    const vor = wurf, w = (wurf = { ebene, teile: [] as string[] }), innen = zeichne(); wurf = vor
    return `<g fill="${f.schatten}" stroke="none" opacity=".2">${w.teile.join('')}</g>${innen}`
  }
  const seite = (col: string) => (col === f.warm ? mix(col, '#000000', 0.22) : mix(col, f.dunkel, 0.5))
  const poly = (p: [number, number][], fill: string, extra = '') => `<path d="M${p.map((q) => q.join(' ')).join('L')}Z" fill="${fill}" ${extra}/>`
  /** Zeichenebene auf einer Fläche: Einheit = 1 Szenenmaß. l = linke Seite (y vorn), r = rechte Seite (x vorn), o = oben */
  const auf = (art: 'l' | 'r' | 'o', x: number, y: number, z: number, innen: string) => {
    const [e, g] = P(x, y, z)
    const m = art === 'l' ? [C * s, 0.5 * s, 0, s] : art === 'r' ? [C * s, -0.5 * s, 0, s] : [C * s, 0.5 * s, -C * s, 0.5 * s]
    return `<g transform="matrix(${m.map((n) => Math.round(n * 1000) / 1000).join(' ')} ${e} ${g})">${innen}</g>`
  }
  const quader = (x: number, y: number, z: number, b: number, t: number, h: number, col = f.koerper, rechts = seite(col)) => (wirf([[x, y], [x + b, y], [x + b, y + t], [x, y + t]], z, h),
    poly([P(x, y, z + h), P(x + b, y, z + h), P(x + b, y + t, z + h), P(x, y + t, z + h)], mix(col, f.hell, 0.42)) +
    poly([P(x, y + t, z + h), P(x + b, y + t, z + h), P(x + b, y + t, z), P(x, y + t, z)], col) +
    poly([P(x + b, y + t, z + h), P(x + b, y, z + h), P(x + b, y, z), P(x + b, y + t, z)], rechts))
  const zylinder = (x: number, y: number, z: number, r: number, h: number, col = f.koerper) => {
    wirf(Array.from({ length: 20 }, (_, i): [number, number] => [x + r * Math.cos(i * Math.PI / 10), y + r * Math.sin(i * Math.PI / 10)]), z, h)
    for (const [a, b] of [[r, -r], [-r, r], [r, r], [-r, -r]]) { P(x + a * 0.71, y + b * 0.71, z); P(x + a * 0.71, y + b * 0.71, z + h) }
    const [cx, cy] = P(x, y, z), rx = r1(r * s * 1.2247), ry = r1(rx * 0.577), hh = r1(h * s)
    return `<path d="M${cx - rx} ${r1(cy - hh)}V${cy}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}V${r1(cy - hh)}Z" fill="${col}"/>` +
      `<path d="M${cx} ${r1(cy - hh)}V${r1(cy + ry)}A${rx} ${ry} 0 0 0 ${cx + rx} ${cy}V${r1(cy - hh)}Z" fill="${mix(col, f.dunkel, 0.45)}"/>` +
      `<ellipse cx="${cx}" cy="${r1(cy - hh)}" rx="${rx}" ry="${ry}" fill="${mix(col, f.hell, 0.42)}"/>`
  }
  /** Ventilator in Einheitskoordinaten (Kreis um 0,0) für auf() */
  const rad = (cx: number, cy: number, r: number, n = 7) => `<g transform="translate(${cx} ${cy}) scale(${r})"><circle r="1" fill="${f.dunkel}"/>` +
    Array.from({ length: n }, (_, i) => `<path d="M.16 0C.3-.42.62-.6.86-.34.7-.16.5.1.16.1Z" fill="${mix(f.koerper, f.hell, 0.55)}" transform="rotate(${r1(i * 360 / n)})"/>`).join('') +
    `<circle r=".2" fill="${f.hell}"/><circle r="1" fill="none" stroke="${f.hell}" stroke-width=".07"/></g>`
  const gitter = (x: number, y: number, b: number, h: number, n: number, col = f.dunkel) =>
    Array.from({ length: n }, (_, i) => `<rect x="${x}" y="${Math.round((y + (h / n) * i) * 1000) / 1000}" width="${b}" height="${Math.round((h / n) * 550) / 1000}" fill="${col}"/>`).join('')
  const weg = (pk: [number, number, number?][], col: string, w: number, extra = '') => {
    if (wurf && w > 5) { const u = wurf; still(() => u.teile.push(`<path d="M${pk.map(([x, y, h = 0]) => { const n = Math.max(0, h - u.ebene); return P(x + LX * n, y + LY * n, u.ebene).join(' ') }).join('L')}" fill="none" stroke="${f.schatten}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`)) }
    return `<path d="M${pk.map((q) => P(...(q as [number, number, number])).join(' ')).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`
  }
  /** Trägerplatte für Karte und Messfeld, hebt sich von Grund und Aufbauten ab */
  const traeger = f.nacht ? f.dunkel : mix(f.koerper, f.hell, 0.42)
  return { traeger, P, poly, auf, quader, steht, zylinder, rad, gitter, weg }
}

type Zeichner = (f: Farben, n: number) => string
const M: Record<string, Zeichner> = {
  geraet(f) {
    const z = szene(f, 70, 610, 300)
    return z.steht(0, () => z.quader(-2.6, -1.1, 0, 5.2, 2.2, 0.18, f.dunkel) + z.quader(-2.6, -1.1, 0.18, 5.2, 2.2, 2.1) +
      z.auf('l', -2.6, 1.1, 2.28, `${z.gitter(0.25, 0.35, 1.2, 1.4, 7)}<rect x="1.75" y=".2" width="1.5" height="1.7" fill="${mix(f.koerper, f.hell, 0.18)}"/><rect x="3.45" y=".2" width="1.5" height="1.7" fill="${mix(f.koerper, f.hell, 0.18)}"/><circle cx="3.02" cy="1.05" r=".07" fill="${f.hell}"/><rect x="3.75" y=".5" width=".9" height=".5" rx=".05" fill="${f.hell}"/><circle cx="3.95" cy=".75" r=".09" fill="${f.warm}"/>`) +
      z.auf('r', 2.6, 1.1, 2.28, z.rad(1.1, 1.05, 0.82)) + z.quader(1.2, -0.5, 2.28, 0.4, 0.4, 0.35, f.hell) + z.weg([[1.4, -0.3, 2.6], [1.4, -0.3, 3.5]], f.dunkel, 6))
  },
  waermepumpe(f) {
    const z = szene(f, 74, 600, 310)
    return z.steht(0, () => z.quader(-2, -1.3, 0, 4, 2.6, 0.2, f.dunkel) + z.quader(-2, -1.3, 0.2, 4, 2.6, 1.9) +
      z.auf('o', -2, -1.3, 2.1, z.rad(1.05, 1.3, 0.86, 8) + z.rad(2.95, 1.3, 0.86, 8)) +
      z.auf('l', -2, 1.3, 2.1, z.gitter(0.25, 0.3, 3.5, 1.35, 9)) + z.auf('r', 2, 1.3, 2.1, `<rect x=".25" y=".3" width="1.1" height="1.35" fill="${f.koerper}"/><rect x=".45" y=".5" width=".7" height=".32" rx=".04" fill="${f.hell}"/>`) +
      z.weg([[2, -0.9, 0.7], [3.2, -0.9, 0.7], [3.2, -0.9, 0]], f.warm, 13) + z.weg([[2, -0.5, 0.45], [2.9, -0.5, 0.45], [2.9, -0.5, 0]], f.hell, 13))
  },
  ventilator(f) {
    const z = szene(f, 86, 600, 330)
    return z.steht(0, () => z.quader(-1.7, -0.7, 0, 3.4, 1.4, 3.3) + z.auf('l', -1.7, 0.7, 3.3, z.rad(1.7, 1.65, 1.45, 9)) + z.auf('r', 1.7, 0.7, 3.3, z.gitter(0.25, 0.4, 0.9, 2.5, 9, f.dunkel)))
  },
  kamin(f) {
    const z = szene(f, 62, 590, 350)
    return z.steht(0, () => z.quader(-3.2, -1.2, 0, 5, 2.4, 1.9) + z.auf('l', -3.2, 1.2, 1.9, `<rect x=".4" y=".5" width="1.6" height="1.4" fill="${f.dunkel}"/>${z.gitter(2.5, 0.5, 2, 0.9, 5)}`) + z.auf('r', 1.8, 1.2, 1.9, `<rect x=".5" y=".5" width="1.4" height="1.4" fill="${f.warm}"/>`) +
      z.quader(-1.7, -0.5, 1.9, 1, 1, 0.9, f.hell) + z.zylinder(-1.2, 0, 2.8, 0.32, 1.7, f.koerper) + z.weg([[-0.7, 0, 2.4], [3, 0, 2.4], [3, 0, 1.2]], f.warm, 16) + z.zylinder(3, 0, 0, 0.75, 2.2, f.koerper))
  },
  roboter(f) {
    const z = szene(f, 70, 620, 370); const g = (x: number, y: number, h: number, r: number) => { const [a, b] = z.P(x, y, h); return `<circle cx="${a}" cy="${b}" r="${r}" fill="${f.dunkel}"/><circle cx="${a}" cy="${b}" r="${r * 0.45}" fill="${f.hell}"/>` }
    const [fx, fy] = z.P(1.9, 0.6, 1.02)
    return z.steht(0, () => z.zylinder(1.9, 0.6, 0, 1.25, 0.6, mix(f.koerper, f.hell, 0.4)) + z.weg([[1.2, 0, 0.75], [2.6, 0, 0.75], [2.6, 1.2, 0.75], [1.2, 1.2, 0.75], [1.2, 0, 0.75]], f.dunkel, 15) +
      z.zylinder(-1.6, -0.6, 0, 0.75, 0.5, f.dunkel) + z.weg([[-1.6, -0.6, 0.6], [-2, -0.8, 2.9]], f.koerper, 58) + z.weg([[-2, -0.8, 2.9], [1, 0.2, 3.3]], f.koerper, 44) + z.weg([[1, 0.2, 3.3], [1.8, 0.55, 1.5]], mix(f.koerper, f.hell, 0.35), 26) + g(-1.6, -0.6, 0.6, 34) + g(-2, -0.8, 2.9, 32) + g(1, 0.2, 3.3, 24) +
      Array.from({ length: 11 }, (_, i) => { const w = (i / 11) * Math.PI * 2 + 0.3, l = 24 + (i % 3) * 16; return `<path d="M${r1(fx + Math.cos(w) * 12)} ${r1(fy + Math.sin(w) * 12)}L${r1(fx + Math.cos(w) * l)} ${r1(fy + Math.sin(w) * l)}" stroke="${f.warm}" stroke-width="5" stroke-linecap="round"/>` }).join('') + `<circle cx="${fx}" cy="${fy}" r="10" fill="${f.hell}"/>`)
  },
  tablet(f, n) {
    const z = szene(f, 84, 600, 235); const punkte = [0.9, 0.55, 0.7, 0.35, 0.6, 0.25, 0.42, 0.2]
    return z.steht(0, () => z.quader(-2.4, -1.6, 0, 4.8, 3.4, 0.16, f.dunkel) + z.auf('o', -2.4, -1.6, 0.16, `<rect x=".14" y=".14" width="4.52" height="3.12" rx=".08" fill="${f.hell}"/><rect x=".14" y=".14" width="1.1" height="3.12" fill="${mix(f.hell, f.koerper, 0.22)}"/>${[0, 1, 2, 3, 4].map((i) => `<rect x=".3" y="${0.4 + i * 0.36}" width="${i === n % 5 ? 0.78 : 0.6}" height=".16" rx=".05" fill="${i === n % 5 ? f.koerper : f.linie}"/>`).join('')}<rect x="1.45" y=".35" width="1.9" height=".2" rx=".05" fill="${f.dunkel}"/><rect x="1.45" y=".68" width="1.3" height=".12" rx=".05" fill="${f.linie}"/><rect x="1.45" y="1" width="3" height="1.35" rx=".06" fill="${mix(f.hell, f.koerper, 0.14)}"/><path d="M${punkte.map((p, i) => `${1.6 + i * 0.38} ${r1((1.1 + p) * 10) / 10}`).join('L')}" fill="none" stroke="${f.warm}" stroke-width=".07" stroke-linejoin="round"/>${[0, 1, 2].map((i) => `<rect x="${1.45 + i * 1.03}" y="2.55" width=".94" height=".5" rx=".06" fill="${i === 0 ? f.koerper : mix(f.hell, f.koerper, 0.28)}"/>`).join('')}`))
  },
  blech(f) {
    const z = szene(f, 84, 600, 215); const loch = (x: number, y: number, b: number, h: number, c = f.dunkel) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx=".05" fill="${c}"/>`
    return z.steht(0, () => z.quader(-2.8, -1.8, 0, 5.6, 3.8, 0.12, mix(f.koerper, f.hell, 0.4)) + z.auf('o', -2.8, -1.8, 0.12, loch(0.25, 0.25, 2.1, 1.5) + loch(2.55, 0.25, 1.4, 1.5) + loch(0.25, 1.95, 1.4, 1.55) + loch(1.85, 1.95, 2.1, 1.55) + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => loch(4.2, 0.25 + i * 0.41, 0.5, 0.28, f.warm) + loch(4.85, 0.25 + i * 0.41, 0.5, 0.28, i % 3 ? f.warm : f.dunkel)).join('') + loch(0.55, 0.55, 1.5, 0.9, f.grund) + loch(2.15, 2.25, 1.5, 0.95, f.grund)))
  },
  filter(f) {
    const z = szene(f, 80, 560, 320)
    return z.steht(0, () => { let s = ''; for (let i = 0; i < 5; i++) s += z.quader(-1.8, -1.6 + i * 0.72, 0, 3.4, 0.4, 2.7, i === 4 ? f.koerper : mix(f.koerper, f.hell, 0.35)); return s }) +
      z.auf('l', -1.8, 1.68, 2.7, `<rect x=".2" y=".2" width="3" height="2.3" fill="${f.hell}"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${0.2 + i * 0.25} .2l.125 .1V2.5h-.125Z" fill="${mix(f.hell, f.koerper, 0.35)}"/>`).join('')}`)
  },
  rohre(f) {
    // Zwei Speicher, davor der Verteiler mit Vor- und Rücklauf
    const z = szene(f, 74, 600, 330), blank = (c: string) => (c === f.hell ? mix(c, f.koerper, 0.25) : mix(c, f.hell, 0.5))
    const steig = (x: number, col: string, ziel: number) => { const w: [number, number, number][] = [[x, 0.95, 0.9], [x, 0.95, ziel], [x, -0.4, ziel]]; return z.weg(w, col, 24) + z.weg(w, blank(col), 6) + z.zylinder(x, 0.95, 1.35, 0.2, 0.22, f.hell) }
    return z.steht(0, () => z.zylinder(-1.45, -1.1, 0, 0.85, 2.9) + z.zylinder(1.35, -1.1, 0, 0.85, 2.9) + z.quader(-2.7, 0.65, 0, 5.4, 0.6, 0.9, mix(f.koerper, f.hell, 0.2)) +
      z.auf('l', -2.7, 1.25, 0.9, [0, 1, 2, 3].map((i) => `<circle cx="${0.8 + i * 1.27}" cy=".45" r=".24" fill="${f.hell}"/><path d="M${0.8 + i * 1.27} .45l.1 -.14" stroke="${f.warm}" stroke-width=".06" stroke-linecap="round"/>`).join('')) +
      steig(-2, f.warm, 2.3) + steig(-0.9, f.hell, 1.7) + steig(0.8, f.warm, 2.3) + steig(1.9, f.hell, 1.7))
  },
  regal(f) {
    const z = szene(f, 60, 600, 320)
    return z.steht(0, () => { let s = ''
      for (const y of [-2.2, 0.5]) {
        for (let e = 0; e < 3; e++) { s += z.quader(-3.5, y, e * 1.25, 7, 1.1, 0.1, f.dunkel)
          for (let i = 0; i < 6; i++) if ((i * 5 + e * 3 + (y > 0 ? 1 : 0)) % 7) s += z.quader(-3.35 + i * 1.15, y + 0.15, e * 1.25 + 0.1, 0.9, 0.8, 0.55 + ((i + e) % 3) * 0.15, (i + e) % 5 === 1 ? f.warm : (i + e) % 2 ? f.koerper : mix(f.koerper, f.hell, 0.55)) }
        for (const x of [-3.5, 0, 3.4]) s += z.quader(x, y + 1, 0, 0.1, 0.1, 3.7, f.dunkel) }
      return s })
  },
  turm(f) {
    const z = szene(f, 64, 590, 420); let innen = ''
    for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) innen += `<rect x="${0.25 + c * 0.6}" y="${0.3 + r * 0.55}" width=".5" height=".42" fill="${(r * 3 + c * 5) % 11 === 2 ? f.warm : (r + c) % 3 ? mix(f.koerper, f.hell, 0.3) : f.dunkel}"/>`
    return z.steht(0, () => z.quader(-1.4, -1.4, 0, 2.8, 2.8, 5)) + z.auf('l', -1.4, 1.4, 5, innen + `<rect x=".5" y="4.15" width="1.8" height=".6" fill="${f.hell}"/>`) + z.auf('r', 1.4, 1.4, 5, z.gitter(0.3, 0.4, 2.2, 4.2, 12, mix(f.koerper, f.dunkel, 0.75)))
  },
  routenzug(f) {
    const z = szene(f, 62, 600, 330)
    return z.steht(0.12, () => { let s = ''
      for (let i = 0; i < 3; i++) { const x = -4.9 + i * 2.3; s += z.quader(x, -0.6, 0.12, 1.8, 1.4, 0.2, f.dunkel) + z.quader(x + 0.15, -0.45, 0.32, 1.5, 1.1, [1.3, 0.8, 1.1][i], i === 1 ? f.warm : mix(f.koerper, f.hell, 0.45)) + z.weg([[x + 1.8, 0.1, 0.24], [x + 2.3, 0.1, 0.24]], f.dunkel, 7) }
      return s + z.quader(2, -0.7, 0.12, 2, 1.6, 0.9) + z.quader(2.15, -0.5, 1.02, 0.7, 1.2, 0.8) }) + z.auf('r', 4, 0.9, 1.02, `<rect x=".2" y=".3" width="1.2" height=".18" rx=".09" fill="${f.hell}"/>`)
  },
  karte(f, n) {
    const z = szene(f, 62, 600, 210), zf = zufall(n + 3); let s = z.steht(-0.18, () => z.quader(-4.5, -3.2, -0.18, 9, 9, 0.18, z.traeger))
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const h = zf(); if (h > 0.3) s += z.quader(-4.2 + i * 1.5, -2.9 + j * 1.5, 0, 1.05, 1.05, 0.08 + (h - 0.3) * 0.55, h > 0.85 ? (f.nacht ? f.warm : f.koerper) : mix(f.koerper, f.hell, 0.86)) }
    const w: [number, number][] = [[-2.92, 4.3], [-2.92, 1.33], [0.08, 1.33], [0.08, -1.7], [3.08, -1.7], [3.08, 2.83], [1.58, 2.83], [1.58, 4.6]]
    s += z.weg(w.map(([a, b]) => [a, b, 0.42]), f.warm, 9)
    for (const [a, b] of [w[0], w[2], w[4], w[5], w[7]]) { const [p, q] = z.P(a, b, 0.42); s += `<circle cx="${p}" cy="${q}" r="17" fill="${f.hell}"/><circle cx="${p}" cy="${q}" r="9" fill="${f.warm}"/>` }
    return s
  },
  gestelle(f) {
    const z = szene(f, 66, 600, 340)
    const rahmen = (x: number, y: number, h: number) => {
      const e: [number, number][] = [[x, y], [x + 2.4, y], [x, y + 1.8], [x + 2.4, y + 1.8]], stab = (a: number, b: number) => z.weg([[a, b, 0], [a, b, h]], f.koerper, 11)
      return z.quader(x, y, 0, 2.4, 1.8, 0.14, f.dunkel) + stab(...e[0]) + z.quader(x + 0.3, y + 0.25, 0.14, 1.8, 1.3, h - 0.5, mix(f.koerper, f.hell, 0.5)) + e.slice(1).map((q) => stab(...q)).join('') +
        z.weg([[x, y, h], [x + 2.4, y, h], [x + 2.4, y + 1.8, h], [x, y + 1.8, h], [x, y, h]], f.koerper, 11)
    }
    return z.steht(0, () => { let s = rahmen(-3.6, -1.2, 2.3); for (let i = 0; i < 6; i++) s += z.quader(0.9, -0.9, i * 0.3, 2.4, 1.8, 0.2, i % 2 ? f.koerper : mix(f.koerper, f.hell, 0.35)); return s })
  },
  stapel(f, n) {
    const z = szene(f, 78, 600, 330), zf = zufall(n + 5)
    return z.steht(0, () => { let s = z.quader(-1.6, -1.2, 0, 3.16, 2.34, 0.15, f.koerper); for (let i = 1; i < 13; i++) s += z.quader(-1.6 + zf() * 0.16, -1.2 + zf() * 0.14, i * 0.15, 3, 2.2, 0.15, i % 5 === 2 ? f.warm : i % 3 ? mix(f.koerper, f.hell, 0.7) : f.koerper); return s }) +
      z.auf('o', -1.4, -1, 13 * 0.15, [0, 1, 2, 3, 4].map((i) => `<rect x=".2" y="${0.25 + i * 0.3}" width="${[1.4, 2.2, 2, 2.2, 1.2][i]}" height="${i ? 0.09 : 0.16}" fill="${f.dunkel}" opacity=".7"/>`).join(''))
  },
  buero(f) {
    const z = szene(f, 58, 600, 260), hell = mix(f.koerper, f.hell, 0.5)
    const zone = (x: number, y: number, a: number, col: string) => z.poly([z.P(x, y, 0.2), z.P(x + 3.6, y, 0.2), z.P(x + 3.6, y + 2.6, 0.2), z.P(x, y + 2.6, 0.2)], col, `opacity="${a}"`)
    return z.steht(0, () => z.quader(-4, -3, 0, 8, 6, 0.2, hell)) + zone(-3.7, -2.7, 0.75, f.warm) + zone(0.2, -2.7, 0.25, f.koerper) + zone(-3.7, 0.2, 0.3, f.koerper) + zone(0.2, 0.2, 0.45, f.warm) +
      z.quader(-4, -3, 0.2, 8, 0.15, 1.3) + z.steht(0.2, () => { let s = z.quader(-4, -3, 0.2, 0.15, 6, 1.3)
        for (const [x, y] of [[-3.2, -2.2], [-1.6, -2.2]]) s += z.quader(x, y, 0.2, 1.1, 0.6, 0.45, f.hell)
        s += z.quader(-0.05, -2.85, 0.2, 0.12, 2.3, 1) + z.quader(1, -2, 0.2, 1.1, 0.6, 0.45, f.hell) + z.quader(-3, 1, 0.2, 1.1, 0.6, 0.45, f.hell) + z.quader(-0.05, 0.4, 0.2, 0.12, 2.4, 1)
        for (const x of [1, 2.6]) s += z.quader(x, 0.8, 0.2, 1.1, 0.6, 0.45, f.hell)
        return s })
  },
  pruefstand(f) {
    const z = szene(f, 62, 600, 330)
    return z.steht(0, () => z.quader(-4.4, -1.1, 0, 2, 2.2, 2.2) + z.auf('l', -4.4, 1.1, 2.2, z.rad(1, 1.1, 0.8)) + z.quader(-2, -0.4, 0, 0.25, 0.8, 0.55, f.dunkel) + z.quader(1.5, -0.4, 0, 0.25, 0.8, 0.55, f.dunkel) + z.steht(0.55, () => z.quader(-2.4, -0.6, 0.55, 4.6, 1.2, 1.1, mix(f.koerper, f.hell, 0.5))) +
      z.auf('l', -2.4, 0.6, 1.65, [0, 1, 2, 3].map((i) => `<rect x="${0.4 + i * 1.1}" y=".15" width=".75" height=".8" fill="${f.dunkel}"/><path d="M${0.45 + i * 1.1} ${0.85 - i * 0.12}L${1.1 + i * 1.1} ${0.25 + i * 0.12}" stroke="${f.warm}" stroke-width=".1"/>`).join('')) +
      z.quader(2.2, -1.1, 0, 2, 2.2, 2.2)) + z.auf('r', 4.2, 1.1, 2.2, `<rect x=".3" y=".4" width="1.6" height="1" rx=".06" fill="${f.hell}"/><path d="M.45 1.15L.8.8 1.1 1 1.7.55" fill="none" stroke="${f.warm}" stroke-width=".08"/>`)
  },
  tore(f) {
    const z = szene(f, 58, 610, 300)
    const lkw = (x: number, y: number, l: number) => z.quader(x, y, 0.2, 1.6, l, 1.8, mix(f.koerper, f.hell, 0.6)) + z.quader(x, y + l + 0.1, 0.2, 1.6, 0.9, 1.4, f.koerper) + z.auf('l', x, y + l + 1, 1.6, `<rect x=".15" y=".15" width="1.3" height=".5" fill="${f.hell}"/>`)
    return z.steht(0, () => z.quader(-4.6, -2, 0, 9.2, 1.6, 2.7)) + z.auf('l', -4.6, -0.4, 2.7, [0, 1, 2].map((i) => `<rect x="${0.6 + i * 3}" y=".7" width="2" height="2" fill="${i === 1 ? f.warm : f.dunkel}"/>${z.gitter(0.7 + i * 3, 0.8, 1.8, i === 1 ? 0.5 : 1.8, i === 1 ? 2 : 6, f.hell)}`).join('')) + z.steht(0.2, () => lkw(-3.9, -0.3, 2.6) + lkw(2.1, 1.2, 2.6))
  },
  dach(f) {
    const z = szene(f, 60, 600, 330)
    return z.steht(-1.4, () => z.quader(-3.8, -2.8, -1.4, 7.6, 5.6, 1.4, mix(f.koerper, f.hell, 0.55))) + z.auf('l', -3.8, 2.8, 0, [0, 1, 2, 3, 4, 5].map((i) => `<rect x="${0.4 + i * 1.2}" y=".4" width=".8" height=".7" fill="${f.dunkel}"/>`).join('')) +
      z.steht(0, () => z.quader(-2.4, -1.6, 0, 4, 2, 1.5) + z.auf('o', -2.4, -1.6, 1.5, z.rad(0.95, 1, 0.7) + z.rad(2.6, 1, 0.7)) + z.auf('l', -2.4, 0.4, 1.5, z.gitter(0.3, 0.3, 1.8, 0.9, 5) + `<rect x="2.6" y=".25" width="1" height="1.2" fill="${f.hell}"/>`) + z.zylinder(-2.9, 2, 0, 0.22, 0.5, f.dunkel) + z.zylinder(2.6, 1.6, 0, 0.3, 0.8, f.warm))
  },
  holz(f) {
    // Stapel, der nach oben kleiner wird: unten vier große Platten, darauf zwei mittlere, oben eine kleine
    const z = szene(f, 78, 600, 320), zf = zufall(9), kante = '#8a5a2b', d = 0.3
    const lage = (h: number, n: number, x: number, y: number, b: number, t: number, col: string) => z.steht(h, () => {
      const korn = Array.from({ length: Math.round(b * t * 9) }, () => { const u = 0.12 + zf() * (b - 0.36), v = 0.12 + zf() * (t - 0.24); return `<path d="M${Math.round(u * 100) / 100} ${Math.round(v * 100) / 100}h${Math.round((0.05 + zf() * 0.13) * 100) / 100}" stroke="${mix(col, zf() > 0.5 ? '#ffffff' : kante, 0.3)}" stroke-width=".022" stroke-linecap="round"/>` }).join('')
      const fugen = (l: number) => Array.from({ length: n - 1 }, (_, i) => `<rect y="${Math.round((i + 1) * d * 1000) / 1000 - 0.02}" width="${l}" height=".04" fill="${kante}" opacity=".6"/>`).join('')
      return z.quader(x, y, h, b, t, n * d, col, mix(col, kante, 0.55)) + z.auf('o', x, y, h + n * d, korn) + z.auf('l', x, y + t, h + n * d, fugen(b)) + z.auf('r', x + b, y + t, h + n * d, fugen(t))
    })
    return lage(0, 4, -2.3, -1.7, 4.6, 3.4, '#cf9f5e') + lage(4 * d, 2, -1.6, -1.15, 3.2, 2.3, '#dab077') + lage(6 * d, 1, -0.95, -0.65, 1.9, 1.3, '#e6c491')
  },
  quartier(f) {
    const z = szene(f, 56, 600, 330), klein = mix(f.koerper, f.hell, 0.35)
    const haus = (x: number, y: number, b: number, t: number, h: number, c: string) => z.quader(x, y, 0, b, t, h, c) + z.auf('l', x, y + t, h, Array.from({ length: Math.floor(h / 0.75) * Math.floor(b / 0.8) }, (_, i) => { const n = Math.floor(b / 0.8); return `<rect x="${0.25 + (i % n) * 0.8}" y="${0.25 + Math.floor(i / n) * 0.75}" width=".4" height=".42" fill="${i % 4 === 1 ? f.warm : f.hell}"/>` }).join(''))
    const rohr = (x: number) => z.weg([[x, -1.2, 0.02], [x, 1.2, 0.02], [0, 1.2, 0.02]], f.warm, 10)
    return z.steht(0, () => haus(-4, -3.2, 3, 2, 3, f.koerper) + haus(0.8, -3.2, 3, 2, 2.3, klein)) + rohr(-2.5) + rohr(2.3) + z.steht(0, () => z.quader(-0.8, 0.5, 0, 1.7, 1.3, 1) + z.auf('o', -0.8, 0.5, 1, z.rad(0.85, 0.65, 0.5)) + haus(-4.2, 1.9, 2.6, 1.8, 1.5, klein))
  },
  drohne(f) {
    const z = szene(f, 62, 600, 380); const [cx, cy] = z.P(0, 0, 4)
    const strahl = [z.P(-2.6, -1.8), z.P(2.6, -1.8), z.P(2.6, 1.8), z.P(-2.6, 1.8)]
    let s = z.steht(-1, () => z.quader(-3.6, -2.6, -1, 7.2, 5.2, 1, mix(f.koerper, f.hell, 0.5))) + z.steht(0, () => z.quader(-2.2, -1.2, 0, 1.4, 1, 0.8) + z.zylinder(1.4, 0.8, 0, 0.35, 0.6, f.dunkel)) +
      z.poly(strahl, f.warm, 'opacity=".22"') + z.weg([[-2.6, -1.8, 0], [2.6, -1.8, 0], [2.6, 1.8, 0], [-2.6, 1.8, 0], [-2.6, -1.8, 0]], f.warm, 4)
    for (const [x, y] of strahl) s += `<path d="M${cx} ${cy}L${x} ${y}" stroke="${f.warm}" stroke-width="2" opacity=".7"/>`
    for (const [x, y] of [[-1.1, 0], [0, -1.1], [1.1, 0], [0, 1.1]]) s += z.weg([[0, 0, 4], [x, y, 4.1]], f.dunkel, 11) + z.auf('o', x, y, 4.2, `<circle r=".62" fill="${f.hell}" opacity=".75"/><path d="M-.6 0H.6" stroke="${f.koerper}" stroke-width=".1"/>`)
    return s + z.quader(-0.4, -0.4, 3.85, 0.8, 0.8, 0.35)
  },
  laufrad(f) {
    // Laufrad liegt auf dem Prüftisch
    const z = szene(f, 84, 600, 330)
    return z.steht(0, () => z.quader(-2.2, -2.2, 0, 4.4, 4.4, 0.3, mix(f.koerper, f.hell, 0.55))) + z.steht(0.3, () => z.zylinder(0, 0, 0.3, 1.75, 0.55)) + z.auf('o', 0, 0, 0.85, z.rad(0, 0, 1.6, 11)) + z.zylinder(0, 0, 0.85, 0.34, 0.45, f.warm)
  },
  arbeitsplatz(f) {
    const z = szene(f, 84, 600, 330), holz = mix(f.koerper, f.hell, 0.55)
    return z.steht(0, () => z.quader(-2, -1.1, 0, 0.14, 1.7, 1.3, f.dunkel) + z.quader(1.7, -1.1, 0, 0.14, 1.7, 1.3, f.dunkel) + z.quader(-2.2, -1.2, 1.3, 4.2, 1.9, 0.12, holz)) +
      z.steht(1.42, () => z.quader(-0.35, -0.72, 1.42, 0.7, 0.4, 0.06, f.dunkel) + z.quader(-0.08, -0.6, 1.48, 0.16, 0.1, 0.4, f.dunkel) + z.quader(-1, -0.6, 1.75, 2, 0.1, 1.15, f.dunkel) + z.auf('l', -1, -0.5, 2.9, `<rect x=".08" y=".08" width="1.84" height=".99" fill="${f.hell}"/><path d="M.25 .8L.6 .5 .95 .65 1.3 .35 1.7 .45" fill="none" stroke="${f.warm}" stroke-width=".07" stroke-linejoin="round" stroke-linecap="round"/>`) + z.quader(-0.65, 0.05, 1.42, 1.3, 0.38, 0.04, f.hell) + z.zylinder(1.45, -0.55, 1.42, 0.16, 0.3, f.warm)) +
      z.steht(0, () => z.quader(-0.35, 1.4, 0, 0.7, 0.7, 0.08, f.dunkel) + z.weg([[0, 1.75, 0.05], [0, 1.75, 0.6]], f.dunkel, 13) + z.quader(-0.6, 1.25, 0.62, 1.2, 1, 0.16) + z.quader(-0.6, 2.2, 0.78, 1.2, 0.14, 1.1))
  },
  duese(f) {
    const z = szene(f, 76, 600, 330), ring = [1.05, 0.86, 0.66, 0.44]
    return z.steht(0, () => z.quader(-2.4, -1.2, 0, 3, 2.4, 2.8) + z.auf('l', -2.4, 1.2, 2.8, ring.map((r, i) => `<circle cx="1.5" cy="1.4" r="${r}" fill="${[f.hell, mix(f.koerper, f.hell, 0.35), mix(f.koerper, f.dunkel, 0.6), f.dunkel][i]}"/>`).join('') + `<path d="M.45 1.4H2.55" stroke="${f.warm}" stroke-width=".07"/>${[0.75, 1.12, 1.5, 1.88, 2.25].map((x) => `<circle cx="${x}" cy="1.4" r=".08" fill="${f.warm}"/>`).join('')}`) +
      z.weg([[0.6, 0.4, 0.6], [1.7, 0.4, 0.6]], f.warm, 9) + z.quader(1.7, -0.6, 0, 1.2, 1.4, 1.5, mix(f.koerper, f.hell, 0.35))) + z.auf('l', 1.7, 0.8, 1.5, `<rect x=".15" y=".2" width=".9" height=".55" rx=".05" fill="${f.hell}"/><path d="M.28 .6L.5 .4 .7 .52 .92 .32" fill="none" stroke="${f.warm}" stroke-width=".06"/>`)
  },
  kompressor(f) {
    const z = szene(f, 76, 600, 330)
    return z.steht(0, () => z.quader(-2.7, -1.2, 0, 5.4, 2.4, 0.22, f.dunkel) + z.zylinder(-1.5, 0, 0.22, 0.95, 3, mix(f.koerper, f.hell, 0.25)) + z.weg([[-1.5, 0, 3.2], [-1.5, 0, 3.7], [1.3, 0, 3.7], [1.3, 0, 1.8]], f.warm, 18) + z.quader(0, -0.9, 0.22, 2.4, 1.8, 1.7)) +
      z.auf('l', 0, 0.9, 1.92, z.gitter(0.25, 0.3, 1.1, 1.1, 6) + `<circle cx="1.88" cy=".62" r=".28" fill="${f.hell}"/><path d="M1.88 .62l.12 -.16" stroke="${f.warm}" stroke-width=".07" stroke-linecap="round"/>`) + z.auf('r', 2.4, 0.9, 1.92, z.rad(0.9, 0.85, 0.62))
  },
  kanal(f) {
    // Zuluftkanal mit Flanschen, vorn offen: der Filter sitzt im Querschnitt
    const z = szene(f, 72, 600, 330), flansch = (x: number) => z.quader(x, -1.1, 0, 0.16, 1.7, 1.7, f.dunkel)
    return z.steht(0, () => flansch(-3.6) + z.quader(-3.44, -1, 0, 1.9, 1.5, 1.6) + flansch(-1.54) + z.quader(-1.38, -1, 0, 1.9, 1.5, 1.6) + flansch(0.52) + z.quader(0.68, -1, 0, 1.5, 3.2, 1.6) + z.quader(0.58, 2.2, 0, 1.7, 0.16, 1.7, f.dunkel)) +
      z.auf('l', 0.58, 2.36, 1.7, `<rect x=".16" y=".16" width="1.38" height="1.38" fill="${f.hell}"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${0.22 + i * 0.22}" y=".16" width=".1" height="1.38" fill="${mix(f.hell, f.koerper, 0.4)}"/>`).join('')}`) +
      z.auf('l', -1.38, 0.5, 1.6, `<rect x=".45" y=".35" width="1" height=".8" rx=".06" fill="${f.hell}"/><circle cx=".95" cy=".75" r=".26" fill="${f.warm}"/>`)
  },
  messfeld(f, n) {
    // Messwerte als Säulenfeld auf einer Platte
    const z = szene(f, 62, 600, 210), px = 2 + (n * 3) % 6, py = 1.5 + (n * 5) % 4; let s = z.steht(-0.18, () => z.quader(-4.7, -3.7, -0.18, 9.4, 7.4, 0.18, z.traeger))
    for (let i = 0; i < 10; i++) for (let j = 0; j < 8; j++) {
      const d = Math.hypot((i - px) / 3.4, (j - py) / 2.7), w = Math.max(0.05, Math.min(1, Math.exp(-d * d) * 0.92 + 0.09 * Math.sin(i * 1.7 + n) * Math.cos(j * 1.3 - n) + 0.09))
      s += z.quader(-4.42 + i * 0.9, -3.42 + j * 0.88, 0, 0.72, 0.7, 0.1 + w * 2.1, w > 0.66 ? f.warm : w > 0.32 ? (f.nacht ? f.hell : f.koerper) : f.nacht ? mix(f.koerper, f.dunkel, 0.45) : mix(f.koerper, f.hell, 0.62))
    }
    return s
  },
}
/** nummer 1 = Titelbild (heller Grund), 2 = dunkler Grund, 3 = heller Grund */
export function zeichne(motiv: string, bereich: string, nummer: number, nr: number) {
  const nacht = nummer === 2, g0 = T[bereich][nacht ? 1 : 0], f: Farben = { ...g0, nacht, schatten: nacht ? '#000000' : mix(T[bereich][0].dunkel, '#000000', 0.25) }
  kasten = null
  let bild = (M[motiv] ?? M.geraet)(f, nr + nummer)
  const k = kasten as [number, number, number, number] | null
  if (k) {
    const g = Math.min(1.3, 780 / (k[2] - k[0]), 480 / (k[3] - k[1]))
    bild = `<g transform="translate(${B / 2} ${H / 2}) scale(${Math.round(g * 100) / 100}) translate(${r1(-(k[0] + k[2]) / 2)} ${r1(-(k[1] + k[3]) / 2)})">${bild}</g>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" width="${B}" height="${H}"><rect width="${B}" height="${H}" fill="${f.grund}"/>${bild}</svg>`
}
