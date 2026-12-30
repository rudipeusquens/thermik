# Thermik

Projektportfolio der erfundenen Firma „Ahlmoor Klimatechnik“: 24 Projekte auf dem Weg von der Idee bis in den Betrieb.

## Starten, prüfen, veröffentlichen

    npm ci
    npm run build
    npm run preview    # http://127.0.0.1:3000/thermik/
    npm test           # vorher bauen; braucht Chrome (Pfad über CHROME_PATH)

Jeder Push auf `main` wird geprüft, gebaut, getestet und erst dann auf GitHub Pages veröffentlicht (`.github/workflows/pages.yml`). Ob die Seite unter einer eigenen Domain oder unter `/<repo>/` liegt, kommt automatisch aus den Pages-Einstellungen. Was ins Repo darf und wie Commits aussehen, steht in [CONTRIBUTING.md](CONTRIBUTING.md).

Einbetten:

    <iframe src="https://thermik.psq.dev/" title="Thermik" width="1280" height="800" allow="clipboard-write"></iframe>

Gedacht für Desktop ab 1024 px Breite. Alle Seiten tragen `noindex`, damit Suchmaschinen sie nicht aufnehmen. Eine `robots.txt` mit Sperre gehört nicht dazu: Sie würde verhindern, dass Suchmaschinen das `noindex` überhaupt lesen.

## Aufbau

Astro baut jede Seite als fertiges HTML, ein Server ist nicht nötig. Im Browser zeichnen kleine TypeScript-Module dieselben Bausteine neu, sobald sich etwas ändert.

- `src/pages/`: eine Datei je Seite, `src/layouts/Rahmen.astro` ist der gemeinsame Rahmen
- `src/lib/zustand.ts`: alles, was man ändern kann (Phase, Merkliste, Vergleich, Notizen). Es bleibt im `localStorage` des Browsers und verlässt ihn nicht.
- `src/lib/liste.ts`: Projektliste als Karten, Tabelle oder Board. Filter, Suche und Ansicht stehen in der Adresse, jede Auswahl lässt sich also verlinken.
- `src/lib/gleiten.ts`: Bewegung der Karten im Board
- `src/lib/zeitplan.ts`, `auswertung.ts`, `vergleich.ts`, `merkliste.ts`, `detail.ts`: je eine Seite
- `tests/`: Browsertests gegen den fertigen Bau; `tools/`: lokale Vorschau und Freigabe-Prüfung

## Inhalte

- Projekte: `src/data/projekte.ts`; Phasen, Bereiche und Personen: `src/data/stammdaten.ts`
- **Termine wandern mit.** Alle Daten sind so geschrieben, als wäre heute `STICHTAG` (`stammdaten.ts`). Beim Öffnen verschiebt `mitwandern()` sie um ganze Wochen bis zum echten heutigen Tag. Neue Termine also passend zum `STICHTAG` eintragen und in Texten keine festen Daten nennen.
- Vorauswahl (Merkliste und Vergleich): `VORGABE` in `src/lib/zustand.ts`
- HTML-Bausteine für Bau und Browser: `src/lib/vorlagen.ts`

## Bilder austauschen

Je Projekt gibt es drei Bilder im Format 16:9 (am besten 1200 × 675 oder größer). Ohne Foto erscheint eine Zeichnung aus `src/lib/motive.ts`.

1. Datei nach `public/fotos/` legen, z. B. `public/fotos/fernwartung-1.webp` (`<id>-<1 bis 3>`; 1 ist das Titelbild).
2. In `src/data/bilder.ts` bei `FOTOS` eintragen: `'fernwartung-1': 'fernwartung-1.webp'`.
3. Bildunterschrift bei Bedarf in `src/data/projekte.ts` unter `bilder` anpassen und neu bauen.

## Lizenzen

Schriften, Symbole und Programmteile anderer Urheber stehen mit ihren Lizenztexten in [`public/lizenzen.txt`](public/lizenzen.txt), auf der Seite unter `/lizenzen.txt`. Wer etwas Fremdes hinzufügt oder austauscht, ergänzt es dort.
