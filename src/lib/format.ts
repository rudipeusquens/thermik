const TAG = 86400000
export const zeit = (iso: string) => Date.parse(`${iso}T12:00:00Z`)
export const iso = (t: number) => new Date(t).toISOString().slice(0, 10)
export const tage = (a: string, b: string) => Math.round((zeit(b) - zeit(a)) / TAG)
export const plusTage = (d: string, n: number) => iso(zeit(d) + n * TAG)
const F = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('de-DE', { timeZone: 'UTC', ...o })
const lang = F({ day: 'numeric', month: 'long', year: 'numeric' }), kurz = F({ day: 'numeric', month: 'short', year: 'numeric' }), mon = F({ month: 'short', year: 'numeric' })
export const datum = (d: string) => lang.format(zeit(d))
export const datumKurz = (d: string) => kurz.format(zeit(d))
export const monat = (d: string) => mon.format(zeit(d))
export const zahl = (n: number, s = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: s })
/** Betrag in Tausend Euro */
export const euro = (t: number) => (t === 0 ? '0 €' : `${zahl(t * 1000)} €`)
export const dauer = (d: number) => {
  if (d < 14) return d === 1 ? '1 Tag' : `${d} Tage`
  if (d < 60) return `${Math.round(d / 7)} Wochen`
  return `${Math.round(d / 30.44)} Monate`
}
/** „seit“ verlangt den Dativ: seit 3 Monaten, seit 5 Tagen */
export const seit = (d: number) => (d < 1 ? 'seit heute' : d === 1 ? 'seit gestern' : `seit ${dauer(d).replace(/(Tage|Monate)$/, '$1n')}`)
export const amortisation = (v: { budget: number; nutzen: number }) => v.budget / v.nutzen
export const amortText = (v: { budget: number; nutzen: number }) => { const m = Math.max(1, Math.round(amortisation(v) * 12)); return m < 24 ? `${m} Monaten` : `${zahl(amortisation(v), 1)} Jahren` }
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
