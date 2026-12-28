# Thermik

Projektportfolio der erfundenen Firma „Ahlmoor Klimatechnik“: 24 Projekte auf dem Weg von der Idee bis in den Betrieb.

## Starten, prüfen, veröffentlichen

    npm ci
    npm run build
    npm run preview    # http://127.0.0.1:3000/thermik/
    npm test           # vorher bauen; braucht Chrome (Pfad über CHROME_PATH)

GitHub Pages: im Repo unter Settings → Pages als Quelle „GitHub Actions“ wählen. Jeder Push auf `main` baut und veröffentlicht (`.github/workflows/pages.yml`), der Pfad kommt automatisch aus den Pages-Einstellungen.

Einbetten:

    <iframe src="https://<konto>.github.io/thermik/" title="Thermik" width="1280" height="800" allow="clipboard-write"></iframe>

Gedacht für Desktop ab 1024 px Breite. Alle Seiten tragen `noindex`, damit Suchmaschinen sie nicht aufnehmen. Eine `robots.txt` mit Sperre gehört nicht dazu: Sie würde verhindern, dass Suchmaschinen das `noindex` überhaupt lesen.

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
