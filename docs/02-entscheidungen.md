# Entscheidungen

Stand: 2026-12-09 · Nur aktuell gültige Entscheidungen, nach Bereichen geordnet, innerhalb eines Bereichs nach Nummer. Format: Entscheidung · Begründung · Folgen. Die Nummern bleiben, auch wenn ein Eintrag den Bereich wechselt; Code und Commits verweisen darauf.

## Übersicht

**Produkt** – Wie Informationen fliessen, wie die Firma abgebildet wird, wie getestet wird

- D-003 · Stufen, Einheiten und Personen frei festlegbar
- D-004 · Datenmodell: Stufe, Einheit, Person, Meldung mit Stationen
- D-005 · Drei Arten von Meldungen, gekürzt wird durch Weglassen von Punkten
- D-006 · Testen mit Demo-Firma und „Ansehen als“

**Technik und Betrieb** – Plattform, Speicher, Sprachen, Tests

- D-001 · Web-App (PWA) auf GitHub Pages, gleiches Setup wie Cart on the Road
- D-002 · Neue Versionen automatisch laden, Content-Security-Policy
- D-007 · Vorerst nur auf dem Gerät speichern, Supabase vorbereitet
- D-008 · Oberfläche auf Deutsch und Englisch
- D-009 · Nicht in Suchmaschinen, solange im Aufbau
- D-010 · Automatische Tests vor jedem Veröffentlichen

## Produkt

### D-003 · Stufen, Einheiten und Personen frei festlegbar

- **Entscheidung:** Unter „Aufbau“ legt man die Stufen von oben nach unten fest (Anzahl und Namen frei, z. B. Geschäftsleitung – Abteilung – Team). Neue Stufen kommen unten dazu; leere Stufen lassen sich entfernen. Es gibt genau eine oberste Einheit; jede andere Einheit liegt genau eine Stufe unter ihrer übergeordneten. Jede Person gehört zu einer Einheit, als Leitung oder Mitglied; eine Einheit kann mehrere Leitungen haben. Fehlt einer Einheit die Leitung oder einer Stufe die Einheit, zeigt der Aufbau einen Hinweis.
- **Begründung:** Jede Firma ist anders aufgebaut und benennt ihre Stufen anders (Anforderung des Inhabers). Ohne Leitung bliebe eine Meldung hängen.
- **Folgen:** Äste mit ungleicher Tiefe und Personen in mehreren Einheiten gehen noch nicht (F-008). Stufen oben einfügen, Einheiten umhängen und Personen verschieben fehlen in der Oberfläche (S-002).

### D-004 · Datenmodell: Stufe, Einheit, Person, Meldung mit Stationen

- **Entscheidung:** Eine Meldung hat Titel, Art, Absender und einzelne Punkte. Für jede Einheit, die sie erreicht, gibt es eine Station mit der Fassung der Punkte, die dort angekommen ist, dem Stand (wartet, weitergegeben, angehalten) und bei Anfragen den eingegangenen Antworten. Logik als reine Funktionen in `src/lib/flow.ts` und `src/lib/structure.ts`, ohne Speicher und Oberfläche.
- **Begründung:** Jede Stufe sieht ihre eigene Fassung, und der ganze Weg bleibt nachvollziehbar (Z-2). Reine Funktionen lassen sich vollständig testen und später auf dem Server wiederverwenden.
- **Folgen:** Beim Wechsel auf Supabase (F-001) werden Stationen eine eigene Tabelle; die Zugriffsregeln müssen dieselben Regeln durchsetzen wie `flow.ts`.

### D-005 · Drei Arten von Meldungen, gekürzt wird durch Weglassen von Punkten

- **Entscheidung:**
  - **Nach oben:** Ein Mitglied schreibt, die Meldung landet zuerst bei der Leitung der eigenen Einheit. Die Leitung wählt Punkte ab, die für die nächste Stufe unwichtig sind, und gibt weiter oder hält an. So geht es Stufe für Stufe bis ganz oben. Schreibt eine Leitung, geht die Meldung direkt eine Stufe höher.
  - **Nach unten:** Eine Leitung schreibt; die Meldung geht an alle untergeordneten Einheiten. Jede Leitung wählt Vertrauliches ab und gibt weiter; auf der untersten Stufe gibt sie an die Mitglieder weiter. Die Mitglieder einer Einheit sehen die Fassung, die ihre Leitung weitergegeben hat.
  - **Anfrage:** Geht wie „nach unten“ bis zu den Mitgliedern. Mitglieder und Leitungen antworten. Jede Leitung wählt Antworten aus und sendet sie eine Stufe höher, dort erscheinen sie mit Herkunft („Produktion · Montage · Elena Fischer“).
  - Punkte und Antworten werden nur weggelassen, nicht umformuliert. Mindestens ein Punkt muss weitergehen, sonst „Nicht weitergeben“.
  - Nur Leitungen schreiben nach unten und stellen Anfragen.
- **Begründung:** Weglassen ist schnell, nachvollziehbar und verfälscht nichts. Einzelne Punkte statt Fliesstext machen das Weglassen erst möglich.
- **Folgen:** Ob Leitungen Punkte zusammenfassen oder ergänzen dürfen, ist offen (F-003). Was passiert, wenn eine Leitung nicht reagiert, ebenfalls (F-006).

### D-006 · Testen mit Demo-Firma und „Ansehen als“

- **Entscheidung:** Die App startet mit der Beispielfirma „Muster AG“ (3 Stufen, 7 Einheiten, 14 Personen) und je einer Beispielmeldung in jeder Richtung, die gerade unterwegs ist. Oben wählt man unter „Ansehen als“ jede Person und sieht die App aus ihrer Sicht, ohne Anmeldung. „Alle Meldungen“ zeigt, wo jede Meldung gerade wartet, und öffnet sie aus Sicht der wartenden Person. Jede Meldung zeigt ihren Weg durch die Stufen. Unter „Aufbau“ lässt sich die Demo zurücksetzen.
- **Begründung:** Die App ist für viele Personen auf mehreren Stufen gedacht; ohne Rollenwechsel bräuchte jeder Test mehrere Konten und Geräte. Annahme von Claude, weil der Inhaber die Frage offen liess (Alternativen: mehrere Test-Logins oder beides). Lässt sich jederzeit ändern.
- **Folgen:** Mit echter Anmeldung (F-001) bleibt „Ansehen als“ nur im Demo-Modus erhalten. Für einen Pilot mit Kollegen braucht es zusätzlich echte Logins.

## Technik und Betrieb

### D-001 · Web-App (PWA) auf GitHub Pages, gleiches Setup wie Cart on the Road

- **Entscheidung:** React 19, Vite, TypeScript, PWA (`vite-plugin-pwa`), später Supabase. Veröffentlicht auf GitHub Pages unter tminder.github.io/infotrain/ per Push auf `main`. Lint mit oxlint, Tests mit vitest und Playwright. Planung in `docs/01–05` wie bei Cart on the Road.
- **Begründung:** Bewährtes Setup des Inhabers, ohne Kosten, ohne Installation für Testpersonen.
- **Folgen:** GitHub Pages erlaubt keine kommerziellen Dienste; für den SaaS-Betrieb braucht es ein anderes Hosting (F-002). Eigene Domain offen (F-009).

### D-002 · Neue Versionen automatisch laden, Content-Security-Policy

- **Entscheidung:** Der Service Worker lädt neue Versionen automatisch. Zusätzlich vergleicht die App ihre Build-Kennung mit `version.json` und lädt bei Abweichung hart neu (nicht mitten im Tippen). Im Build gilt eine Content-Security-Policy, die nur die eigene Adresse und Supabase erlaubt.
- **Begründung:** Testpersonen sollen immer die neueste Version sehen. Die CSP begrenzt den Schaden bei eingeschleustem Code, wichtig bei vertraulichen Firmendaten.
- **Folgen:** Neue externe Dienste müssen in `vite.config.ts` (CSP) eingetragen werden.

### D-007 · Vorerst nur auf dem Gerät speichern, Supabase vorbereitet

- **Entscheidung:** Aufbau und Meldungen liegen vorerst im `localStorage` des Browsers. `supabase/schema.sql` enthält erst `ping()` und `schema_version()`; der Workflow „Supabase wach halten“ läuft, sobald es ein Supabase-Projekt und `.env.production` gibt. Das Skript bleibt mehrfach ausführbar, jede Änderung erhöht `SCHEMA_VERSION`.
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

- **Entscheidung:** Der Workflow auf GitHub prüft vor jedem Veröffentlichen Lint, Unit-Tests (`tests/`: Abläufe, Aufbau, Texte, Schema mit PGlite) und Oberflächen-Tests (`e2e/`: die drei Abläufe im Browser). Schlägt etwas fehl, wird nicht veröffentlicht.
- **Begründung:** Fehler im Ablauf würden Vertrauliches an die falsche Stufe geben (Z-2).
- **Folgen:** Neue Abläufe brauchen Tests im selben Commit.
