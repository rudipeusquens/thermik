// Stammdaten der Firma: Phasen, Bereiche, Verantwortliche, Datenstand
export const FIRMA = 'Ahlmoor Klimatechnik'
const tagIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Heutiger Tag, beim Bauen und bei jedem Aufruf neu */
export const HEUTE = tagIso(new Date())
/** Die Termine in projekte.ts sind für diesen Tag geschrieben und wandern in ganzen Wochen mit, damit immer etwas läuft */
export const STICHTAG = '2026-12-28'
const versatz = Math.floor(Math.round((Date.parse(HEUTE) - Date.parse(STICHTAG)) / 86400000) / 7) * 7
export const mitwandern = (d: string) => new Date(Date.parse(d) + versatz * 86400000).toISOString().slice(0, 10)

export const STUFEN = [
  { id: 'idee', name: 'Idee', was: 'Der Nutzen ist beschrieben, mehr noch nicht.' },
  { id: 'konzept', name: 'Konzept', was: 'Aufwand, Risiken und Partner werden geklärt.' },
  { id: 'pilot', name: 'Pilot', was: 'Es läuft im Kleinen unter echten Bedingungen.' },
  { id: 'rollout', name: 'Rollout', was: 'Weitere Standorte und Kunden kommen dazu.' },
  { id: 'betrieb', name: 'Betrieb', was: 'Teil des Tagesgeschäfts, das Projektteam ist aufgelöst.' },
] as const

export const BEREICHE = [
  { id: 'produkt', name: 'Produkt' },
  { id: 'fertigung', name: 'Fertigung' },
  { id: 'service', name: 'Service' },
  { id: 'logistik', name: 'Logistik' },
  { id: 'vertrieb', name: 'Vertrieb' },
] as const
export type BereichId = (typeof BEREICHE)[number]['id']

export const PERSONEN = [
  { id: 'oswald', name: 'Katrin Oswald', rolle: 'Leitung Entwicklung' },
  { id: 'brandl', name: 'Jonas Brandl', rolle: 'Leitung Fertigung' },
  { id: 'tanriverdi', name: 'Emre Tanriverdi', rolle: 'Leitung Kundendienst' },
  { id: 'petrovic', name: 'Ivana Petrovic', rolle: 'Leitung Logistik' },
  { id: 'renken', name: 'Tobias Renken', rolle: 'Leitung Vertrieb' },
  { id: 'hartwig', name: 'Lena Hartwig', rolle: 'Digitale Dienste' },
  { id: 'wilczek', name: 'Marek Wilczek', rolle: 'Energie und Umwelt' },
] as const
export type PersonId = (typeof PERSONEN)[number]['id']

export const bereichName = (id: string) => BEREICHE.find((b) => b.id === id)?.name ?? id
export const person = (id: string) => PERSONEN.find((p) => p.id === id)!
export const kuerzel = (id: string) => person(id).name.split(' ').map((t) => t[0]).join('')
