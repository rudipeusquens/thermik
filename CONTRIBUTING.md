# Mitarbeiten

Dieses Repo ist öffentlich. Hinein gehören Code und Dokumentation, sonst nichts: keine Zugangsdaten, keine Notizen oder Chatprotokolle, keine Entwürfe, keine Daten echter Personen oder Kunden.

## Vor jedem Push

`npm ci` schaltet den Git-Hook `.githooks/pre-push` ein. Er braucht [gitleaks](https://github.com/gitleaks/gitleaks/releases) und stoppt den Push, wenn

- gitleaks in der Historie Zugangsdaten findet,
- eine Datei nicht auf der Liste der erlaubten Dateien steht (`ERLAUBT` in `tools/freigabe-pruefen.mjs`),
- Pfade von einem Rechner, E-Mail-Adressen, interne Netzadressen oder Bild-Metadaten auftauchen,
- ein Commit nicht den Regeln unten folgt oder eine private E-Mail-Adresse trägt.

Geprüft wird jeder neue Commit einzeln. Was in einem Commit steht und im nächsten gelöscht wird, bliebe sonst in der Historie öffentlich.

Von Hand: `npm run freigabe`.

## Vor jeder Veröffentlichung

GitHub wiederholt Freigabe-Prüfung und gitleaks, sucht nach schweren bekannten Lücken in Abhängigkeiten, baut die Seite und lässt alle Browsertests gegen genau diesen Bau laufen. Erst wenn alles besteht, geht er online. Pull Requests werden genauso geprüft, aber nicht veröffentlicht.

## Commits

Ein Commit enthält eine abgeschlossene Änderung samt ihren Tests und lässt sich einzeln zurücknehmen. Die Seite baut nach jedem Commit.

    feat(board): Karte nach dem Loslassen an ihren Platz fliegen lassen

    Warum die Änderung nötig ist und was man im Code nicht sieht.

- Typen: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
- Bereich in Klammern, wenn er hilft: `board`, `vergleich`, `zeitplan` …
- Betreff höchstens 72 Zeichen, ohne Punkt am Ende
