// Alles, was Nutzende ändern: Phasen, Meilensteine, Notizen, Merkliste, Vergleich, Einstellungen.
// Liegt in localStorage (Präfix „thermik:“); ist der gesperrt, hält der Zustand bis zum Verlassen der Seite.
import { HEUTE } from '../data/stammdaten'
import { PROJEKTE, type Projekt } from '../data/projekte'
import { plusTage, tage } from './format'

type Daten = {
  stufen: Record<string, number>; meilensteine: Record<string, Record<number, boolean>>; notizen: Record<string, string>
  merkliste: string[]; vergleich: string[]; einstellungen: { thema?: string; dichte?: string }
}
const LEER: Daten = { stufen: {}, meilensteine: {}, notizen: {}, merkliste: [], vergleich: [], einstellungen: {} }
/** Ausgangslage, solange niemand etwas geändert hat */
export const VORGABE = { ...LEER, merkliste: ['propan-waermepumpe', 'angebot-konfigurator', 'dachzentrale'], vergleich: ['fernwartung', 'routenzug'] }
const speicher = new Map<string, string>(); let gesperrt = false
function lies<K extends keyof Daten>(k: K): Daten[K] {
  let roh: string | null | undefined
  try { roh = localStorage.getItem(`thermik:${k}`) } catch { gesperrt = true }
  if (gesperrt) roh = speicher.get(k) ?? roh
  try {
    const w = roh ? JSON.parse(roh) : null
    return w && typeof w === 'object' && Array.isArray(w) === Array.isArray(LEER[k]) ? w : structuredClone(VORGABE[k])
  } catch { return structuredClone(VORGABE[k]) }
}
function schreib<K extends keyof Daten>(k: K, w: Daten[K]) {
  speicher.set(k, JSON.stringify(w))
  try { localStorage.setItem(`thermik:${k}`, JSON.stringify(w)) } catch { gesperrt = true }
  window.dispatchEvent(new CustomEvent('thermik:wechsel', { detail: k }))
}
/** fn läuft bei jeder Änderung, auch aus einem anderen Tab */
export function beiWechsel(fn: (was: string) => void) {
  window.addEventListener('thermik:wechsel', (e) => fn((e as CustomEvent).detail))
  // Zurück-Taste: Der Browser zeigt die eingefrorene Seite, inzwischen kann sich anderswo etwas geändert haben
  window.addEventListener('pageshow', (e) => { if (e.persisted) fn('') })
  window.addEventListener('storage', (e) => { if (!e.key || e.key.startsWith('thermik:')) fn(e.key?.slice(8) ?? '') })
}

export type Stand = Projekt & { ueberfaellig: string | null }
/** Projekt mit den Terminen, die zur (evtl. geänderten) Phase passen. Rein, läuft auch beim Bauen. */
export function mitStufe(v: Projekt, stufe = v.stufe): Stand {
  const t = [...v.termine], notizen = [...v.notizen]
  if (stufe > v.stufe) {
    for (let i = v.stufe + 1; i <= stufe; i++) { t[i] = t[i] < HEUTE ? t[i] : HEUTE; notizen[i] = i === stufe ? 'Von dir verschoben' : 'Übersprungen' }
    t[stufe] = HEUTE
    // spätere Phasen behalten ihren geplanten Abstand, wenn sie sonst zu früh kämen
    for (let i = stufe + 1; i < 5; i++) { const ab = plusTage(t[i - 1], Math.max(45, tage(v.termine[i - 1], v.termine[i]))); if (t[i] <= t[i - 1]) t[i] = ab }
  } else if (stufe < v.stufe) {
    notizen.length = stufe + 1
    for (let i = stufe + 1; i < 5; i++) { const ab = plusTage(i === stufe + 1 ? HEUTE : t[i - 1], Math.max(45, tage(v.termine[i - 1], v.termine[i]))); if (t[i] <= HEUTE || t[i] <= t[i - 1]) t[i] = ab }
  }
  return { ...v, stufe, termine: t, notizen, ueberfaellig: stufe < 4 && t[stufe + 1] < HEUTE ? t[stufe + 1] : null }
}
export function stand(v: Projekt): Stand {
  const s = lies('stufen')[v.id], m = lies('meilensteine')[v.id]
  const r = mitStufe(v, Number.isInteger(s) && s >= 0 && s < 5 ? s : v.stufe)
  return m ? { ...r, meilensteine: r.meilensteine.map((x, i) => ({ ...x, fertig: m[i] ?? x.fertig })) } : r
}
export const alle = () => PROJEKTE.map(stand)
export const finde = (id: string) => { const v = PROJEKTE.find((x) => x.id === id); return v && stand(v) }
export function setzeStufe(id: string, stufe: number) {
  const s = lies('stufen'), v = PROJEKTE.find((x) => x.id === id)!
  if (stufe === v.stufe) delete s[id]; else s[id] = stufe
  schreib('stufen', s)
}
export function setzeMeilenstein(id: string, i: number, fertig: boolean) { const m = lies('meilensteine'); m[id] = { ...m[id], [i]: fertig }; schreib('meilensteine', m) }
export const notiz = (id: string) => String(lies('notizen')[id] ?? '')
export function setzeNotiz(id: string, t: string) { const n = lies('notizen'); if (t.trim()) n[id] = t; else delete n[id]; schreib('notizen', n) }
const bekannt = (l: string[]) => [...new Set(l)].filter((id) => PROJEKTE.some((v) => v.id === id))
export const merkliste = () => bekannt(lies('merkliste'))
export const setzeMerkliste = (l: string[]) => schreib('merkliste', bekannt(l))
export const MAX_VERGLEICH = 4
export const vergleich = () => bekannt(lies('vergleich')).slice(0, MAX_VERGLEICH)
/** nurWennBekannt: ein Link ohne ein einziges gültiges Projekt löscht die eigene Auswahl nicht */
export const setzeVergleich = (l: string[], nurWennBekannt = false) => { const n = bekannt(l).slice(0, MAX_VERGLEICH); if (n.length || !nurWennBekannt) schreib('vergleich', n) }
export const dauerhaft = () => { try { return !!localStorage } catch { return false } }
/** Eingebettet in eine andere Seite startet Thermik hell, sonst folgt es dem Gerät. Eine eigene Wahl geht immer vor. */
export const einstellungen = () => ({ thema: self !== top ? 'hell' : 'system', dichte: 'normal', ...lies('einstellungen') })
export function stelleEin(k: 'thema' | 'dichte', w: string) {
  schreib('einstellungen', { ...lies('einstellungen'), [k]: w })
  document.documentElement.dataset[k] = w
}
export function allesZuruecksetzen() {
  const vorher = Object.fromEntries((Object.keys(LEER) as (keyof Daten)[]).map((k) => [k, lies(k)])) as Daten
  for (const k of Object.keys(LEER) as (keyof Daten)[]) if (k !== 'einstellungen') schreib(k, structuredClone(VORGABE[k]) as never)
  return () => { for (const k of Object.keys(LEER) as (keyof Daten)[]) if (k !== 'einstellungen') schreib(k, vorher[k] as never) }
}
