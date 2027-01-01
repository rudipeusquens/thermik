<a href="https://psq.dev/projekte/thermik"><img src="docs/bilder/banner.webp" alt="Thermik: gezeichnete Projekte auf bunten Bahnen" width="100%"></a>

# Thermik

Eine Web-App, in der eine Firma alle ihre Projekte sieht: von der ersten Idee bis in den Betrieb. Gezeigt an 24 Projekten der erfundenen Firma „Ahlmoor Klimatechnik“.

**[Projekt auf psq.dev ansehen](https://psq.dev/projekte/thermik)** &nbsp;|&nbsp; [Thermik selbst ausprobieren](https://thermik.psq.dev/)

<a href="https://psq.dev/projekte/thermik"><img src="docs/bilder/rundgang.webp" alt="Rundgang durch Thermik: filtern, ein Projekt öffnen, den Zeitplan ansehen" width="100%"></a>

## Was man damit machen kann

- Projekte als Karten, Tabelle oder Board ansehen, filtern und durchsuchen
- Karten im Board in die nächste Phase ziehen
- Im Zeitplan sehen, was wann dran ist und was im Verzug liegt
- Projekte vergleichen, merken und mit Notizen versehen
- Hell und dunkel, ganz nach den Einstellungen des Geräts

<table>
  <tr>
    <td width="50%"><img src="docs/bilder/macbook-kanban.webp" alt="Board mit den Phasen Idee, Konzept, Pilot, Rollout und Betrieb"></td>
    <td width="50%"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/bilder/dunkel.webp"><img src="docs/bilder/hell.webp" alt="Zeitplan aller Projekte nach Bereichen"></picture></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/bilder/zeichnungen.webp" alt="Gezeichnete Titelbilder der Projekte"></td>
    <td width="50%"><img src="docs/bilder/macbook-tabelle.webp" alt="Alle Projekte als Tabelle"></td>
  </tr>
</table>

Mehr Bilder und die Geschichte dahinter: **[psq.dev/projekte/thermik](https://psq.dev/projekte/thermik)**

## Wie es gebaut ist

[Astro](https://astro.build) und TypeScript, ohne Server und ohne UI-Framework. Alle Zeichnungen entstehen im Code. Was man ändert, bleibt im eigenen Browser. Browsertests prüfen jede Fassung, bevor sie online geht.

## Starten

    npm ci
    npm run build
    npm run preview    # http://127.0.0.1:3000/thermik/
    npm test           # vorher bauen; braucht Chrome (Pfad über CHROME_PATH)

Aufbau und Einzelheiten stehen in [docs/technik.md](docs/technik.md), die Regeln für Beiträge in [CONTRIBUTING.md](CONTRIBUTING.md).

## Lizenzen

Schriften, Symbole und Programmteile anderer Urheber stehen mit ihren Lizenztexten in [`public/lizenzen.txt`](public/lizenzen.txt), auf der Seite unter `/lizenzen.txt`. Wer etwas Fremdes hinzufügt oder austauscht, ergänzt es dort.
