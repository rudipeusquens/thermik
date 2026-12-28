// EINZIGE Stelle für Bilder. Ohne Eintrag erscheint das gezeichnete Platzhalterbild aus src/lib/motive.ts.
// Austausch: Datei nach public/fotos/ legen und hier eintragen, z. B. 'fernwartung-1': 'fernwartung-1.webp'
export const FOTOS: Record<string, string> = {}

export const bildAdresse = (v: { id: string }, nummer = 1) => {
  const n = `${v.id}-${nummer}`
  return import.meta.env.BASE_URL + (FOTOS[n] ? `fotos/${FOTOS[n]}` : `bilder/${n}.svg`)
}
