# Entscheidungen

Stand: 2026-12-09 · Nur aktuell gültige Entscheidungen, nach Bereichen geordnet, innerhalb eines Bereichs nach Nummer. Format: Entscheidung · Begründung · Folgen. Die Nummern bleiben, auch wenn ein Eintrag den Bereich wechselt; Code und Commits verweisen darauf.

## Übersicht

**Produkt** – Wie Informationen fliessen, wie die Firma abgebildet wird, wie getestet wird

- D-003 · Eine Organisationsstruktur, Stufen, Einheiten und Personen frei festlegbar
- D-004 · Datenmodell: Stufe, Einheit, Person, Runde mit Stationen
- D-005 · Gekürzt wird durch Weglassen von Punkten
- D-006 · Testen mit Demo-Firma und „Ansehen als“
- D-012 · Sammelrunde und Verteilrunde rund um die GL-Sitzung

**Technik und Betrieb** – Plattform, Speicher, Sprachen, Tests

- D-001 · Web-App (PWA) auf GitHub Pages, gleiches Setup wie Cart on the Road
- D-002 · Neue Versionen automatisch laden, Content-Security-Policy
- D-007 · Vorerst nur auf dem Gerät speichern, Supabase vorbereitet
- D-008 · Oberfläche auf Deutsch und Englisch
- D-009 · Nicht in Suchmaschinen, solange im Aufbau
- D-010 · Automatische Tests vor jedem Veröffentlichen
- D-011 · Am Computer zuerst, Hierarchie als Baum, jede Person sieht nur ihre Stufe und darunter

## Produkt

### D-003 · Eine Organisationsstruktur, Stufen, Einheiten und Personen frei festlegbar

- **Entscheidung:** Es gibt eine Organisationsstruktur (in der Oberfläche „Organisationsstruktur“, im Code `Org`), die global gilt; jede Runde richtet sich nach ihr (D-012). Darin legt man die Stufen von oben nach unten fest (Anzahl und Namen frei, z. B. Geschäftsleitung – Abteilung – Team), jede mit einer Standardfrist für Sammelrunden in Tagen vor der GL-Sitzung. Neue Stufen kommen unten dazu; leere Stufen lassen sich entfernen. Es gibt genau eine oberste Einheit; jede andere Einheit liegt genau eine Stufe unter ihrer übergeordneten. Jede Person gehört zu einer Einheit, als Leitung oder Mitglied; eine Einheit kann mehrere Leitungen haben. In der obersten Einheit kann eine Person das Sekretariat sein. Fehlt einer Einheit die Leitung oder einer Stufe die Einheit, zeigt die Organisationsstruktur einen Hinweis.
- **Begründung:** Jede Firma ist anders aufgebaut und benennt ihre Stufen anders (Anforderung des Inhabers). Ohne Leitung bliebe eine Runde hängen. Eine einzige Struktur hält das MVP einfach.
- **Folgen:** Mehrere Organisationsstrukturen (z. B. pro Runde wählbar) sind vielleicht später gewünscht; dann müsste eine Runde festhalten, zu welcher Struktur sie gehört. Äste mit ungleicher Tiefe und Personen in mehreren Einheiten gehen noch nicht (F-008). Stufen oben einfügen, Einheiten umhängen und Personen verschieben fehlen in der Oberfläche (S-002).

### D-004 · Datenmodell: Stufe, Einheit, Person, Runde mit Stationen

- **Entscheidung:** Eine Runde hat Richtung (Sammelrunde nach oben, Verteilrunde nach unten), Titel, Datum der GL-Sitzung, wer sie gestartet hat und bei Sammelrunden eine Frist pro Stufe. Für jede Einheit, die sie erreicht, gibt es eine Station mit den Punkten dort und dem Stand (offen, weitergegeben, angehalten). Punkte der Sammelrunde tragen ihre Herkunft. Logik als reine Funktionen in `src/lib/flow.ts` und `src/lib/structure.ts`, ohne Speicher und Oberfläche.
- **Begründung:** Jede Stufe sieht ihre eigene Fassung, und der ganze Weg bleibt nachvollziehbar (Z-2). Reine Funktionen lassen sich vollständig testen und später auf dem Server wiederverwenden.
- **Folgen:** Beim Wechsel auf Supabase (F-001) werden Runden und Stationen eigene Tabellen; die Zugriffsregeln müssen dieselben Regeln durchsetzen wie `flow.ts` und die Sichtbarkeit aus D-011 (S-009).

### D-005 · Gekürzt wird durch Weglassen von Punkten

- **Entscheidung:** Informationen bestehen aus einzelnen Punkten. Wer weitergibt, wählt Punkte ab, formuliert aber nichts um. Mindestens ein Punkt muss weitergehen, sonst „Nicht weitergeben“.
  - **Sammelrunde:** Die Leitung wählt ab, was für die nächste Stufe unwichtig ist. Die eigene Station behält alle Punkte; oben erscheinen die weitergegebenen mit Herkunft („Produktion · Montage · Elena Fischer“).
  - **Verteilrunde:** Die Leitung wählt Vertrauliches ab. Ihre Mitglieder und die Einheiten darunter sehen nur die weitergegebene Fassung.
- **Begründung:** Weglassen ist schnell, nachvollziehbar und verfälscht nichts. Einzelne Punkte statt Fliesstext machen das Weglassen erst möglich.
- **Folgen:** Ob Leitungen Punkte zusammenfassen oder ergänzen dürfen, ist offen (F-003). Was passiert, wenn eine Leitung ihre Frist verpasst, ebenfalls (F-006).

### D-006 · Testen mit Demo-Firma und „Ansehen als“

- **Entscheidung:** Die App startet mit der Beispielfirma „Muster AG“ (3 Stufen, 7 Einheiten, 15 Personen, darunter das Sekretariat Eva Roth) und zwei Runden, die gerade unterwegs sind: eine Sammelrunde für die GL-Sitzung in einer Woche (Montage und Innendienst sammeln noch, Logistik hat weitergegeben) und eine Verteilrunde aus der Sitzung vor zwei Tagen (wartet bei den Abteilungen). Die Daten sind relativ zum heutigen Tag. Oben wählt man unter „Ansehen als“ jede Person und sieht die App aus ihrer Sicht, ohne Anmeldung; ein Klick auf eine Person im Baum tut dasselbe (D-011). „Alle Runden“ zeigt, wo jede Runde gerade wartet, und öffnet sie aus Sicht der wartenden Person. Unter „Organisationsstruktur“ lässt sich die Demo zurücksetzen.
- **Begründung:** Die App ist für viele Personen auf mehreren Stufen gedacht; ohne Rollenwechsel bräuchte jeder Test mehrere Konten und Geräte. Annahme von Claude, weil der Inhaber die Frage offen liess (Alternativen: mehrere Test-Logins oder beides). Lässt sich jederzeit ändern.
- **Folgen:** Mit echter Anmeldung (F-001) bleibt „Ansehen als“ nur im Demo-Modus erhalten. Für einen Pilot mit Kollegen braucht es zusätzlich echte Logins.

### D-012 · Sammelrunde und Verteilrunde rund um die GL-Sitzung

- **Entscheidung:** Informationen werden nicht einzeln weitergegeben, sondern in Runden. Eine Runde läuft in genau eine Richtung; Sammelrunde und Verteilrunde sind voneinander unabhängig. Im MVP gehört jede Runde zu einer Sitzung der Geschäftsleitung (Datum).
  - **Sammelrunde (vor der GL-Sitzung, nach oben):** Das Sekretariat startet sie. Jede Einheit bekommt eine offene Station. Mitglieder und Leitung tragen Punkte bei; die Leitung wählt aus und gibt gebündelt eine Stufe höher. Bei der GL kommt der Input mit Herkunft an, dazu, welche Einheiten noch ausstehen. Hat eine übergeordnete Einheit schon weitergegeben, kommt nichts mehr mit.
  - **Verteilrunde (nach der GL-Sitzung, nach unten):** Das Sekretariat erfasst die Informationen aus der Sitzung. Sie gehen Stufe für Stufe nach unten, jede Leitung lässt Vertrauliches weg, auf der untersten Stufe sehen sie die Mitglieder.
  - **Fristen:** Jede Stufe hat eine Standardfrist in Tagen vor der Sitzung (in der Organisationsstruktur, ohne Angabe: Abteilung 2, Team 3, je tiefer desto früher). Beim Start werden daraus Daten; das Sekretariat kann sie pro Runde anpassen, höchstens bis zum Sitzungstag. Überfällige Fristen sind markiert.
  - **Sekretariat:** eigene Rolle für eine Person der obersten Einheit. Es startet Sammel- und Verteilrunden und setzt Fristen. Ohne Sekretariat darf das die Leitung der obersten Einheit.
  - Anfragen als eigene Art gibt es nicht; Fragen der GL gehen über die Sammelrunde.
  - Nicht im MVP: einzelne Meldungen ohne Runde (etwa für Dringendes, später gewünscht) und eigene Sitzungen von Abteilungen und Teams, die sich zur Kette bis zur GL verbinden (vielleicht später).
- **Begründung:** Vorgaben des Inhabers: In Firmen fliessen Informationen vor allem rund um die GL-Sitzungen; nach oben und nach unten sind getrennte Anlässe. Ein festes Datum gibt allen Stufen einen Takt. Standardfristen sparen Arbeit, anpassbare Fristen erlauben Ausnahmen.
- **Folgen:** Was bei verpasster Frist passiert, ist offen (F-006). Benachrichtigungen zu Start und Fristen fehlen noch (F-005).

## Technik und Betrieb

### D-001 · Web-App (PWA) auf GitHub Pages, gleiches Setup wie Cart on the Road

- **Entscheidung:** React 19, Vite, TypeScript, PWA (`vite-plugin-pwa`, vor allem für automatische Updates, D-002; nicht als Handy-App gedacht, D-011), später Supabase. Veröffentlicht auf GitHub Pages unter tminder.github.io/infotrain/ per Push auf `main`. Lint mit oxlint, Tests mit vitest und Playwright. Planung in `docs/01–05` wie bei Cart on the Road.
- **Begründung:** Bewährtes Setup des Inhabers, ohne Kosten, ohne Installation für Testpersonen.
- **Folgen:** GitHub Pages erlaubt keine kommerziellen Dienste; für den SaaS-Betrieb braucht es ein anderes Hosting (F-002). Eigene Domain offen (F-009).

### D-002 · Neue Versionen automatisch laden, Content-Security-Policy

- **Entscheidung:** Der Service Worker lädt neue Versionen automatisch. Zusätzlich vergleicht die App ihre Build-Kennung mit `version.json` und lädt bei Abweichung hart neu (nicht mitten im Tippen). Im Build gilt eine Content-Security-Policy, die nur die eigene Adresse und Supabase erlaubt.
- **Begründung:** Testpersonen sollen immer die neueste Version sehen. Die CSP begrenzt den Schaden bei eingeschleustem Code, wichtig bei vertraulichen Firmendaten.
- **Folgen:** Neue externe Dienste müssen in `vite.config.ts` (CSP) eingetragen werden.

### D-007 · Vorerst nur auf dem Gerät speichern, Supabase vorbereitet

- **Entscheidung:** Organisationsstruktur und Runden liegen vorerst im `localStorage` des Browsers. `supabase/schema.sql` enthält erst `ping()` und `schema_version()`; der Workflow „Supabase wach halten“ läuft, sobald es ein Supabase-Projekt und `.env.production` gibt. Das Skript bleibt mehrfach ausführbar, jede Änderung erhöht `SCHEMA_VERSION`.
- **Begründung:** Für die Demo reicht das Gerät (D-006). Echte Firmendaten brauchen zuerst Entscheide zu Anmeldung und Datenschutz (F-001, F-002).
- **Folgen:** Kein Teilen zwischen Geräten, Daten weg beim Löschen der Browserdaten (S-001).

### D-008 · Oberfläche auf Deutsch und Englisch

- **Entscheidung:** Texte in `src/locales/<sprache>.json` im ICU-Format, Sprache nach Gerät (Deutsch, sonst Englisch). Ein Test prüft, dass alle Sprachen alle Schlüssel haben und jeder benutzte Schlüssel existiert.
- **Begründung:** Zielgruppe zuerst Deutschschweiz; Englisch für internationale Firmen. Gleiches Muster wie Cart on the Road.
- **Folgen:** Französisch und Italienisch für die Schweiz später.

### D-009 · Nicht in Suchmaschinen, solange im Aufbau

- **Entscheidung:** `noindex` in `index.html`, keine Startseite.
- **Begründung:** Noch kein Produkt für Aussenstehende.
- **Folgen:** Vor einem öffentlichen Start: Startseite, Datenschutzerklärung, Impressum (F-004).

### D-010 · Automatische Tests vor jedem Veröffentlichen

- **Entscheidung:** Der Workflow auf GitHub prüft vor jedem Veröffentlichen Lint, Unit-Tests (`tests/`: Abläufe, Aufbau, Texte, Schema mit PGlite) und Oberflächen-Tests (`e2e/`: Sammel- und Verteilrunde, neue Runde, Organisationsstruktur und Baum im Browser, am Bildschirm und im Handy-Format). Schlägt etwas fehl, wird nicht veröffentlicht.
- **Begründung:** Fehler im Ablauf würden Vertrauliches an die falsche Stufe geben (Z-2).
- **Folgen:** Neue Abläufe brauchen Tests im selben Commit.

### D-011 · Am Computer zuerst, Hierarchie als Baum, jede Person sieht nur ihre Stufe und darunter

- **Entscheidung:** Infotrain ist eine Business-Anwendung und wird zuerst für den Computer gebaut. Ab 1000 px Breite: Kopf mit „Ansehen als“, links die Hierarchie als Baum, rechts die Bereiche; im Eingang und bei „Alle Runden“ stehen Liste und geöffnete Runde nebeneinander. Schmaler bleibt die einspaltige Ansicht, der Baum ist dort aufklappbar. Im Baum und im Stand einer Runde sieht jede Person nur ihre eigene Einheit und alles darunter, nichts darüber und nichts daneben; die Zahl bei jeder Person zeigt ihre offenen Aufgaben. „Neue Runde“, „Alle Runden“ und „Organisationsstruktur“ sehen nur Sekretariat und GL-Leitung. Die Oberflächen-Tests laufen am Bildschirm (1440×900) und zusätzlich im Handy-Format (390×760).
- **Begründung:** Vorgaben des Inhabers: SaaS für Firmen, nicht primär als Handy-App; jede Person soll im Baum höchstens bis zu ihrer Stufe sehen. Leitungen arbeiten am Schreibtisch.
- **Folgen:** Neue Ansichten zuerst für den Bildschirm entwerfen, aber auf dem Handy bedienbar halten. Die Prüfung von Hand (R-002) beginnt am Computer. „Ansehen als“ zeigt in der Demo weiterhin alle Personen. Die Sichtbarkeit gilt nur in der Oberfläche, die Daten liegen vollständig im Browser (S-009).
