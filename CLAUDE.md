# Infotrain – Anweisungen für Claude

Informationen in einem Unternehmen Stufe für Stufe weitergeben (Teams ↔ Abteilungen ↔ Geschäftsleitung), jede Stufe entscheidet, was weitergeht. Überblick: `README.md`.
Kommuniziere mit dem Projektinhaber auf Deutsch.

## Planungsdateien aktiv pflegen (Pflicht)

`docs/01-ziele.md`, `docs/02-entscheidungen.md`, `docs/03-offene-fragen.md`, `docs/04-technische-schulden.md` und `docs/05-pruefungen.md` zeigen immer den **aktuellen Stand**. Halte sie bei jeder Arbeit am Projekt automatisch aktuell, ohne dass du darum gebeten wirst. Das gilt für Code-Änderungen ebenso wie für reine Gespräche über Produkt oder Technik.

Nach jeder Aufgabe prüfst du:

| Wenn … | dann … |
| --- | --- |
| etwas entschieden wurde (vom Inhaber oder bei der Umsetzung) | neue `D-` eintragen oder die bestehende an Ort und Stelle aktualisieren |
| eine Entscheidung aufgehoben wurde | `D-` löschen |
| eine neue Unklarheit auftaucht, die der Inhaber klären muss | neue `F-` eintragen |
| eine Frage beantwortet ist | `F-` löschen, die Antwort als `D-` festhalten |
| du eine Abkürzung nimmst, etwas ungetestet lässt oder eine Schwäche entdeckst | neue `S-` eintragen |
| eine Schuld behoben ist | `S-` löschen |
| etwas regelmässig von Hand geprüft oder erneuert werden muss | neue `R-` eintragen; fällt es weg, `R-` löschen |
| eine Prüfung `R-` durchgeführt wurde | Spalte „Zuletzt“ auf das heutige Datum setzen, Commit „Prüfung: R-…“ |
| sich Ziele oder Zielgruppen ändern | `01-ziele.md` anpassen |

Regeln (Details in `docs/README.md`):

- Keine Historie, keine Status-Spalten, keine Einträge wie „erledigt“ oder „ersetzt“. Die Historie steckt in Git. Einzige Ausnahme: „Zuletzt“ bei den Prüfungen `R-`.
- IDs nie wiederverwenden. Neue Einträge bekommen die nächsthöhere Nummer, die es je gab. Die höchste vergebene Nummer findest du per `git log -p -- docs/`.
- Verweise auf gelöschte IDs in allen Dateien entfernen oder anpassen.
- „Stand: JJJJ-MM-TT“ oben in jeder geänderten Datei auf das heutige Datum setzen.
- Die Planungsänderungen in denselben Commit wie die zugehörige Code-Änderung packen. Bei reinen Planungsänderungen: eigener Commit „Planung: …“.
- Sag dem Inhaber am Ende kurz, welche IDs du angelegt, geändert oder gelöscht hast.

## Technik

- React 19, Vite, TypeScript, PWA (`vite-plugin-pwa`), später Supabase. Deployment auf GitHub Pages (tminder.github.io/infotrain/) per Push auf `main` (D-001).
- `npm run build`, `npm run lint`, `npm test` und `npm run e2e` müssen fehlerfrei durchlaufen, bevor du pushst (D-010).
- Ablauf- und Aufbau-Logik als reine Funktionen in `src/lib/flow.ts` und `src/lib/structure.ts` (D-004), mit Tests in `tests/`. Neue Abläufe brauchen Tests im selben Commit.
- Demo-Firma in `src/lib/demo.ts` (D-006): Ändert sich der Ablauf, die Beispielrunden so anpassen, dass Sammel- und Verteilrunde beim Start unterwegs sind.
- Oberflächentexte: `src/locales/<sprache>.json` im ICU-Format (D-008), alle Sprachen mit denselben Schlüsseln.
- Datenbank-Änderungen immer in `supabase/schema.sql` nachziehen. Das Skript muss mehrfach ausführbar bleiben (`if not exists`, `drop policy if exists`). Bei jeder Änderung `SCHEMA_VERSION` am Ende des Skripts erhöhen (Kommentar und Funktion `schema_version()`, D-007) und den Inhaber bitten, das Skript auszuführen.
- Datenschutz: Kommt ein externer Dienst dazu, ihn in der Content-Security-Policy (`vite.config.ts`, D-002) eintragen. Sobald es einen Datenschutztext gibt (F-004), diesen im selben Commit anpassen.
- Vertraulichkeit (Z-2): Keine echten Firmendaten in Repo, Tests oder Chat. Demo- und Testdaten sind erfunden.
