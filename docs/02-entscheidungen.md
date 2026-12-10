# Entscheidungen

Stand: 2026-12-10 · Nur aktuell gültige Entscheidungen, nach Bereichen geordnet, innerhalb eines Bereichs nach Nummer. Format: Entscheidung · Begründung · Folgen. Die Nummern bleiben, auch wenn ein Eintrag den Bereich wechselt; Code und Commits verweisen darauf.

## Übersicht

**Produkt** – Wie Informationen fliessen, wie die Firma abgebildet wird, wie getestet wird

- D-003 · Eine Organisationsstruktur, Stufen, Einheiten und Personen frei festlegbar
- D-004 · Datenmodell: Stufe, Einheit, Person, Runde mit Stationen
- D-005 · Gekürzt wird durch Weglassen von Punkten
- D-006 · Testen mit Demo-Firma und „Ansehen als“
- D-012 · Sammelrunde und Verteilrunde rund um die GL-Sitzung
- D-013 · Einblick: Vorgesetzte sehen alles darunter, auch Weggelassenes
- D-014 · Sammelrunde als Bericht
- D-016 · Jede Runde ist eine eigene Instanz mit Bericht und Hierarchie
- D-017 · Rückfragen zu einzelnen Punkten
- D-018 · Ausbau der Rückfragen: Zustände, Frist, Sichtbarkeit, Verteilrunde
- D-019 · Eigene Punkte, Rückfragen und Antworten bearbeiten
- D-020 · Punkte in einem grossen Textfeld schreiben (vorgemerkt)
- D-021 · Schlanke Formatierung: fett, kursiv, Aufzählungen, Links (vorgemerkt)

**Technik und Betrieb** – Plattform, Speicher, Sprachen, Tests

- D-001 · Web-App (PWA) auf GitHub Pages, gleiches Setup wie Cart on the Road
- D-002 · Neue Versionen automatisch laden, Content-Security-Policy
- D-007 · Vorerst nur auf dem Gerät speichern, Supabase vorbereitet
- D-008 · Oberfläche auf Deutsch und Englisch
- D-009 · Nicht in Suchmaschinen, solange im Aufbau
- D-010 · Automatische Tests vor jedem Veröffentlichen
- D-011 · Am Computer zuerst, jede Person sieht nur ihre Stufe und darunter
- D-015 · Geöffnete Runde in der Adresse

## Produkt

### D-003 · Eine Organisationsstruktur, Stufen, Einheiten und Personen frei festlegbar

- **Entscheidung:** Es gibt eine Organisationsstruktur (in der Oberfläche unter „Verwaltung“ hinter dem Zahnrad, im Code `Org`), die global gilt; jede Runde richtet sich nach ihr (D-012). Darin legt man die Stufen von oben nach unten fest (Anzahl und Namen frei, z. B. Geschäftsleitung – Abteilung – Team), jede mit einer Standardfrist für Sammelrunden in Tagen vor der GL-Sitzung. Neue Stufen kommen unten dazu; leere Stufen lassen sich entfernen. Es gibt genau eine oberste Einheit; jede andere Einheit liegt genau eine Stufe unter ihrer übergeordneten. Jede Person gehört zu einer Einheit, als Leitung oder Mitglied; eine Einheit kann mehrere Leitungen haben. In der obersten Einheit kann eine Person das Sekretariat sein. Fehlt einer Einheit die Leitung oder einer Stufe die Einheit, zeigt die Organisationsstruktur einen Hinweis.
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

- **Entscheidung:** Die App startet mit der Beispielfirma „Muster AG“ (3 Stufen, 7 Einheiten, 15 Personen, darunter das Sekretariat Eva Roth) und einer zusammenhängenden Geschichte (Hersteller von Metallbauteilen: Grosskunde Alpina Bau, verspäteter Stahllieferant, volles Lager, zusätzliche Schicht): eine Verteilrunde mit den Entscheiden der GL-Sitzung vor zwei Tagen (wartet bei den Abteilungen, enthält einen vertraulichen Punkt) und eine Sammelrunde für die Sitzung in einer Woche, die an diese Entscheide anknüpft (Logistik und Innendienst haben weitergegeben, Montage, Aussendienst und die Abteilungen sammeln noch). Beide haben genug Punkte, um einen ganzen Bericht zu ergeben. Die Daten sind relativ zum heutigen Tag. Oben wählt man unter „Ansehen als“ jede Person und sieht die App aus ihrer Sicht, ohne Anmeldung. Ein Klick in der Hierarchie einer Runde wechselt die Sicht nicht, sondern öffnet den Einblick (D-013). „Alle Runden“ zeigt, wo jede Runde gerade wartet, und öffnet sie aus Sicht der wartenden Person. In der Verwaltung (Zahnrad) lässt sich die Demo zurücksetzen.
- **Begründung:** Die App ist für viele Personen auf mehreren Stufen gedacht; ohne Rollenwechsel bräuchte jeder Test mehrere Konten und Geräte. Annahme von Claude, weil der Inhaber die Frage offen liess (Alternativen: mehrere Test-Logins oder beides). Lässt sich jederzeit ändern.
- **Folgen:** Mit echter Anmeldung (F-001) bleibt „Ansehen als“ nur im Demo-Modus erhalten. Für einen Pilot mit Kollegen braucht es zusätzlich echte Logins.

### D-012 · Sammelrunde und Verteilrunde rund um die GL-Sitzung

- **Entscheidung:** Informationen werden nicht einzeln weitergegeben, sondern in Runden. Eine Runde läuft in genau eine Richtung; Sammelrunde und Verteilrunde sind voneinander unabhängig. Im MVP gehört jede Runde zu einer Sitzung der Geschäftsleitung (Datum).
  - **Sammelrunde (vor der GL-Sitzung, nach oben):** Das Sekretariat startet sie. Jede Einheit bekommt eine offene Station. Mitglieder und Leitung tragen Punkte bei; die Leitung wählt aus und gibt gebündelt eine Stufe höher. Bei der GL kommt der Input mit Herkunft an, dazu, welche Einheiten noch ausstehen. Hat eine übergeordnete Einheit schon weitergegeben, kommt nichts mehr mit. Eine Leitung kann ihre Station wieder öffnen (nach „Weitergeben“ oder „Nicht weitergeben“), solange die übergeordnete Einheit noch nicht weitergegeben hat: Das schon Weitergegebene verschwindet oben wieder, die Einheit kann ergänzen und neu weitergeben.
  - **Verteilrunde (nach der GL-Sitzung, nach unten):** Das Sekretariat erfasst die Informationen aus der Sitzung. Sie gehen Stufe für Stufe nach unten, jede Leitung lässt Vertrauliches weg, auf der untersten Stufe sehen sie die Mitglieder.
  - **Fristen:** Jede Stufe hat eine Standardfrist in Tagen vor der Sitzung (in der Organisationsstruktur, ohne Angabe: Abteilung 2, Team 3, je tiefer desto früher). Beim Start werden daraus Daten; das Sekretariat kann sie pro Runde anpassen, höchstens bis zum Sitzungstag. Überfällige Fristen sind markiert.
  - **Sekretariat:** eigene Rolle für eine Person der obersten Einheit. Es startet Sammel- und Verteilrunden und setzt Fristen. Ohne Sekretariat darf das die Leitung der obersten Einheit.
  - Anfragen als eigene Art gibt es nicht; Fragen der GL gehen über die Sammelrunde.
  - Nicht im MVP: einzelne Meldungen ohne Runde (etwa für Dringendes, später gewünscht) und eigene Sitzungen von Abteilungen und Teams, die sich zur Kette bis zur GL verbinden (vielleicht später).
- **Begründung:** Vorgaben des Inhabers: In Firmen fliessen Informationen vor allem rund um die GL-Sitzungen; nach oben und nach unten sind getrennte Anlässe; Weitergegebenes soll sich wieder öffnen lassen, solange die nächste Stufe noch sammelt. Ein festes Datum gibt allen Stufen einen Takt. Standardfristen sparen Arbeit, anpassbare Fristen erlauben Ausnahmen.
- **Folgen:** Was bei verpasster Frist passiert, ist offen (F-006). Benachrichtigungen zu Start und Fristen fehlen noch (F-005).

### D-013 · Einblick: Vorgesetzte sehen alles darunter, auch Weggelassenes

- **Entscheidung:** Ein Klick auf eine Einheit oder Person in der Hierarchie einer Runde (D-016) öffnet den Einblick, ohne „Ansehen als“ zu wechseln. Er zeigt, was dort in dieser Runde vorliegt: bei einer Einheit den ganzen Bericht ihrer Station (D-014), bei einer Person ihre eigenen Beiträge mit „weitergegeben“ oder „weggelassen“. So sieht etwa die GL die einzelnen Beiträge aller Einheiten darunter, auch Punkte, die eine Leitung unterwegs weggelassen hat. Einblick gibt es nur in die eigene Einheit und darunter (D-011).
- **Begründung:** Vorgabe des Inhabers: Die GL soll die individuellen Informationen aller nachgelagerten Stufen anschauen können.
- **Folgen:** Weglassen kürzt, was standardmässig weitergeht, versteckt aber nichts vor Vorgesetzten. Ob Mitglieder das wissen müssen, gehört zu F-007. Mit echten Daten muss der Server dieselbe Regel durchsetzen (S-009).

### D-014 · Sammelrunde als Bericht

- **Entscheidung:** Was in einer Sammelrunde bei einer Einheit liegt, erscheint als zusammenhängendes Dokument: Titel „Information an die Geschäftsleitung“ (bzw. „Information von Produktion an Geschäftsleitung“), darunter Abschnitte „Information aus Abteilung …“ und darin „Information aus Team …“, jeweils mit den Punkten und dem Namen der Person. Einheiten, die noch nicht geliefert haben, stehen mit „Rückmeldung fehlt noch, Frist …“ (überfällig markiert) oder „Keine Information weitergegeben“ direkt im Bericht. Die Leitung wählt die Punkte direkt im Bericht ab. Die Verteilrunde erscheint ebenso als Dokument („Information aus der GL-Sitzung vom …“). Der Bericht lässt sich drucken (oder als PDF speichern); dabei fallen Navigation und Bedienelemente weg.
- **Begründung:** Vorgaben des Inhabers: Die Informationen sollen wie ein Bericht daherkommen, nicht als Liste einzelner Meldungen, und fehlende Rückmeldungen direkt im Bericht zeigen. Die Gliederung zeigt die Herkunft, ohne sie in jedem Punkt zu wiederholen.
- **Folgen:** Die Herkunft wird über die weitergegebenen Punkte (`src`) bis zur Einheit zurückverfolgt. Export als Word oder PDF-Datei ist noch nicht gebaut.

### D-016 · Jede Runde ist eine eigene Instanz mit Bericht und Hierarchie

- **Entscheidung:** Eine Runde wird als abgeschlossene Einheit behandelt. Geöffnet hat sie zwei Ansichten: **Bericht** (was bei der eigenen Einheit liegt, mit Auswahl und Weitergeben, D-014) und **Hierarchie** (Baum ab der eigenen Einheit mit dem Stand jeder Einheit in dieser Runde, „zu tun“ bei Personen, die in dieser Runde etwas erledigen müssen, und Einblick per Klick, D-013). Es gibt keinen rundenübergreifenden Baum und keine Zähler über alle Runden.
- **Begründung:** Vorgabe des Inhabers: offene Punkte pro Runde anzeigen, nicht global; jede Runde ist eine eigene, abgeschlossene Instanz.
- **Folgen:** Wer wissen will, was bei einer Person über alle Runden offen ist, sieht das nur im Eingang dieser Person (über „Ansehen als“).

### D-017 · Rückfragen zu einzelnen Punkten

- **Entscheidung:** In einer Sammelrunde können Leitungen und das Sekretariat einer höheren Stufe zu jedem Punkt aus einer Einheit unter ihnen eine Rückfrage stellen („Rückfrage“ beim Punkt im Bericht). Die Rückfrage hängt am ursprünglichen Punkt und ist überall sichtbar, wo der Punkt im Bericht steht. Antworten können die Person, die den Punkt beigetragen hat, und die Leitung ihrer Einheit. Offene Rückfragen erscheinen im Eingang („Rückfrage beantworten“) und in der Hierarchie als „zu tun“, auch wenn die Einheit schon weitergegeben hat. Mitglieder, Kolleginnen in derselben Einheit und andere Äste fragen nicht; die Leitung der eigenen Einheit darf künftig auch fragen (D-018, Punkt 9). Die Demo enthält eine beantwortete Rückfrage der Produktion und eine offene der GL an die Logistik.
- **Begründung:** Vorgabe des Inhabers: Höhere Stufen sollen zu einzelnen Punkten nachfragen können, ohne Mail oder Chat (Z-3). Die Antwort bleibt beim Punkt und damit im Bericht nachvollziehbar.
- **Folgen:** Es gibt keine Benachrichtigung (F-005). Ausbau mit Zuständen, Frist, Sichtbarkeit und Verteilrunde: D-018. „Bewusst nicht: kein Chat“ (Ziele) bleibt: Rückfragen sind kurz und an einen Punkt gebunden.

### D-018 · Ausbau der Rückfragen: Zustände, Frist, Sichtbarkeit, Verteilrunde

- **Entscheidung:** (1) Wer eine Rückfrage samt Antwort sieht, ist eine Einstellung für die ganze Firma, nicht pro Rückfrage: nur die Beteiligten (fragende Person, wer antworten darf, Leitungen auf dem Weg dazwischen) oder alle, die den Punkt sehen. Standard: nur die Beteiligten. (2) Auch in der Verteilrunde gibt es Rückfragen. Wer einen Punkt erhalten hat, fragt standardmässig bei der direkten Leitung der Stufe darüber nach, nicht direkt bei der GL. Weiss die Leitung die Antwort nicht, gibt sie die Rückfrage eine Stufe weiter nach oben. (3) Kein Chat: Eine Rückfrage ist offen, beantwortet oder erledigt. Wer fragt, schliesst sie ab oder fasst einmal nach. (4) Frist ist der Sitzungstermin der Runde. Danach ist eine offene Rückfrage nicht mehr „zu tun“, sondern steht im Bericht als „unbeantwortet“. (5) Fragt eine höhere Stufe direkt bei einer Einheit nach, sehen die Leitungen auf dem Weg dazwischen die Rückfrage und dürfen selbst antworten. (6) Wer fragt, sieht „Antwort erhalten“ im Eingang, bis die Antwort geöffnet ist. (7) Beantwortete Rückfragen erscheinen im gedruckten Bericht unter dem Punkt. (8) Im Bericht sind Rückfragen dezent: am Punkt nur ein kleines Sprechblasen-Symbol mit Zahl, ein Klick klappt sie auf. Aufgeklappt sind nur Rückfragen, die man selbst gestellt hat oder beantworten muss. „Rückfrage“ erscheint erst beim Überfahren mit der Maus (auf Geräten ohne Maus immer). (9) Auch die Leitung einer Einheit kann zu Punkten ihrer eigenen Mitglieder Rückfragen stellen, nicht nur höhere Stufen. Punkt 9 ist noch nicht umgesetzt.
- **Begründung:** Kritische Prüfung der Rückfragen (D-017); der Inhaber hat alle Vorschläge bestätigt, die Sichtbarkeit als Einstellung „für ganze firma, nicht pro frage“ und Rückfragen in der Verteilrunde „nur den direkten vorgesetzten“. Heikle Fragen sollen nicht automatisch im ganzen Team landen, und die Kette bleibt auch bei Rückfragen nach oben erhalten. Rückfragen waren im Bericht „viel zu gut sichtbar“; der Inhaber hat Symbol mit Zahl und Anzeige beim Überfahren gewählt. Punkt 9: „team lead soll auch rückfragen stellen können“.
- **Folgen:** Die Einstellung steht in der Verwaltung unter „Rückfragen“. Die Frist gilt nur in der Sammelrunde; die Verteilrunde findet nach der Sitzung statt und hat keine Frist für Rückfragen. Die Antwort auf eine Rückfrage in der Verteilrunde sehen standardmässig nur die Beteiligten, nicht alle, die den Punkt erhalten haben. Die Demo enthält in beiden Runden Rückfragen, darunter eine neue Antwort für Peter Huber.

### D-019 · Eigene Punkte, Rückfragen und Antworten bearbeiten

- **Entscheidung:** Wer etwas geschrieben hat, kann es korrigieren, solange noch niemand darauf aufbaut. Punkte in der Sammelrunde: die Person, die ihn beigetragen hat, solange ihre Einheit noch nicht weitergegeben hat (nach „Wieder öffnen“ wieder). Punkte der Verteilrunde: das Sekretariat bzw. die GL, solange noch keine Einheit weitergegeben hat. Rückfrage: bis zur Antwort. Antwort: bis zum Nachfassen. Nachfrage: bis zur Antwort darauf. Nach „erledigt“ und nach der Frist nichts mehr. Bearbeitetes trägt den Vermerk „(bearbeitet)“; eine geänderte Antwort erscheint wieder als „Antwort erhalten“. Der Stift erscheint wie „Rückfrage“ erst beim Überfahren mit der Maus.
- **Begründung:** Vorgabe des Inhabers: „Punkte sowie fragen und antworten sollen bearbeitbar werden“. Die Grenzen verhindern, dass sich etwas ändert, das andere schon gelesen, weitergegeben oder beantwortet haben.
- **Folgen:** Leitungen ändern fremde Punkte weiterhin nicht (D-005, F-003). Frühere Fassungen werden nicht gespeichert, nur der Zeitpunkt der letzten Änderung.

### D-020 · Punkte in einem grossen Textfeld schreiben (vorgemerkt)

- **Entscheidung:** Neue Punkte schreiben und bearbeiten geschieht künftig in einem grossen Textfeld wie in einem Dokument. Jeder Absatz oder Aufzählungspunkt wird ein Punkt mit fester Identität. Beim Bearbeiten bleiben die Punkte erhalten; Punkte mit Rückfragen sind markiert und warnen vor dem Löschen. Noch nicht umgesetzt; heute gibt es ein Eingabefeld pro neuem Punkt und Bearbeiten pro Punkt (D-019).
- **Begründung:** Wahl des Inhabers („3 vormerken aber noch nicht umsetzen“) unter drei Möglichkeiten: freies Textfeld pro Einheit (Rückfragen und Weglassen pro Punkt gingen verloren), Felder pro Punkt (wirkt wie ein Formular), Textfeld mit erkannten Punkten. Schreiben fühlt sich an wie in einem Dokument, Rückfragen, Weglassen und Bearbeiten funktionieren trotzdem pro Punkt.
- **Folgen:** Die Regeln aus D-019 (wer wann bearbeiten darf) gelten im Textfeld weiter. Formatierung: D-021. Vertiefte Prüfung des Konzepts (2026-12-10), Lösungen für die Umsetzung:
  1. **Feste Identität der Punkte:** Ein einfaches Textfeld kann Absätze beim Umstellen, Teilen und Zusammenführen nicht verlässlich ihren Punkten zuordnen (Vergleich von Texten rät nur). Darum ein Block-Editor (z. B. Tiptap/ProseMirror, läuft im Browser, kein externer Dienst), in dem jeder Punkt ein Block mit eigener ID ist.
  2. **Teilen (Enter mitten im Punkt):** Der erste Teil behält ID, Rückfragen und Herkunft, der zweite wird ein neuer Punkt. **Zusammenführen (Rücktaste am Anfang):** Der obere Punkt bleibt; hat der untere Rückfragen, ist Zusammenführen gesperrt mit Hinweis.
  3. **Verschachtelte Aufzählungen:** Nur die oberste Ebene ist ein Punkt; Unterpunkte gehören zu ihrem Punkt und gehen mit ihm weiter oder fallen mit ihm weg. Zeilenumbruch mit Umschalt+Enter bleibt im Punkt.
  4. **Fremde und gesperrte Punkte:** Punkte anderer Personen und bereits weitergegebene Punkte erscheinen im Feld schreibgeschützt (grau, mit Name), damit D-005 und D-019 gelten. Jede Person hat ihr eigenes Feld „Meine Punkte“ und sammelt ihre Punkte selbst; der Bericht zeigt alle Punkte der Einheit zusammen (Entscheid des Inhabers: „jede person im team soll seine punkte selber sammeln“). Fremde Punkte stehen darum nie im eigenen Feld, nur bereits weitergegebene eigene Punkte sind schreibgeschützt.
  5. **Löschen:** Punkte ohne Rückfragen lassen sich löschen, solange die Einheit nicht weitergegeben hat. Punkte mit Rückfragen lassen sich nur zurückziehen: Sie bleiben durchgestrichen im Bericht stehen, Rückfragen und Antworten bleiben sichtbar (Entscheid des Inhabers zum Vorschlag: „Ja“).
  6. **Weglassen und Rückfragen** bleiben im Bericht pro Punkt (Häkchen, Sprechblase); das Textfeld ist nur zum Schreiben. Im Feld zeigt eine Sprechblase am Rand, welche Punkte Rückfragen haben.
  7. **Einfügen aus Word, Outlook, Webseiten:** Alles ausser fett, kursiv, Aufzählungen und Links wird entfernt (Farben, Schriften, Überschriften, Tabellen, Bilder). Überschriften werden Absätze, Tabellenzeilen je ein Absatz. Ergibt das Einfügen mehr als 5 Punkte, fragt die App nach („12 Punkte erkannt – so übernehmen oder als einen Punkt?“).
  8. **„(bearbeitet)“:** Erscheint erst bei Änderungen, nachdem andere den Punkt sehen konnten (nach dem Speichern und mehr als 10 Minuten später, oder sobald es Rückfragen gibt). Sonst stünde nach jedem Tippfehler „bearbeitet“.
  9. **Speichern:** automatisch beim Verlassen des Felds und nach kurzer Pause, mit sichtbarem „gespeichert“. Mit Supabase (D-007) dürfen zwei Personen nicht denselben Punkt gleichzeitig überschreiben: Speichern pro Punkt, nicht pro Feld.
  10. **Länge:** Sehr lange Punkte machen den Bericht unlesbar. Weicher Hinweis ab etwa 500 Zeichen, keine harte Grenze.
  11. **Verteilrunde:** Das Sekretariat schreibt die Informationen aus der GL-Sitzung im selben Editor.
  12. **Handy und Barrierefreiheit:** Block-Editoren sind am Handy und mit Screenreadern heikler als einfache Felder. Am Computer zuerst (D-011), Bedienung per Tastatur und Screenreader bei der Umsetzung prüfen (S-006).
  13. **Aufwand:** Ein Block-Editor ist eine neue, grössere Abhängigkeit (rund 100 kB). Vor der Umsetzung kurz gegen eine schlankere Lösung abwägen.

### D-021 · Schlanke Formatierung: fett, kursiv, Aufzählungen, Links (vorgemerkt)

- **Entscheidung:** Punkte, Rückfragen und Antworten erlauben fett, kursiv, Aufzählungen und Links, wie in einer kurzen E-Mail. Bedienung über eine kleine Werkzeugleiste, wahlweise mit Markdown-Kürzeln (z. B. `**fett**`). Keine Überschriften, Tabellen, Bilder, Farben oder Schriftgrössen. Noch nicht umgesetzt.
- **Begründung:** Antwort des Inhabers auf die Frage nach Formatierung („Ja“ zum Vorschlag). Reicht für einen Bericht, bleibt im Druck einheitlich; die Gliederung macht der Bericht selbst (D-014).
- **Folgen:** Gespeichert wird ein eingeschränktes Markdown pro Punkt, angezeigt ohne eigenes HTML (Schutz vor eingeschleustem Code). Links nur mit `https:`, `http:` und `mailto:`, öffnen in neuem Tab ohne Vorschau, damit keine Inhalte an Dritte gehen (Z-2). Aufzählungen innerhalb eines Punkts sind Unterpunkte (D-020, Punkt 3).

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

- **Entscheidung:** Der Workflow auf GitHub prüft vor jedem Veröffentlichen Lint, Unit-Tests (`tests/`: Abläufe, Aufbau, Texte, Schema mit PGlite) und Oberflächen-Tests (`e2e/`: Sammel- und Verteilrunde, neue Runde, Organisationsstruktur, Hierarchie pro Runde und Adresse im Browser, am Bildschirm und im Handy-Format). Schlägt etwas fehl, wird nicht veröffentlicht.
- **Begründung:** Fehler im Ablauf würden Vertrauliches an die falsche Stufe geben (Z-2).
- **Folgen:** Neue Abläufe brauchen Tests im selben Commit.

### D-011 · Am Computer zuerst, jede Person sieht nur ihre Stufe und darunter

- **Entscheidung:** Infotrain ist eine Business-Anwendung und wird zuerst für den Computer gebaut. Ab 1000 px Breite stehen im Eingang und bei „Alle Runden“ die Liste und die geöffnete Runde nebeneinander, die Runde in voller Breite. Schmaler bleibt die einspaltige Ansicht. Jede Person sieht nur ihre eigene Einheit und alles darunter, nichts darüber und nichts daneben (Hierarchie einer Runde, D-016; Einblick, D-013). „Neue Runde“ und „Alle Runden“ sehen nur Sekretariat und GL-Leitung. Die Organisationsstruktur liegt nicht in einem Bereich, sondern hinter dem Zahnrad oben rechts („Verwaltung“), ebenfalls nur für Sekretariat und GL-Leitung; dort kommen später auch Benutzer und weitere Einstellungen hin. Die Oberflächen-Tests laufen am Bildschirm (1440×900) und zusätzlich im Handy-Format (390×760).
- **Begründung:** Vorgaben des Inhabers: SaaS für Firmen, nicht primär als Handy-App; jede Person soll höchstens bis zu ihrer Stufe sehen; die Organisationsstruktur soll versteckt statt als Bereich erscheinen. Leitungen arbeiten am Schreibtisch.
- **Folgen:** Neue Ansichten zuerst für den Bildschirm entwerfen, aber auf dem Handy bedienbar halten. Die Prüfung von Hand (R-002) beginnt am Computer. „Ansehen als“ zeigt in der Demo weiterhin alle Personen. Die Sichtbarkeit gilt nur in der Oberfläche, die Daten liegen vollständig im Browser (S-009).
### D-015 · Geöffnete Runde in der Adresse

- **Entscheidung:** Eine geöffnete Runde steht in der Adresse als `#/runde/<id>` (Bericht) oder `#/runde/<id>/hierarchie` (z. B. `tminder.github.io/infotrain/#/runde/demo-sammelrunde`). Ein Link öffnet sie direkt, Zurück im Browser schliesst sie. Die Demo-Runden haben feste IDs (`demo-sammelrunde`, `demo-verteilrunde`). Mit `#` statt eigener Pfade, weil GitHub Pages keine Weiterleitung auf `index.html` kennt.
- **Begründung:** Vorgabe des Inhabers. Runden lassen sich so verlinken, etwa in einer Einladung zur GL-Sitzung.
- **Folgen:** Neu gestartete Runden haben zufällige IDs und liegen nur im eigenen Browser (D-007); ihre Links funktionieren erst mit Supabase auch bei anderen. Ein Link zeigt die Runde aus Sicht der Person, die unter „Ansehen als“ gewählt ist.
