# Entscheidungen

Stand: 2026-12-18

## Übersicht

**Produkt** – Wie Informationen fliessen, wie die Firma abgebildet wird, wie getestet wird

- D-003 · Eine Organisationsstruktur, Stufen, Einheiten und Personen frei festlegbar
- D-004 · Datenmodell: Stufe, Einheit, Person, Runde mit Stationen
- D-005 · Gekürzt wird durch Weglassen von Punkten
- D-006 · Testen mit Demo-Firma und „Ansehen als“
- D-012 · Sammelrunde und Verteilrunde rund um einen Termin
- D-014 · Sammelrunde als Bericht
- D-016 · Jede Runde ist eine eigene Instanz
- D-017 · Rückfragen zu einzelnen Punkten
- D-018 · Ausbau der Rückfragen: Zustände, Frist, Sichtbarkeit, Verteilrunde
- D-019 · Eigene Punkte, Rückfragen und Antworten bearbeiten
- D-020 · Eigene Punkte direkt im Bericht schreiben
- D-021 · Schlanke Formatierung: fett, kursiv, Aufzählungen, Links
- D-022 · Weitergeben in zwei Schritten
- D-023 · Eingang ohne Tab „Alle Runden“, Stand der Runde auf der Karte
- D-024 · „Ich bin fertig“ für Mitglieder
- D-025 · Verteilrunde wie Sammelrunde: im Bericht schreiben
- D-026 · Aufgeräumte Oberfläche: keine Tabs, Rückfragen am Punkt, klare Zustände
- D-027 · Rückfragen wie Kommentare in Word: Randspalte rechts, am Handy Fenster von unten
- D-028 · Rückfrage öffnet den betroffenen Punkt
- D-029 · Rückfragen mit Verlauf, klarem Bezug, Bearbeiten, Löschen und Wieder öffnen
- D-030 · Umschalter „Bericht | Stand“ statt Tabs Bericht und Hierarchie
- D-031 · Exportieren als PDF, Word oder Text statt Drucken
- D-032 · Punkt anklicken statt „Rückfrage“ beim Überfahren
- D-033 · Ein Rückfrage-Verlauf pro Punkt, für alle sichtbar
- D-034 · Verteilrunde: alle GL-Mitglieder wirken mit
- D-035 · UI-Feinschliff: Datum TT.MM.JJJJ, eine Schrift, kompakte Rückfrage-Karten
- D-036 · Beiträge direkt im Text bearbeiten
- D-037 · Warnung beim Weitergeben vor Fristende
- D-038 · Sammel- und Verteilrunde mit gleichem Aufbau
- D-039 · Leitung bearbeitet fremde Punkte, sichtbar
- D-040 · „Ansehen als“: Runde bleibt offen, Einheiten wie im Aufbau
- D-041 · Allgemein statt nur GL-Sitzung, ein Feld „Titel“
- D-042 · Wer Runden startet, nach Rolle einstellbar
- D-043 · Runden ab einer Abteilung, Verteilrunde startet ohne Punkte
- D-045 · „Stand“: pro Einheit nur offen oder erledigt
- D-046 · Fristen: vorgeschlagen ohne Wochenenden, von den Leitungen anpassbar, auch für Mitglieder
- D-047 · Schlankere Ansicht der Leitung: eine Zeile für Fristen und Stand, nur der passende Knopf
- D-048 · Im Editor: Enter = neue Zeile, zweimal Enter = neuer Punkt
- D-049 · Weniger Hinweistexte in den Runden, „Fertig gemeldet ✓“, erledigte Rückfragen als ✓
- D-050 · Fristen mit verbleibenden Tagen
- D-051 · Knöpfe zum Weitergeben oben, beim Scrollen sichtbar
- D-052 · Sammelrunde: „Keine Information“, „Bericht vollständig“, abgehängte Einheiten
- D-053 · Verteilrunde: „an alle verteilt“, Hinweis bei „Nichts weitergeben“; leerer Eingang
- D-054 · Eingang in drei Gruppen, Sammelrunde endet nach dem Termin
- D-055 · Stand auf einen Blick: Statuszeile
- D-056 · Fristen und „Fertig“ als kleine Blöcke
- D-057 · „Wartet auf“ nach Einheiten gruppiert
- D-058 · Vertrauliche Punkte in der Verteilrunde
- D-059 · Verteilrunde: Die GL gibt aktiv weiter und kann wieder öffnen
- D-060 · Serien: Punkte vom letzten Mal übernehmen
- D-061 · Verteilrunde: „wartet“ oder „nichts erhalten“
- D-062 · Kopf einer Runde entschlackt: bereit oder was fehlt
- D-063 · Am Handy kein Zoom beim Tippen in Felder
- D-064 · Export ohne Rückfragen
- D-065 · Keine festen Namen für Stufen in der App
- D-066 · „Stand“ als eingerückte Liste
- D-067 · Stabsstellen: schreiben direkt in den Bericht darüber, empfangen nur
- D-071 · Stimmiges UX: Aufgabe vor Inhalt, gleiche Bausteine, Farbe heisst Zustand
- D-072 · Verwaltung: Baum links, gewählte Einheit rechts
- D-074 · Personen und Einheiten aus Excel importieren
- D-075 · Sekretariat in jeder Einheit, als Assistenz der Leitung

**Technik und Betrieb** – Plattform, Speicher, Sprachen, Tests

- D-001 · Web-App (PWA) auf GitHub Pages, gleiches Setup wie Cart on the Road
- D-002 · Neue Versionen automatisch laden, Content-Security-Policy
- D-007 · Vorerst nur auf dem Gerät speichern, Supabase vorbereitet
- D-008 · Oberfläche auf Deutsch und Englisch
- D-009 · Nicht in Suchmaschinen, solange im Aufbau
- D-010 · Automatische Tests vor jedem Veröffentlichen
- D-011 · Am Computer zuerst, jede Person sieht nur ihre Stufe und darunter
- D-015 · Geöffnete Runde in der Adresse
- D-068 · Firmendaten im Microsoft 365 der Kunden, nicht bei Infotrain
- D-069 · Infotrain zahlt Speicher und Aufrufe bei Microsoft
- D-070 · Demo-Website löscht nach 7 Tagen ohne Besuch
- D-073 · Anmeldung nur mit dem Firmenkonto, Personen aus dem Verzeichnis
- D-076 · Teams-App aus demselben Build, Anmeldung per MSAL ohne Server
- D-077 · Teams-App: Einheiten aus Microsoft-365-Gruppen (Rückfall)
- D-078 · Teams-App: Ablage in SharePoint Embedded, jede Einheit schreibt nur in ihren Container
- D-079 · Nächtlicher Test der echten Anmeldung im Test-Tenant
- D-080 · Teams-App: Einheiten aus den Vorgesetzten in Entra
- D-081 · Teams-App: Letzte Änderung am Aufbau zurückstellen

## Produkt

### D-003 · Eine Organisationsstruktur, Stufen, Einheiten und Personen frei festlegbar

- **Entscheidung:** Es gibt eine Organisationsstruktur (in der Oberfläche unter „Verwaltung“ hinter dem Zahnrad, im Code `Org`), die global gilt; jede Runde richtet sich nach ihr (D-012). Darin legt man die Stufen von oben nach unten fest (Anzahl und Namen frei, z. B. Geschäftsleitung – Abteilung – Team), jede mit einer Standardfrist für Sammelrunden in Arbeitstagen vor dem Termin (D-046). Neue Stufen kommen unten dazu; leere Stufen lassen sich entfernen. Es gibt genau eine oberste Einheit; jede andere Einheit liegt genau eine Stufe unter ihrer übergeordneten. Eine Einheit kann eine Stabsstelle sein (D-067). Jede Person gehört zu einer Einheit, als Leitung oder Mitglied; eine Einheit kann mehrere Leitungen haben. In jeder Einheit ausser Stabsstellen kann eine Person das Sekretariat sein (D-075). Fehlt einer Einheit die Leitung oder einer Stufe die Einheit, zeigt die Organisationsstruktur einen Hinweis. Die Verwaltung hat die Reiter Aufbau (Einheiten und Personen, D-072), Import (D-074), Stufen, Runden starten (D-042) und Demo.
- **Begründung:** Jede Firma ist anders aufgebaut und benennt ihre Stufen anders (Anforderung des Inhabers). Ohne Leitung bliebe eine Runde hängen. Eine einzige Struktur hält das MVP einfach.
- **Folgen:** Mehrere Organisationsstrukturen (z. B. pro Runde wählbar) sind vielleicht später gewünscht; dann müsste eine Runde festhalten, zu welcher Struktur sie gehört. Personen in mehreren Einheiten gehen noch nicht (F-008). Einheiten und Personen lassen sich umbenennen, Personen verschieben und Einheiten innerhalb ihrer Stufe umhängen (D-072); Stufen oben einfügen fehlt (S-002).

### D-004 · Datenmodell: Stufe, Einheit, Person, Runde mit Stationen

- **Entscheidung:** Eine Runde hat Richtung (Sammelrunde nach oben, Verteilrunde nach unten), Titel, Datum der GL-Sitzung, wer sie gestartet hat und bei Sammelrunden vorgeschlagene Fristen pro Stufe; angepasste Fristen stehen bei der Station (D-046). Für jede Einheit, die sie erreicht, gibt es eine Station mit den Punkten dort und dem Stand (offen, weitergegeben, angehalten). Punkte der Sammelrunde tragen ihre Herkunft nur als Verweis: der ursprüngliche Punkt die Person (`by`), jede weitergegebene Kopie den Punkt darunter (`src`). Die Namen („Produktion · Montage · Elena Fischer“) setzt `originLabel` beim Anzeigen zusammen, damit Umbenennen überall wirkt. Wird eine Person entfernt, fehlt ihr Name bei ihren Punkten. Logik als reine Funktionen in `src/lib/flow.ts` und `src/lib/structure.ts`, ohne Speicher und Oberfläche.
- **Begründung:** Jede Stufe sieht ihre eigene Fassung, und der ganze Weg bleibt nachvollziehbar (Z-2). Reine Funktionen lassen sich vollständig testen und später auf dem Server wiederverwenden.
- **Folgen:** Jeder Schritt in `flow.ts` bekommt die handelnde Person und prüft selbst, ob sie ihn ausführen darf, auch Weitergeben, Nichts weitergeben und Wieder öffnen; die Oberfläche blendet nur aus, was nicht geht. Tests halten pro Rolle fest, wer was darf. Mit echten Daten (D-068) liegen Runden und Stationen pro Einheit in Containern; Microsoft setzt nur die Sichtbarkeit durch, die übrigen Regeln gelten in `flow.ts` und die Sichtbarkeit aus D-011 (S-009).

### D-005 · Gekürzt wird durch Weglassen von Punkten

- **Entscheidung:** Informationen bestehen aus einzelnen Punkten. Wer weitergibt, wählt Punkte ab. In der Sammelrunde kann die Leitung fremde Punkte vorher sichtbar bearbeiten (D-039). Mindestens ein Punkt muss weitergehen, sonst „Nichts weitergeben“.
  - **Sammelrunde:** Die Leitung wählt ab, was für die nächste Stufe unwichtig ist. Die eigene Station behält alle Punkte; oben erscheinen die weitergegebenen mit Herkunft („Produktion · Montage · Elena Fischer“).
  - **Verteilrunde:** Die Leitung wählt ab, was nicht weitergehen soll. Ihre Mitglieder und die Einheiten darunter sehen nur die weitergegebene Fassung. Als vertraulich markierte Punkte gehen nie weiter (D-058).
- **Begründung:** Weglassen ist schnell, nachvollziehbar und verfälscht nichts. Einzelne Punkte statt Fliesstext machen das Weglassen erst möglich.
- **Folgen:** Ob Leitungen in der Verteilrunde umformulieren oder ergänzen dürfen, ist offen (F-003). Was passiert, wenn eine Leitung ihre Frist verpasst, ebenfalls (F-006).

### D-006 · Testen mit Demo-Firma und „Ansehen als“

- **Entscheidung:** Die App startet mit der Beispielfirma „Muster AG“ (3 Stufen, 7 Einheiten, 15 Personen, darunter das Sekretariat Eva Roth) und einer zusammenhängenden Geschichte (Hersteller von Metallbauteilen: Grosskunde Alpina Bau, verspäteter Stahllieferant, volles Lager, zusätzliche Schicht): eine abgeschlossene Sammelrunde vor zwei Wochen, die die laufende Sammelrunde fortsetzt (D-060), eine Verteilrunde mit den Entscheiden der GL-Sitzung vor zwei Tagen (wartet bei den Abteilungen, enthält einen vertraulichen Punkt) und eine Sammelrunde für die Sitzung in einer Woche, die an diese Entscheide anknüpft (Logistik und Innendienst haben weitergegeben, Montage, Aussendienst und die Abteilungen sammeln noch). Beide haben genug Punkte, um einen ganzen Bericht zu ergeben. Die Daten sind relativ zum heutigen Tag. Oben wählt man unter „Ansehen als“ jede Person und sieht die App aus ihrer Sicht, ohne Anmeldung. Als Testhilfe steht vor jedem Namen die Stufe als Zeichen (① oberste Stufe, ② darunter, …). Einen Hinweis auf die Demo und eine Zeile „Du bist …“ gibt es nicht mehr; wer man ist, zeigt „Ansehen als“. In der Verwaltung (Zahnrad) lässt sich die Demo zurücksetzen.
- **Begründung:** Die App ist für viele Personen auf mehreren Stufen gedacht; ohne Rollenwechsel bräuchte jeder Test mehrere Konten und Geräte. Annahme von Claude, weil der Inhaber die Frage offen liess (Alternativen: mehrere Test-Logins oder beides). Lässt sich jederzeit ändern.
- **Folgen:** Mit echter Anmeldung (D-073) bleibt „Ansehen als“ nur im Demo-Modus erhalten. Für einen Pilot mit Kollegen braucht es zusätzlich echte Logins.

### D-012 · Sammelrunde und Verteilrunde rund um einen Termin

- **Entscheidung:** Informationen werden nicht einzeln weitergegeben, sondern in Runden. Eine Runde läuft in genau eine Richtung; Sammelrunde und Verteilrunde sind voneinander unabhängig. Jede Runde hat einen Termin (Datum), z. B. eine Sitzung der Geschäftsleitung oder einen Stichtag (D-041).
  - **Sammelrunde (bis zum Termin, nach oben):** Das Sekretariat startet sie. Jede Einheit bekommt eine offene Station. Mitglieder und Leitung tragen Punkte bei; die Leitung wählt aus und gibt gebündelt eine Stufe höher. Bei der obersten Einheit kommt der Input mit Herkunft an, dazu, welche Einheiten noch ausstehen. Hat eine übergeordnete Einheit schon weitergegeben, kommt nichts mehr mit. Eine Leitung kann ihre Station wieder öffnen (nach „Weitergeben“ oder „Nichts weitergeben“), solange die übergeordnete Einheit noch nicht weitergegeben hat: Das schon Weitergegebene verschwindet oben wieder, die Einheit kann ergänzen und neu weitergeben.
  - **Verteilrunde (nach unten):** Sie startet ohne Punkte; alle Mitglieder der Einheit, bei der sie beginnt, schreiben die Informationen danach in der Runde (D-034, D-043), Leitung oder Sekretariat geben sie aktiv weiter (D-059). Sie gehen Stufe für Stufe nach unten, jede Leitung lässt weg, was nicht weitergehen soll; vertrauliche Punkte erreichen nur die Leitungen der Stufe darunter (D-058). Auf der untersten Stufe sehen sie die Mitglieder.
  - **Fristen:** Jede Stufe hat eine Standardfrist in Arbeitstagen vor dem Termin (in der Organisationsstruktur, ohne Angabe: Abteilung 2, Team 3, je tiefer desto früher). Daraus schlägt Infotrain beim Start Fristen vor; die Leitungen passen sie an (D-046). Überfällige Fristen sind markiert.
  - **Sekretariat:** eigene Rolle in einer Einheit, als Assistenz ihrer Leitung (D-075). Wer Sammel- und Verteilrunden startet, legt die Verwaltung nach Rolle fest; Standard sind Sekretariat und Leitung der obersten Einheit (D-042).
  - Anfragen als eigene Art gibt es nicht; Fragen der GL gehen über die Sammelrunde.
  - Nicht im MVP: einzelne Meldungen ohne Runde (etwa für Dringendes, später gewünscht) und eigene Sitzungen von Abteilungen und Teams, die sich zur Kette bis zur GL verbinden (vielleicht später).
- **Begründung:** Vorgaben des Inhabers: In Firmen fliessen Informationen vor allem rund um die GL-Sitzungen; nach oben und nach unten sind getrennte Anlässe; Weitergegebenes soll sich wieder öffnen lassen, solange die nächste Stufe noch sammelt. Ein festes Datum gibt allen Stufen einen Takt. Standardfristen sparen Arbeit, anpassbare Fristen erlauben Ausnahmen.
- **Folgen:** Was bei verpasster Frist passiert, ist offen (F-006). Benachrichtigungen zu Start und Fristen fehlen noch (F-005).

### D-014 · Sammelrunde als Bericht

- **Entscheidung:** Was in einer Sammelrunde bei einer Einheit liegt, erscheint als zusammenhängendes Dokument: Titel „Information für Geschäftsleitung“ (bzw. „Information von Produktion für Geschäftsleitung“), darunter Abschnitte „Information von Abteilung …“ und darin „Information von Team …“ (überall „von … für …“, damit der Titel bei jedem Namen der obersten Einheit stimmt), jeweils mit den Punkten und dem Namen der Person. Einheiten, die noch nicht geliefert haben, stehen mit „Rückmeldung fehlt noch, Frist Di., 15.12. · noch 2 Tage“ (überfällig rot, D-050) oder „Keine Information weitergegeben“ bzw. „Nicht rechtzeitig weitergegeben.“ (D-052) direkt im Bericht. Die Leitung wählt die Punkte direkt im Bericht ab. Die Verteilrunde erscheint ebenso als Dokument („Information aus der GL-Sitzung vom …“). Der Bericht lässt sich exportieren (D-031); dabei fallen Navigation und Bedienelemente weg. Am Bildschirm tragen die Abschnitte nur den Namen der Einheit und rechts die Anzahl Punkte, die Einheiten darunter lassen sich zuklappen; der Titel „Information für …“ und die langen Abschnittstitel stehen nur im Export (D-071).
- **Begründung:** Vorgaben des Inhabers: Die Informationen sollen wie ein Bericht daherkommen, nicht als Liste einzelner Meldungen, und fehlende Rückmeldungen direkt im Bericht zeigen. Die Gliederung zeigt die Herkunft, ohne sie in jedem Punkt zu wiederholen.
- **Folgen:** Die Herkunft wird über die weitergegebenen Punkte (`src`) bis zur Einheit zurückverfolgt.

### D-016 · Jede Runde ist eine eigene Instanz

- **Entscheidung:** Eine Runde wird als abgeschlossene Einheit behandelt. Geöffnet zeigt sie einen Bericht mit dem Umschalter „Bericht | Stand“ (D-030); bei Personen, die in dieser Runde etwas erledigen müssen, steht dort, was zu tun ist (heute ohne Tags bei Personen, D-045). Es gibt keinen rundenübergreifenden Baum und keine Zähler über alle Runden.
- **Begründung:** Vorgabe des Inhabers: offene Punkte pro Runde anzeigen, nicht global; jede Runde ist eine eigene, abgeschlossene Instanz.
- **Folgen:** Wer wissen will, was bei einer Person über alle Runden offen ist, sieht das nur im Eingang dieser Person (über „Ansehen als“).

### D-017 · Rückfragen zu einzelnen Punkten

- **Entscheidung:** In einer Sammelrunde können Leitungen und das Sekretariat einer höheren Stufe zu jedem Punkt aus einer Einheit unter ihnen eine Rückfrage stellen („Rückfrage“ beim Punkt im Bericht). Die Rückfrage hängt am ursprünglichen Punkt und ist überall sichtbar, wo der Punkt im Bericht steht. Antworten können die Person, die den Punkt beigetragen hat, und die Leitung ihrer Einheit. Offene Rückfragen erscheinen im Eingang („Rückfrage beantworten“) und in der Ansicht „Stand“ als „Rückfrage offen“, auch wenn die Einheit schon weitergegeben hat. Mitglieder, Kolleginnen in derselben Einheit und andere Äste fragen nicht; die Leitung der eigenen Einheit fragt auch (D-018, Punkt 9). Die Demo enthält eine beantwortete Rückfrage der Produktion und eine offene der GL an die Logistik.
- **Begründung:** Vorgabe des Inhabers: Höhere Stufen sollen zu einzelnen Punkten nachfragen können, ohne Mail oder Chat (Z-3). Die Antwort bleibt beim Punkt und damit im Bericht nachvollziehbar.
- **Folgen:** Es gibt keine Benachrichtigung (F-005). Ausbau mit Zuständen, Frist, Sichtbarkeit und Verteilrunde: D-018. „Bewusst nicht: kein allgemeiner Chat“ (Ziele) bleibt: Rückfragen sind an einen Punkt gebunden; seit D-029 mit kurzem Verlauf.

### D-018 · Ausbau der Rückfragen: Zustände, Frist, Sichtbarkeit, Verteilrunde

- **Entscheidung:** (1) Rückfragen samt Antworten sehen alle, die den Punkt sehen (ein Verlauf pro Punkt, D-033). (2) Auch in der Verteilrunde gibt es Rückfragen. Wer einen Punkt erhalten hat, fragt standardmässig bei der direkten Leitung der Stufe darüber nach, nicht direkt bei der GL. Weiss die Leitung die Antwort nicht, gibt sie die Rückfrage eine Stufe weiter nach oben. Geht sie an die GL, antworten alle GL-Mitglieder (D-033). (3) Eine Rückfrage ist offen, beantwortet oder erledigt. Wer fragt, fasst nach (Verlauf ohne Begrenzung, D-029); „Erledigt“ setzt, wer antworten darf (D-033). (4) Frist ist der Sitzungstermin der Runde. Danach ist eine offene Rückfrage nicht mehr „zu tun“, sondern steht im Bericht als „unbeantwortet“. (5) Fragt eine höhere Stufe direkt bei einer Einheit nach, sehen die Leitungen auf dem Weg dazwischen die Rückfrage und dürfen selbst antworten. (6) Wer gefragt hat, sieht „Antwort erhalten“ im Eingang, bis die Antwort geöffnet ist. (7) Beantwortete Rückfragen erscheinen im exportierten Bericht unter dem Punkt (D-031). (8) Wo Rückfragen im Bericht stehen, regelt D-027 (Randspalte am Computer, Sprechblase und Fenster von unten am Handy). „Rückfrage“ erscheint erst nach Klick oder Antippen des Punkts (D-032). (9) Auch die Leitung einer Einheit kann zu Punkten ihrer eigenen Mitglieder Rückfragen stellen, nicht nur höhere Stufen.
- **Begründung:** Kritische Prüfung der Rückfragen (D-017); der Inhaber hat alle Vorschläge bestätigt, darunter Rückfragen in der Verteilrunde „nur den direkten vorgesetzten“. Die Kette bleibt auch bei Rückfragen nach oben erhalten. Rückfragen waren im Bericht „viel zu gut sichtbar“; der Inhaber hat ein Symbol mit Zahl gewählt (Einstieg heute per Klick auf den Punkt, D-032). Punkt 9: „team lead soll auch rückfragen stellen können“.
- **Folgen:** Die Frist gilt nur in der Sammelrunde; die Verteilrunde findet nach der Sitzung statt und hat keine Frist für Rückfragen. Die Demo enthält in beiden Runden Rückfragen, darunter eine neue Antwort für Peter Huber.

### D-019 · Eigene Punkte, Rückfragen und Antworten bearbeiten

- **Entscheidung:** Wer etwas geschrieben hat, kann es korrigieren, solange noch niemand darauf aufbaut. Punkte in der Sammelrunde: die Person, die ihn beigetragen hat, solange ihre Einheit noch nicht weitergegeben hat (nach „Wieder öffnen“ wieder). Punkte der Verteilrunde: alle GL-Mitglieder (D-034), solange die GL noch nicht weitergegeben hat (nach „Wieder öffnen“ wieder, D-059). Rückfragen und Beiträge im Verlauf: bis „erledigt“ und bis zur Frist, Löschen nur ohne Reaktion (D-029). Punkte tragen nach einer Bearbeitung den Vermerk „(bearbeitet)“; eine geänderte Antwort erscheint wieder als „Antwort erhalten“. Punkte bearbeitet man direkt im Bericht (D-020, D-025), Rückfragen und Antworten mit einem Stift, der erst beim Überfahren mit der Maus erscheint; danach direkt im Text (D-036).
- **Begründung:** Vorgabe des Inhabers: „Punkte sowie fragen und antworten sollen bearbeitbar werden“. Die Grenzen verhindern, dass sich etwas ändert, das andere schon gelesen, weitergegeben oder beantwortet haben.
- **Folgen:** Leitungen bearbeiten fremde Punkte in der Sammelrunde nur sichtbar und erst nach „Ich bin fertig“ (D-039). Frühere Fassungen werden nicht gespeichert, nur der Zeitpunkt der letzten Änderung.

### D-020 · Eigene Punkte direkt im Bericht schreiben

- **Entscheidung:** In der Sammelrunde schreibt jede Person ihre Punkte direkt im Bericht, an der Stelle ihrer eigenen Punkte (an der Stelle des ersten, sonst am Ende der eigenen Einheit), mit sichtbarer Formatierung (D-021). Es gibt kein separates Feld und keine Vorschau. Die Punkte der anderen stehen daneben wie gewohnt. Editor: Tiptap (Core, StarterKit mit Link; MIT-Lizenz, nichts Kostenpflichtiges), wird erst geladen, wenn jemand schreibt. Die GL schreibt die Informationen einer Verteilrunde im selben Editor (D-034). Regeln:
  1. **Feste Identität:** Jeder Absatz auf oberster Ebene ist ein Punkt mit eigener ID. Neue, geteilte oder eingefügte Absätze bekommen automatisch eine neue ID.
  2. **Teilen (zweimal Enter, D-048):** Der erste Teil behält ID und Rückfragen, der zweite wird ein neuer Punkt; Enter am Anfang fügt einen leeren Punkt davor ein. **Zusammenführen (Rücktaste am Anfang, Entf am Ende):** gesperrt, wenn der untere Punkt Rückfragen hat, mit Hinweis.
  3. **Unterpunkte:** Aufzählungen direkt unter einem Absatz gehören zu diesem Punkt und gehen mit ihm weiter. Enter = neue Zeile im Punkt (D-048).
  4. **Nur eigene Punkte** stehen im Editor (D-019; fremde Punkte bearbeitet die Leitung direkt im Text, D-039), und nur, solange die eigene Einheit und die darüber offen sind. Nach „Wieder öffnen“ ist der Editor zurück.
  5. **Löschen:** Absatz entfernen. Punkte mit Rückfragen werden nur zurückgezogen: durchgestrichen mit „zurückgezogen“ im Bericht, Rückfragen und Antworten bleiben sichtbar, weitergegeben werden sie nie.
  6. **Rückfragen** zu eigenen Punkten: Die Rückfragen stehen am Punkt wie überall im Bericht (D-027), nicht noch einmal separat.
  7. **Einfügen aus Word, Outlook, Webseiten:** Nur fett, kursiv, Aufzählungen und Links bleiben; Überschriften werden Absätze, Tabellenzeilen je ein Absatz („Zelle · Zelle“), Word-Aufzählungszeichen fallen weg. Ab 6 erkannten Punkten fragt die App, ob sie einzeln oder als ein Punkt übernommen werden.
  8. **„(bearbeitet)“** erscheint erst bei Änderungen mehr als 10 Minuten nach dem Erstellen oder sobald es Rückfragen gibt.
  9. **Speichern:** automatisch 0,6 Sekunden nach dem Schreiben und beim Verlassen, mit „Gespeichert“. Gespeichert wird pro Punkt (Abgleich der IDs), damit sich mit Supabase (D-007) zwei Personen nicht überschreiben.
  10. **Länge:** Punkte über 500 Zeichen sind im Editor wellig unterstrichen, keine harte Grenze.
- **Begründung:** Wahl des Inhabers: Punkte schreiben wie in einem Dokument, jede Person sammelt ihre Punkte selbst, Zurückziehen statt Löschen. Die erste Fassung mit eigenem Feld und Vorschau zeigte Markdown-Zeichen und doppelte den Inhalt; der Inhaber hat dann „direkt im Bericht schreiben“ mit Tiptap gewählt („Ok so umsetzen“).
- **Darstellung:** Eigene Punkte stehen in derselben Liste und Einrückung wie die übrigen, nur dezent markiert (farbiger Aufzählungspunkt, beim Schreiben leicht hinterlegt), ohne Rahmen. Die Werkzeugleiste mit „Gespeichert“ schwebt nur beim Schreiben über dem Punkt; die Tastaturhinweise stehen als Tooltip (Rückmeldung des Inhabers: „Design ist etwas wirr und verschachtelt“).
- **Folgen:** Der Editor ist rund 130 kB gross (komprimiert) und wird nur geladen, wenn jemand schreibt oder eine Verteilrunde startet. Tiptap gehört zu den Abhängigkeiten, die bei R-001 aktualisiert werden. In der Verteilrunde gilt dasselbe für die GL (D-025). Tastatur und Screenreader im Editor sind nicht geprüft (S-006).

### D-021 · Schlanke Formatierung: fett, kursiv, Aufzählungen, Links

- **Entscheidung:** Punkte, Rückfragen und Antworten erlauben fett, kursiv, Aufzählungen und Links, wie in einer kurzen E-Mail. Bedienung über eine kleine Werkzeugleiste im Feld (Fett, Kursiv, Aufzählung, Link) oder mit Markdown-Kürzeln (`**fett**`, `*kursiv*`, `- Unterpunkt`, `[Text](https://…)`; nackte Adressen werden Links). Keine Überschriften, Tabellen, Bilder, Farben oder Schriftgrössen.
- **Begründung:** Antwort des Inhabers auf die Frage nach Formatierung („Ja“ zum Vorschlag). Reicht für einen Bericht, bleibt im Druck einheitlich; die Gliederung macht der Bericht selbst (D-014).
- **Folgen:** Gespeichert wird eingeschränktes Markdown (`src/lib/markdown.ts`), angezeigt als React-Elemente ohne eigenes HTML (Schutz vor eingeschleustem Code). Links nur mit `https:`, `http:` und `mailto:`, öffnen in neuem Tab ohne Vorschau und ohne Herkunftsangabe (Z-2). Die Demo enthält fett, kursiv und Unterpunkte.

### D-022 · Weitergeben in zwei Schritten

- **Entscheidung:** Die Häkchen zum Weglassen erscheinen erst nach „Weitergabe vorbereiten“. Danach bestätigt die Leitung mit „Weitergeben an …“ oder bricht ab. „Weitergabe vorbereiten“ (mit Punkten) bzw. „Nichts weitergeben“ (ohne Punkte) steht über dem Bericht, im Weitergabe-Schritt „Nichts weitergeben“ als Textlink (D-047); „Weitergeben an …“ erscheint beim Auswählen an derselben Stelle (D-051). Gilt für Sammel- und Verteilrunde. „Nichts weitergeben“ (früher „Nicht weitergeben“) schliesst die ganze Station ab, ohne etwas weiterzugeben; der Name macht klar, dass es nicht um einen einzelnen Punkt geht.
- **Begründung:** Vorgabe des Inhabers: „Häcken erst zeigen wenn weitergabe gestartet wird (2 schritte zur weitergabe)“. Der Bericht liest sich ohne Häkchen wie ein Dokument.
- **Folgen:** Während der Auswahl ist der Editor für eigene Punkte ausgeblendet. Die Knöpfe stehen oben, damit neu gespeicherte Punkte sie nicht unter dem Mauszeiger verschieben.

### D-023 · Eingang ohne Tab „Alle Runden“, Stand der Runde auf der Karte

- **Entscheidung:** Den Tab „Alle Runden“ gibt es nicht mehr. Sekretariat und GL-Leitung sehen im Eingang bei jeder Runde den Stand; Runden ohne Aufgabe stehen unter „Aktuell“ oder „Abgeschlossen“ (D-054). Die Einzelheiten zeigt die Ansicht „Stand“ jeder Runde (D-030). Die Karte zeigt für alle Personen denselben Satz wie die Statuszeile der Runde (D-055), z. B. „Noch nicht bereit, es fehlt: Verkauf, Produktion“.
- **Begründung:** Vorschlag, vom Inhaber bestätigt („Ja“): Zwei Listen mit fast denselben Runden verwirren; „Alle Runden“ war vor allem eine Demo-Hilfe.
- **Folgen:** Ein Klick auf eine Runde wechselt die Sicht nicht mehr automatisch zur wartenden Person; das geht weiterhin über „Ansehen als“.

### D-024 · „Ich bin fertig“ für Mitglieder

- **Entscheidung:** In der Sammelrunde melden Mitglieder (nicht die Leitung) mit „Ich bin fertig“, dass ihre Punkte vollständig sind. Danach können sie keine Punkte mehr schreiben; mit „Doch nicht fertig“ nehmen sie es zurück, solange ihre Einheit nicht weitergegeben hat. Die Leitung sieht über dem Bericht den Block „Fertig 1 von 2“, wer noch offen ist, beim Darüberfahren (D-047, D-056), und in der Ansicht „Stand“ „fertig“ bei der Person. Im Eingang steht bei der Leitung „Wartet auf Mitglieder“ (nicht unter „Zu erledigen“), bis alle fertig sind oder die Frist der Mitglieder vorbei ist (D-046); dann „Auswählen und weitergeben“. Weitergeben kann sie jederzeit; solange Fristen laufen, warnt die App, wenn noch nicht alle fertig sind (D-037). Auf der obersten Stufe gibt es weder „Ich bin fertig“ noch „… fertig“, weil von dort niemand weitergibt (die GL schreibt in der Sammelrunde selbst keine Punkte)
- **Begründung:** Vorgabe des Inhabers: Auch die tiefste Stufe soll abschliessen können, „vielleicht besser ‚ich bin fertig‘“; Vorschlag mit Stand bei der Leitung bestätigt („Ja“). Mitglieder wählen nichts aus, sie melden nur Vollständigkeit.
- **Folgen:** Abteilungsleitungen werden weiterhin sofort aufgefordert, auch wenn Teams darunter noch sammeln (fehlende Rückmeldungen zeigt der Bericht, D-014). Die Demo enthält eine Fertigmeldung im Aussendienst; die Montage wartet noch auf zwei Personen.

### D-025 · Verteilrunde wie Sammelrunde: im Bericht schreiben

- **Entscheidung:** Die Verteilrunde sieht aus und funktioniert wie die Sammelrunde: gleiche Liste und Formatierung, Weitergeben in zwei Schritten (D-022), gleicher Aufbau der Seite (D-038). Alle GL-Mitglieder (D-034) ergänzen und korrigieren die Informationen aus der Sitzung direkt im Bericht, solange die GL sie noch nicht weitergegeben hat (D-059); Löschen von Punkten mit Rückfragen zieht nur zurück (D-020).
- **Begründung:** Vorgabe des Inhabers: „Verteilrunde ebenfalls anpassen“, auf Nachfrage „Nur Design und Bearbeiten“. Eine Lesebestätigung (Entsprechung zu „Ich bin fertig“) gibt es bewusst nicht.
- **Folgen:** Ob Leitungen beim Weitergeben nach unten eigene Punkte ergänzen dürfen (z. B. was eine GL-Info fürs Team bedeutet), ist nicht umgesetzt; heute gilt weiterhin nur Weglassen (D-005, F-003).

### D-026 · Aufgeräumte Oberfläche: keine Tabs, Rückfragen am Punkt, klare Zustände

- **Entscheidung:** Ergebnis der UX-Prüfung der ganzen App, Punkte 1 bis 7:
  1. Rückfragen zu eigenen Punkten stehen am Punkt selbst, der Punkttext wird nicht mehr wiederholt (D-020, Darstellung D-027).
  2. Mitglieder sehen nach dem Weitergeben „Weitergegeben an Lea Brunner (Leitung Innendienst).“, die Leitung „Weitergegeben an Sandra Meier (Leitung Verkauf).“ (D-054); „Wieder öffnen“ und der Hinweis dazu erscheinen nur bei der Leitung.
  3. Eigene Punkte im Bericht haben links einen farbigen Balken; am Ende steht eine leere Zeile „Neuer Punkt …“.
  4. „Rückfrage“ erscheint erst, wenn man den Punkt anklickt oder antippt (D-032).
  5. Bei Personen steht, was zu tun ist, statt „zu tun“ (D-016, heute in der Ansicht „Stand“, D-030); die oberste Einheit der Sammelrunde heisst „erhält den Bericht“ statt „Input“.
  6. Kopf einer Runde: Art und Datum der Sitzung in einer Zeile, ohne „Gestartet von“. „Zurück“ nur am Handy, am Computer steht die Liste daneben.
  7. Keine Tab-Leiste mehr: Der Eingang ist die Startseite, „+ Neue Runde“ ist ein Knopf im Kopf (nur wer Runden starten darf, D-042), daneben das Zahnrad für die Verwaltung. Von „Neue Runde“ und Verwaltung führt „Zum Eingang“ zurück, ebenso ein Klick auf „Infotrain“.
  8. Rundenkarten im Eingang: Titel mit kleinem Richtungssymbol zuerst, darunter eine kurze Zeile „Sitzung Do., 17.12. · Frist Mo., 14.12.“ und in einer Zeile, was zu tun ist („Punkte beitragen · 1 Rückfrage“).
- **Begründung:** Auftrag des Inhabers „Prüfe die ganze app auf ux“; er hat die empfohlenen Punkte 1 bis 7 bestätigt („ja“); die Karten hat er danach als „etwas wirr und unaufgeräumt“ bemängelt. Die übrigen Vorschläge stehen als F-017 bis F-019 offen oder sind in D-035 entschieden.
- **Folgen:** Rückfragen im Editor sind ProseMirror-Widgets, die React per Portal füllt; Tastatur und Screenreader dort sind wie der übrige Editor nicht geprüft (S-006).

### D-027 · Rückfragen wie Kommentare in Word: Randspalte rechts, am Handy Fenster von unten

- **Entscheidung:** Ist der Bericht breit genug (ab 720 px, also am Computer), stehen Rückfragen in einer Randspalte rechts, jeweils auf Höhe ihres Punkts; folgen mehrere dicht aufeinander, rutschen die unteren nach unten wie in Word. „Rückfrage“ erscheint dort nach Klick auf den Punkt (D-032). Dort sind die Karten kompakt (D-035): erste Frage in einer Zeile und „n Antworten“, ein Klick zeigt den Verlauf. Erledigte Rückfragen stehen am Computer nur als kleines ✓ neben dem Punkt, ohne Karte, Linie und Hinterlegung (D-049), am Handy als Zeile „Rückfrage erledigt“; ein Klick zeigt den Verlauf; so entsteht neben dem Bericht keine grosse Lücke. Ist er schmal (Handy), zeigt der Punkt rechts nur eine Sprechblase mit Zahl (rot, wenn man selbst antworten muss); Antippen öffnet die Rückfragen in einem Fenster von unten, mit dem Punkt als Überschrift und „Schliessen“. Keine farbigen Kästen mehr: Rückfragen sind schlichte Karten mit farbigem Rand links (rot offen, violett beantwortet, grau erledigt). Im Verlauf steht vor jedem Beitrag nur der Name („Sandra Meier:“), ohne „Nachgefasst von“ oder „Wartet auf Antwort von …“; Fragen und Antworten unterscheidet der farbige Rand. Das Antwortfeld erscheint erst nach Klick auf „Antworten“ (für alle Beteiligten derselbe Knopf, ohne Symbol); Antwort- und Rückfragefeld nehmen die volle Breite ein und wachsen mit dem Text, „Antworten“ und „Abbrechen“ stehen klein darunter; Enter sendet, Umschalt+Enter macht eine neue Zeile, Escape bricht ab. Es ist immer nur ein Feld offen (D-036). Gilt für Sammel- und Verteilrunde, auch für die eigenen Punkte im Editor. Im Export (D-031) stehen keine Rückfragen (D-064).
- **Begründung:** Der Inhaber fand die Rückfragen im Bericht „wirr und unaufgeräumt“ und fragte nach Optionen („vielleicht kommentare doch rechts?“). Vorschlag Randspalte am Computer und Sprechblase am Handy bestätigt („ja“). Der Bericht liest sich so wie ein Dokument (D-014), die Rückfragen stehen trotzdem beim Punkt.
- **Folgen:** Die Randspalte belegt rechts 300 px im Bericht, auch wenn es keine Rückfragen gibt; so springt der Text nicht, wenn die erste Rückfrage dazukommt. Umgesetzt mit CSS (`float` und Container-Abfrage) ohne Positionsberechnung. Der Name der beitragenden Person steht jetzt direkt nach dem ersten Absatz, nicht nach den Unterpunkten.

### D-028 · Rückfrage öffnet den betroffenen Punkt

- **Entscheidung:** Bei einer offenen Rückfrage kann die Person, die den Punkt beigetragen hat, neben „Antworten“ auch „Punkt anpassen“ wählen, selbst wenn ihre Einheit schon weitergegeben hat. Geöffnet wird nur dieser Punkt, nicht die ganze Station; die Weitergabe bleibt bestehen. Die neue Fassung ersetzt den Punkt überall, wo er schon steht (auch in den Kopien weiter oben), trägt den Vermerk „(geändert nach Rückfrage)“ und gilt als Antwort („Punkt angepasst von …“). Wer gefragt hat, erhält sie wie eine Antwort und kann nachfassen; „Erledigt“ setzt, wer antworten darf (D-033); die Person, die den Punkt beigetragen hat, kann bis „erledigt“ jederzeit erneut anpassen. Leitungen ändern fremde Punkte nur über D-039, nicht über die Rückfrage.
- **Begründung:** Der Inhaber wollte, dass eine Rückfrage wieder öffnet („rückfrage sollte wieder öffnen“). Nach Pro und Contra hat er den Mittelweg bestätigt („ja“): Die Antwort fliesst in den Punkt und der Bericht bleibt sauber, ohne dass die Weitergabe-Kette ins Stocken gerät.
- **Folgen:** Ein Punkt kann sich ändern, nachdem Vorgesetzte ihn gelesen haben; der Vermerk macht das sichtbar, die frühere Fassung wird nicht gespeichert (D-019). Nach der Frist für Rückfragen (D-018) und nach „erledigt“ ist der Punkt wieder zu. Die neue Fassung als Antwort lässt sich nicht separat bearbeiten.

### D-029 · Rückfragen mit Verlauf, klarem Bezug, Bearbeiten, Löschen und Wieder öffnen

- **Entscheidung:**
  1. **Bezug:** Ein Punkt mit Rückfragen ist dezent hinterlegt. Am Computer führt eine feine gestrichelte Linie zur Karte in der Randspalte, und der nächste Punkt beginnt erst unter der Karte, damit jede Karte genau neben ihrem Punkt steht. Überfahren von Punkt oder Karte hebt beide stärker hervor. Kein Zitat des Punkts in der Karte.
  2. **Verlauf:** Statt Frage, einer Antwort und einmal Nachfassen gibt es einen Verlauf. Fragende und wer antworten darf, schreiben beliebig oft, auch direkt hintereinander (z. B. wenn eine Antwort zu früh gesendet wurde), bis „Erledigt“ (D-033) oder die Frist (D-018). Offen ist eine Rückfrage, solange zuletzt eine fragende Person geschrieben hat; dann steht sie bei den Antwortenden im Eingang. Eine Antwort zeigt allen Fragenden „Antwort erhalten“.
  3. **Bearbeiten und Löschen:** Eigene Rückfragen und Beiträge lassen sich direkt im Text bearbeiten (D-036), bis die Rückfrage erledigt ist; hat schon jemand darauf reagiert, mit dem Vermerk „(bearbeitet)“. Löschen geht, solange niemand reagiert hat: die Rückfrage ohne Verlauf ganz, einen Beitrag, wenn er der letzte im Verlauf ist. Eine neue Fassung des Punkts (D-028) ist davon ausgenommen.
  4. **Wieder öffnen:** Wer „Erledigt“ setzen darf, kann bis zur Frist wieder öffnen; Fragende öffnen mit einer neuen Rückfrage (D-033).
  5. **Kein doppelter Einstieg:** Wer an einer Rückfrage zum Punkt schon beteiligt ist, sieht dort keinen Link „Rückfrage“ mehr; weiter geht es im Verlauf der Karte.
- **Begründung:** Der Inhaber fand unklar, worauf sich die Karten beziehen, und wollte flexiblere Rückfragen („wird z.b. eine antwort zu früh abgesendet kann nicht mehr reagiert werden“). Aus fünf Vorschlägen hat er 1, 3, 4 und 5 gewählt, das Zitat des Punkts in der Karte (2) nicht. Den Link „Rückfrage“ neben einer bestehenden Rückfrage fand er redundant.
- **Folgen:** Das Ziel „kein Chat“ gilt weiter für allgemeine Unterhaltungen; Rückfragen bleiben an einen Punkt gebunden und enden mit „Erledigt“ oder der Frist. Gespeicherte Daten älterer Fassungen werden nicht übernommen, die App startet mit der Demo neu (neuer Speicherschlüssel, S-004). Aufgeklappte lange Karten schieben am Computer die folgenden Punkte nach unten; zugeklappt sind sie eine Zeile hoch (D-035).

### D-030 · Umschalter „Bericht | Stand“ statt Tabs Bericht und Hierarchie

- **Entscheidung:** Eine geöffnete Runde hat keine Tabs „Bericht“ und „Hierarchie“ mehr, sondern einen Umschalter **„Bericht | Stand“**, in Sammel- und Verteilrunde gleich. **„Bericht“** (Standard) ist, was an die eigene Einheit weitergegeben wurde, plus die eigenen Punkte mit Schreiben, Auswählen und Weitergeben (D-014, D-020). **„Stand“** zeigt nur den Stand, ohne Punkte: ab der eigenen Einheit jede Einheit eine Zeile mit ihrem Stand („offen“ oder „erledigt“, D-045), ihrer Frist und ihren Personen; die Anzahl Punkte steht nur im Bericht (Vorgabe des Inhabers: „Anzahl punkte unter stand entfernen“). Den Inhalt zeigt nur der Bericht; Rückfragen stehen dort bei den Punkten. Angeordnet sind die Zeilen als eingerückte Liste (D-066). „Wartet auf: …“ mit den Personen darunter, die noch schreiben oder weitergeben müssen (nach Einheiten gruppiert, D-057), steht nur in der Ansicht „Stand“ unter dem Umschalter (D-062). Den Umschalter hat, wer Einheiten unter sich hat; Teams sehen nur ihren Bericht. Der Umschalter steht als Segment rechts in derselben Zeile wie „‹ Eingang“, über dem Titel der Runde (D-071).
- **Begründung:** Der Inhaber schlug „Mein Bericht“ und „Alle zeigen“ vor; Umschalter mit Stand hat er bestätigt („ja“). „Mein Team“, „Geschäftsleitung | Alles“ und „Mit Details“ passten nicht: In der Verteilrunde fliesst derselbe Inhalt nach unten, „Mit Details“ wiederholte ihn auf jeder Stufe („zu viel doppelt“). Er schlug vor, „generell immer ‚bericht‘ und ‚stand‘“ zu verwenden. Punkte im Stand hat er später ganz gestrichen („Warum punkte beim stand überhaupt anzeigen?“, „Ganz raus“).
- **Folgen:** Der Einblick per Klick auf eine Person fällt weg (D-016). Beiträge einer einzelnen Person zeigt die App nicht gesondert; sie stehen mit Namen im Bericht. Was eine Leitung unterwegs weggelassen hat, sehen Vorgesetzte nicht mehr; sie sehen nur, was bei ihnen ankommt.

### D-031 · Exportieren als PDF, Word oder Text statt Drucken

- **Entscheidung:** Statt „Drucken“ hat eine geöffnete Runde ein Menü „Exportieren“ mit **PDF** (Druckdialog des Browsers, dort „Als PDF sichern“ oder drucken), **Word (.doc)** und **Text (.txt)**. Exportiert wird der Bericht so, wie er gerade angezeigt wird („Bericht“ oder „Stand“, D-030), ohne Rückfragen (D-064) und ohne Knöpfe und Eingabefelder. Dateiname ist der Titel der Runde.
- **Begründung:** Vorgabe des Inhabers: „statt drucken exportieren als... pdf, word,...“.
- **Folgen:** Alles entsteht auf dem Gerät, ohne Bibliothek und ohne fremden Dienst (Z-2, D-002). Die Word-Datei ist HTML mit der Endung `.doc`; Word öffnet sie direkt, speichert sie aber erst nach „Speichern unter“ als `.docx`. Eine PDF-Datei ohne Druckdialog bräuchte eine zusätzliche Bibliothek (rund 100 kB oder mehr) und ist bewusst nicht umgesetzt.

### D-032 · Punkt anklicken statt „Rückfrage“ beim Überfahren

- **Entscheidung:** Beim Überfahren wird ein Punkt nur hinterlegt, ein Link erscheint nicht. Klick oder Antippen öffnet am Punkt ein kleines Menü mit den möglichen Aktionen; heute ist das „Rückfrage“ bzw. „Rückfrage an …“. Escape oder ein Klick daneben schliesst es. Am Computer steht das Menü in der Randspalte auf Höhe des Punkts, am Handy rechts am Punkt. Bearbeiten und Weglassen bleiben, wo sie sind: eigene Punkte im Editor (D-020), Weglassen mit den Häkchen beim Weitergeben; dort ersetzt das Häkchen den Aufzählungspunkt.
- **Begründung:** Der Inhaber fand „Rückfrage an …“ beim Überfahren „schlechtes ux“ und schlug Hervorheben beim Überfahren und Optionen beim Klick vor; das hat er bestätigt („ja“). Es verhält sich am Computer und am Handy gleich.
- **Folgen:** Punkte, zu denen man eine Rückfrage stellen darf, sind per Tastatur erreichbar (Tab, dann Enter). Ein Klick auf das Häkchen beim Weitergeben öffnet das Menü nicht.

### D-033 · Ein Rückfrage-Verlauf pro Punkt, für alle sichtbar

- **Entscheidung:** Zu einem Punkt gibt es höchstens einen Rückfrage-Verlauf. Wer zu einem Punkt mit Verlauf eine Rückfrage stellt, schreibt dort mit; ist der Verlauf erledigt, öffnet die neue Rückfrage ihn wieder. Den Verlauf sehen alle, die den Punkt sehen. Wer selbst fragen dürfte, kann im Verlauf mitschreiben. „Erledigt“ setzt und wieder öffnet, wer antworten darf: wer den Punkt geschrieben hat oder die Leitung (Verteilrunde: die angefragte Leitung). Geht eine Rückfrage in der Verteilrunde an die GL, wirken alle GL-Mitglieder mit, nicht nur Leitung und Sekretariat. Eine Antwort zeigt jeder fragenden Person „Antwort erhalten“, bis sie sie geöffnet hat. Erledigte Verläufe stehen als eine Zeile „Rückfrage erledigt“. Gespeicherte Daten mit mehreren Rückfragen zum selben Punkt werden beim Laden zu einem Verlauf zusammengeführt.
- **Begründung:** Der Inhaber fragte, ob getrennte Rückfragen zum selben Punkt Sinn machen, und hat einen Verlauf pro Punkt bestätigt („ja“): Die Antwort kommt einmal und alle sehen sie, doppelte Fragen fallen weg, die Randspalte wird ruhiger. Dass alle, die den Punkt sehen, auch die Rückfragen sehen, hat er dabei in Kauf genommen. Zur Verteilrunde: „sollten alle gl mitglieder mitwirken können“.
- **Folgen:** Die Firmeneinstellung „Wer sieht Rückfragen“ fällt weg (D-018). Heikle Fragen gehören nicht in eine Rückfrage. In der Verteilrunde bleibt ein Verlauf bei der Einheit, an die die erste Rückfrage ging; wer später dazukommt, fragt dieselbe Stelle, nicht die eigene Leitung. Das hat der Inhaber bestätigt („ok“), weil die Antwort dort allen hilft.

### D-034 · Verteilrunde: alle GL-Mitglieder wirken mit

- **Entscheidung:** In der Verteilrunde schreiben und ergänzen alle GL-Mitglieder die Informationen aus der Sitzung, nicht nur Sekretariat und GL-Leitung (gleiche Regeln wie D-025: bis die GL weitergibt, D-059). Rückfragen an die GL beantworten ebenfalls alle GL-Mitglieder (D-033). Wer Runden startet, regelt D-042; Fristen D-046.
- **Begründung:** Vorgabe des Inhabers: „bei der verteilrunde sollten alle gl mitglieder mitwirken können“, auf Nachfrage auch für das Schreiben der Punkte bestätigt („ja“).
- **Folgen:** Mehrere Personen können gleichzeitig dieselben Punkte bearbeiten; es gilt die zuletzt gespeicherte Fassung (heute ohnehin nur auf einem Gerät, D-007).

## Technik und Betrieb

### D-001 · Web-App (PWA) auf GitHub Pages, gleiches Setup wie Cart on the Road

- **Entscheidung:** React 19, Vite, TypeScript, PWA (`vite-plugin-pwa`, vor allem für automatische Updates, D-002; nicht als Handy-App gedacht, D-011), später Supabase. Veröffentlicht auf GitHub Pages unter tminder.github.io/infotrain/ per Push auf `main`. Lint mit oxlint, Tests mit vitest und Playwright. Planung in `docs/01–05` wie bei Cart on the Road.
- **Begründung:** Bewährtes Setup des Inhabers, ohne Kosten, ohne Installation für Testpersonen.
- **Folgen:** GitHub Pages erlaubt keine kommerziellen Dienste; für den SaaS-Betrieb braucht es ein anderes Hosting für die Teams-App (D-068). Eigene Domain offen (F-009).

### D-002 · Neue Versionen automatisch laden, Content-Security-Policy

- **Entscheidung:** Der Service Worker lädt neue Versionen automatisch. Zusätzlich vergleicht die App ihre Build-Kennung mit `version.json` und lädt bei Abweichung hart neu (nicht mitten im Tippen). Im Build gilt eine Content-Security-Policy, die nur die eigene Adresse und Supabase erlaubt.
- **Begründung:** Testpersonen sollen immer die neueste Version sehen. Die CSP begrenzt den Schaden bei eingeschleustem Code, wichtig bei vertraulichen Firmendaten.
- **Folgen:** Neue externe Dienste müssen in `vite.config.ts` (CSP) eingetragen werden.

### D-007 · Vorerst nur auf dem Gerät speichern, Supabase vorbereitet

- **Entscheidung:** Organisationsstruktur und Runden liegen vorerst im `localStorage` des Browsers. `supabase/schema.sql` enthält erst `ping()` und `schema_version()`; der Workflow „Supabase wach halten“ läuft, sobald es ein Supabase-Projekt und `.env.production` gibt. Das Skript bleibt mehrfach ausführbar, jede Änderung erhöht `SCHEMA_VERSION`.
- **Begründung:** Für die Demo reicht das Gerät (D-006). Echte Firmendaten brauchen zuerst Entscheide zu Anmeldung und Datenschutz (D-073, D-068).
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

- **Entscheidung:** Der Workflow auf GitHub prüft vor jedem Veröffentlichen Lint, Unit-Tests (`tests/`: Abläufe, Aufbau, Texte, Schema mit PGlite) und Oberflächen-Tests (`e2e/`: Sammel- und Verteilrunde, neue Runde, Organisationsstruktur, Ansicht „Stand“ und Adresse im Browser, am Bildschirm und im Handy-Format). Schlägt etwas fehl, wird nicht veröffentlicht.
- **Begründung:** Fehler im Ablauf würden Vertrauliches an die falsche Stufe geben (Z-2).
- **Folgen:** Neue Abläufe brauchen Tests im selben Commit. Für andere Branches und Pull Requests prüft der Workflow „Prüfen“ dasselbe, ohne zu veröffentlichen. `npm run build` prüft die Typen auch in `tests/` und `e2e/`. Die Unit-Tests laufen mit fester Uhr (`tests/setup.ts`), damit feste Termine darin nicht mit der Zeit in die Vergangenheit rutschen.

### D-011 · Am Computer zuerst, jede Person sieht nur ihre Stufe und darunter

- **Entscheidung:** Infotrain ist eine Business-Anwendung und wird zuerst für den Computer gebaut. Ab 1000 px Breite stehen im Eingang die Liste und die geöffnete Runde nebeneinander, die Runde in voller Breite. Schmaler bleibt die einspaltige Ansicht. Jede Person sieht nur ihre eigene Einheit und alles darunter, nichts darüber und nichts daneben (Ansicht „Stand“, D-030). „Neue Runde“ sehen nur Sekretariat und GL-Leitung; den Stand aller Runden zeigt ihnen der Eingang (D-023). Die Organisationsstruktur liegt nicht in einem Bereich, sondern hinter dem Zahnrad oben rechts („Verwaltung“), für alle Personen der obersten Einheit (`canManage`); dort kommen später auch Benutzer und weitere Einstellungen hin. Die Oberflächen-Tests laufen am Bildschirm (1440×900) und zusätzlich im Handy-Format (390×760).
- **Begründung:** Vorgaben des Inhabers: SaaS für Firmen, nicht primär als Handy-App; jede Person soll höchstens bis zu ihrer Stufe sehen; die Organisationsstruktur soll versteckt statt als Bereich erscheinen. Leitungen arbeiten am Schreibtisch.
- **Folgen:** Neue Ansichten zuerst für den Bildschirm entwerfen, aber auf dem Handy bedienbar halten. Die Prüfung von Hand (R-002) beginnt am Computer. „Ansehen als“ zeigt in der Demo weiterhin alle Personen. Die Sichtbarkeit gilt nur in der Oberfläche, die Daten liegen vollständig im Browser (S-009).

### D-015 · Geöffnete Runde in der Adresse

- **Entscheidung:** Eine geöffnete Runde steht in der Adresse als `#/runde/<id>` (Bericht) oder `#/runde/<id>/stand` (Stand, D-030; alte Links auf `/alles` und `/hierarchie` öffnen „Stand“) (z. B. `tminder.github.io/infotrain/#/runde/demo-sammelrunde`). Ein Link öffnet sie direkt, Zurück im Browser schliesst sie. Die Demo-Runden haben feste IDs (`demo-sammelrunde`, `demo-verteilrunde`). Mit `#` statt eigener Pfade, weil GitHub Pages keine Weiterleitung auf `index.html` kennt.
- **Begründung:** Vorgabe des Inhabers. Runden lassen sich so verlinken, etwa in einer Einladung zur GL-Sitzung.
- **Folgen:** Neu gestartete Runden haben zufällige IDs und liegen nur im eigenen Browser (D-007); ihre Links funktionieren erst mit Supabase auch bei anderen. Ein Link zeigt die Runde aus Sicht der Person, die unter „Ansehen als“ gewählt ist.

### D-035 · UI-Feinschliff: Datum TT.MM.JJJJ, eine Schrift, kompakte Rückfrage-Karten

- **Entscheidung:**
  1. **Datum:** Datumsfelder („Neue Runde“, Fristen) zeigen und nehmen das Datum unabhängig vom Browser als TT.MM.JJJJ (auch „5.3.27“ oder mit / und -). Daneben öffnet ein Kalender-Knopf die Auswahl des Browsers. Ungültige Eingaben werden rot markiert und nicht übernommen.
  2. **Schrift:** Der Bericht steht am Bildschirm in derselben Schrift wie die übrige App; die Serifenschrift gibt es nur beim Drucken bzw. als PDF und in der Word-Datei (D-031).
  3. **Knöpfe am Handy:** „Weitergabe vorbereiten“, „Nichts weitergeben“ und die übrigen Aktionsknöpfe nehmen bis 600 px Breite je eine ganze Zeile ein.
  4. **Name am Punkt:** „· Name“ hinter einem Punkt bricht nie allein in eine neue Zeile um, sondern nimmt das letzte Wort mit.
  5. **Eigene Person nicht unter „Wartet auf“:** Was die Person selbst tun muss, steht in der Statuszeile (D-055, D-057).
  6. **Kompakte Rückfrage-Karten:** Am Computer zeigt eine Karte nur die erste Frage in einer Zeile („Claudia Keller: Wie lange …“) und darunter „n Antworten · offen“. Ein Klick zeigt den ganzen Verlauf, „Zuklappen“ macht sie wieder klein. Wird eine Rückfrage erledigt, klappt sie zum ✓ zu (D-049). Am Handy (Fenster von unten) steht immer der ganze Verlauf.
- **Begründung:** Vorschläge aus der Prüfung der Oberfläche, vom Inhaber bestätigt (Punkte 1 bis 5). Zu den langen Karten hat er statt Weiterschieben der Folgepunkte oder überlappender Karten die kompakte Karte gewählt.
- **Folgen:** Datumswerte werden weiterhin als JJJJ-MM-TT gespeichert (`src/lib/dates.ts`). Was in einer zugeklappten Karte neu ist, zeigt nur „n Antworten“ und der Zustand; „Antwort erhalten“ steht weiterhin im Eingang.

### D-036 · Beiträge direkt im Text bearbeiten

- **Entscheidung:** Eigene Rückfragen und Beiträge im Verlauf bearbeitet man nach Klick auf den Stift direkt an Ort und Stelle, ohne Eingabefeld: Der Text ist nur dezent hinterlegt und unterstrichen. Enter oder ein Klick daneben speichert, Escape bricht ab, Umschalt+Enter macht eine neue Zeile. So ist immer nur ein Beitrag in Bearbeitung. Das Antwortfeld bleibt ein Feld (D-027), nimmt aber die volle Breite ein, wächst mit dem Text und hat kleine Knöpfe darunter; auch davon ist immer nur eines offen.
- **Begründung:** Der Inhaber fand das Bearbeiten unbrauchbar („bearbeiten muss verbessert werden“: winziges Feld, grosse Knöpfe daneben, mehrere Beiträge gleichzeitig in Bearbeitung) und wünschte: „eleganter wäre wenn der text direkt bearbeitet werden könne (kein textfeld layout)“.
- **Folgen:** Beim Bearbeiten erscheint der Text ohne Formatierung (Markdown wie gespeichert). Öffnet man ein zweites Feld, schliesst sich das erste ohne Nachfrage (S-012).

### D-037 · Warnung beim Weitergeben vor Fristende

- **Entscheidung:** Bereitet eine Leitung in der Sammelrunde die Weitergabe vor und sind noch nicht alle fertig, deren Frist noch läuft (bis und mit Fristtag), steht über „Weitergeben an …“ ein gelber Hinweis: „Noch nicht fertig sind Elena Fischer und Tim Moser, und ihre Frist läuft noch. Trotzdem weitergeben?“ Gemeint sind Mitglieder ohne „Ich bin fertig“ (D-024) vor Ablauf der Mitgliederfrist und Einheiten darunter, die vor Ablauf ihrer Frist noch sammeln (D-046). Weitergeben bleibt möglich. Ist die jeweilige Frist vorbei, gibt es keine Warnung.
- **Begründung:** Vorgabe des Inhabers: „weiterleiten vor ablauf der frist und wenn noch nicht alle fertig sind soll warnung geben“. Der Hinweis im zweiten Schritt (D-022) genügt, ein zusätzliches Bestätigungsfenster bremst nur.
- **Folgen:** Logik in `passWarning` (`src/lib/flow.ts`). In der Verteilrunde gibt es keine Fristen und keine Warnung.

### D-038 · Sammel- und Verteilrunde mit gleichem Aufbau

- **Entscheidung:** Beide Runden haben dieselbe Reihenfolge: Kopf, Umschalter „Bericht | Stand“ mit „Wartet auf …“, „Weitergabe vorbereiten“ bzw. „Nichts weitergeben“ über dem Bericht (D-047), der Bericht, beim Auswählen „Weitergeben an …“ an derselben Stelle (D-051), am Ende der Stand der eigenen Einheit. Dafür hat die Verteilrunde übernommen:
  1. „Weitergabe vorbereiten“ steht über dem Bericht statt darunter.
  2. Nach dem Weitergeben steht bei der Leitung „Weitergegeben an Montage, Logistik.“ bzw. „An die Mitglieder weitergegeben.“
  4. Der Titel nennt wie in der Sammelrunde die Einheit: „Information aus der GL-Sitzung für Produktion“, bei der GL „Information aus der GL-Sitzung“. Das Datum steht nur noch im Kopf.
- **Begründung:** Auftrag des Inhabers: „layout von sammel- und verteilrunde vereinheitlichen wo sinnvoll. kritisch prüfen“. Bewusst verschieden bleiben, weil die Abläufe verschieden sind: Fristen, Warnung (D-037), „Ich bin fertig“ (D-024) und die Gliederung nach Einheiten mit Namen gibt es nur in der Sammelrunde, wo Punkte von vielen Personen zusammenkommen. In der Verteilrunde fliesst eine Liste der GL nach unten, ohne Absender pro Punkt.
- **Folgen:** Nach dem Weitergeben kann eine Leitung in der Verteilrunde nicht wieder öffnen, in der Sammelrunde schon (F-032). Die Verteilrunde zeigt ihre Punkte weiterhin mit eigenem Code (`Points` in `Detail.tsx`), nicht mit dem Bericht der Sammelrunde.

### D-039 · Leitung bearbeitet fremde Punkte, sichtbar

- **Entscheidung:** In der Sammelrunde kann eine Leitung Punkte bearbeiten, die nicht von ihr kommen, bevor sie weitergibt: direkt im Text wie bei Rückfragen (Stift, D-036). Erlaubt sind Punkte von Mitgliedern der eigenen Einheit, sobald diese „Ich bin fertig“ gemeldet haben (D-024), und Punkte, die Einheiten darunter schon weitergegeben haben. Nur solange die eigene Station und die darüber offen sind; die oberste Einheit gibt nichts weiter und bearbeitet nicht. Der Punkt zeigt „(bearbeitet von Peter Huber)“ für alle. Die verfassende Person sieht darunter „Deine ursprüngliche Fassung“ zum Aufklappen. Ändert sie den Punkt später selbst (nach „Doch nicht fertig“), gilt wieder ihre Fassung und der Vermerk fällt weg.
- **Begründung:** Wunsch des Inhabers („leiter sollen punkte direkt bearbeiten können, auch wenn sie nicht von ihnen kommen“). Nach Pro und Contra hat er den Vorschlag bestätigt („ja“): erlauben, aber sichtbar machen, und erst nach „Ich bin fertig“, damit niemand in einen Entwurf hineinschreibt. Die Leitung trägt die Verantwortung für das, was weitergeht; Tippfehler und unklare Formulierungen lassen sich ohne Rückfrage korrigieren.
- **Folgen:** Es gibt nur einen Punkt, keine Fassung pro Stufe: Bearbeitet die Abteilungsleitung einen Punkt aus einem Team, sieht auch das Team die neue Fassung. Gespeichert wird nur die ursprüngliche Fassung der verfassenden Person, keine Zwischenstände. Zusammenfassen mehrerer Punkte zu einem geht nicht direkt (bearbeiten und die übrigen abwählen). Verteilrunde unverändert (F-003).

### D-040 · „Ansehen als“: Runde bleibt offen, Einheiten wie im Aufbau

- **Entscheidung:** Wechselt man bei „Ansehen als“ die Person, bleibt die geöffnete Runde offen, wenn die neue Person sie sieht (sonst Eingang). Die Liste ist wie der Aufbau geordnet: oberste Einheit, dann jede Abteilung mit ihren Teams direkt darunter, eingerückt nach Stufe. Die Auswahl ist ein kleiner Personen-Chip mit der Markierung „Demo“ in der Kopfzeile (D-071).
- **Begründung:** Vorgaben des Inhabers: „bei wechsel ansicht der entsprechenden runde behalten“ und „teams unter den jeweiligen abteilungen statt ordnung strikt nach hierarchie“.
- **Folgen:** Wer die Person wechselt, während eine Runde offen ist, öffnet sie damit für die neue Person: Neue Antworten gelten dann als gesehen (D-018).

### D-041 · Allgemein statt nur GL-Sitzung, ein Feld „Titel“

- **Entscheidung:** Infotrain ist nicht mehr auf GL-Sitzungen festgelegt. Eine Runde hat einen **Titel** und einen **Termin**. Beim Start gibt es ein Feld „Titel“ mit Vorschlägen („Sitzung“ mit dem Namen der eigenen obersten Einheit, Monatsbericht, Quartalsbericht, Stichtag, Ankündigung; D-065) und frei überschreibbar; ohne Titel lässt sich nicht starten. Das Datum steht nicht im Titel, sondern im Kopf der Runde („Termin Fr., 18. Dez. 2026“) und auf den Karten („Termin Fr., 18.12.“). Die übrigen Texte nennen keine „GL-Sitzung“ mehr; wo die oberste Einheit gemeint ist, steht ihr Name aus dem Aufbau („Information von Geschäftsleitung für Produktion“). Ablauf, Rollen und Rechte bleiben gleich (D-012). Die Demo-Firma bleibt beim Beispiel GL-Sitzung („Vor GL-Sitzung“, „Nach GL-Sitzung“).
- **Begründung:** Vorgabe des Inhabers: „nicht nur gl sitzung. genericsher“. Er wählte zuerst einen Anlass pro Runde; Anlass und Titel nebeneinander waren aber doppelt („braucht es anlass und titel?“), darum ein Feld mit den Anlässen als Vorschlag („ja“).
- **Folgen:** Wer Runden startet und wie weit sie reichen, regelt D-042.
### D-042 · Wer Runden startet, nach Rolle einstellbar

- **Entscheidung:** In der Verwaltung gibt es den Abschnitt „Wer startet Runden“ mit vier Rollen zum Ankreuzen: Sekretariate (je für ihre Einheit, D-075), Leitung der obersten Einheit, alle in der obersten Einheit, alle Leitungen (auf allen Stufen). Standard sind Sekretariat und Leitung der obersten Einheit. Mindestens eine Rolle bleibt angekreuzt. Wer starten darf, sieht „+ Neue Runde“. Wer in der obersten Einheit startet, startet für die ganze Firma; eine Leitung weiter unten nur für ihre Einheit (D-043).
- **Begründung:** Vorgabe des Inhabers: „wer runde erstell kann soll in einstellungen definiert werden“, präzisiert: „welche rolle, nicht welcher name“. Rollen bleiben richtig, wenn Personen wechseln.
- **Folgen:** Die Verwaltung selbst bleibt bei allen Personen der obersten Einheit (D-011), damit sich niemand aussperrt. Die Einstellung liegt beim Aufbau (`Org.starters`) und gehört später in die Datenbank (S-001).

### D-043 · Runden ab einer Abteilung, Verteilrunde startet ohne Punkte

- **Entscheidung:**
  1. **Reichweite:** Startet eine Leitung unterhalb der obersten Einheit eine Runde (sofern sie darf, D-042), betrifft die Runde nur ihre Einheit und die Einheiten darunter. Die Einheiten darüber, auch die GL, sind nicht beteiligt und sehen die Runde nicht. Die startende Einheit hat die Rolle, die sonst die oberste Einheit hat: In der Sammelrunde erhält sie den Bericht und gibt nicht weiter, in der Verteilrunde schreibt sie die Informationen, und Rückfragen enden bei ihr. Fristen gibt es nur für die Einheiten darunter; die der Einheiten direkt darunter setzt die Leitung der startenden Einheit (D-046). Nur wer in dieser Einheit Runden starten darf, sieht im Eingang den Stand der Runde. Wer in der obersten Einheit startet, startet wie bisher für die ganze Firma. Beim Start steht dann „Die Runde betrifft nur Produktion und die Einheiten darunter.“
  2. **Verteilrunde ohne Punkte:** Beim Start einer Verteilrunde gibt man keine Punkte mehr ein. Die Runde öffnet sich nach dem Start, und die Verantwortlichen schreiben die Informationen direkt im Bericht (D-025) und geben sie dann aktiv weiter (D-059). Die Leitungen darunter sehen die Runde erst danach.
- **Begründung:** Vorgaben des Inhabers: „wenn abteilungsleitung eine runde startet soll gl nicht involviert sein. dann ist die kontrolle bei abteilungsleitung und runde geht nur runter bzw. hinauf bis abteilung“ und „bei neue verteilrunde starten sollen initial keine punkte eingegeben werden. erst wenn runde erstellt wird kann verantwortlicher punkte hinzufügen“.
- **Folgen:** Eine Runde speichert ihre oberste Einheit (`Round.root`, ohne Angabe die oberste Einheit der Firma). Runden einer Abteilung verbinden sich nicht mit Runden der GL; eine Kette von Sitzungen gibt es weiterhin nicht. Ändert sich der Aufbau während einer Runde, gilt S-003 auch hier.

### D-045 · „Stand“: pro Einheit nur offen oder erledigt

- **Entscheidung:** In der Ansicht „Stand“ hat nur jede Einheit einen Stand, die Personen haben keine Tags mehr. Es gibt zwei Zustände: **„offen“** (gelb) und **„erledigt“** (grün). Erledigt heisst, die Leitung hat weitergegeben oder bewusst nichts weitergegeben. Noch nicht angekommen zählt in der Sammelrunde als offen, in der Verteilrunde heisst es „wartet“ bzw. „nichts erhalten“, wenn darüber nichts weitergegeben wurde (D-061). Die Einheit, bei der die Runde beginnt (D-043, meist die Geschäftsleitung), ist anders und hat eine eigene Farbe (violett): in der Sammelrunde „erhält den Bericht“, sobald alle Einheiten darunter erledigt sind „Bericht vollständig“; in der Verteilrunde „noch nicht weitergegeben“, bis sie weitergibt (D-059), dann „verteilt“ und, sobald es überall angekommen ist, „an alle verteilt“ (D-053). Wer noch etwas tun muss, steht wie bisher oben unter „Wartet auf: …“.
- **Begründung:** Der Inhaber fand die Tags verwirrend („sammelt noch“, „schreibt noch“, „muss weitergeben“, obwohl noch niemand geschrieben hatte) und wünschte „status nur pro einheit“ und „nur positiv oder negativ“. Vorschlag „offen“ / „erledigt“ bestätigt („ja“). Die Geschäftsleitung „soll anders sein“.
- **Folgen:** Rückfragen, „fertig“ und Fristen sieht man in „Stand“ nicht mehr bei der Person; Rückfragen stehen bei den Punkten, „… von … fertig“ über dem Bericht. Die Frist steht bei jeder Einheit (D-046).

### D-046 · Fristen: vorgeschlagen ohne Wochenenden, von den Leitungen anpassbar, auch für Mitglieder

- **Entscheidung:**
  1. **Vorschlag:** Beim Start einer Sammelrunde schlägt Infotrain Fristen vor, rückwärts vom Termin in Arbeitstagen nach der Standardfrist jeder Stufe (D-003). Samstag und Sonntag zählen nicht; Feiertage kennt Infotrain nicht. Beispiel Termin Freitag: Abteilung Mittwoch, Team Dienstag.
  2. **Mitglieder:** Auch Mitglieder einer Einheit haben eine Frist, vorgeschlagen einen Arbeitstag vor der Frist ihrer Einheit. Im Eingang und in der Runde sehen Mitglieder ihre eigene Frist, Leitungen die der Einheit.
  3. **Anpassen:** Jede Leitung passt die Fristen ihrer Mitglieder und der Einheiten direkt darunter an, solange diese sammeln. Bei der Einheit, wo die Runde beginnt, darf das auch, wer die Runde verwaltet (z. B. das Sekretariat). Eine Frist liegt nie später als die Frist der Einheit darüber bzw. der Termin; ein späteres Datum wird nicht übernommen. „Vorschlag“ setzt eine angepasste Frist zurück.
  4. **Ohne Anpassung gilt der Vorschlag** und rückt mit: Zieht eine Leitung die Frist ihrer Einheit vor, liegen die vorgeschlagenen Fristen darunter gleich viele Arbeitstage davor. Wird eine Frist darüber später früher als eine angepasste, gilt die frühere.
  5. **Oberfläche:** In der Runde steht über dem Bericht eine Zeile mit den Fristen (Blöcke „Deine Frist“, „Mitglieder“, „Fertig“, D-047, D-056); wer anpassen darf, klappt sie auf und ändert die Daten dort, ohne erklärenden Text. Ein zu spätes Datum wird rot markiert und nicht übernommen. In „Stand“ steht bei jeder Einheit „Frist …“, rot, wenn sie vorbei ist und die Einheit noch sammelt.
- **Begründung:** Vorgaben des Inhabers: „fristen werden vorgeschlagen, können aber von den leitern angepasst werden“, „wochenenden werden abgezogen“, „auch teammitglieder haben eine frist“. Wer eine Einheit leitet, kennt ihren Takt besser als das Sekretariat; die Obergrenze sorgt dafür, dass der Input rechtzeitig oben ankommt.
- **Folgen:** Logik in `deadlineOf`, `memberDeadlineOf`, `setUnitDeadline`, `setMemberDeadline` (`src/lib/flow.ts`); die Runde speichert die Vorschläge pro Stufe, die Station angepasste Fristen (`deadline`, `memberDeadline`). Die Leitung wird im Eingang zum Weitergeben aufgefordert, wenn alle Mitglieder fertig sind oder ihre Frist vorbei ist (D-024). Feiertage fehlen (S-013). Was bei verpasster Frist passiert, bleibt offen (F-006).

### D-047 · Schlankere Ansicht der Leitung: eine Zeile für Fristen und Stand, nur der passende Knopf

- **Entscheidung:**
  1. **Eine Zeile:** Über dem Bericht steht in der Sammelrunde eine einzige Zeile: eigene Frist, Fristen darunter (D-046) und „0 von 2 fertig“, als kleine Blöcke nebeneinander (D-056). Wer Fristen anpassen darf, klappt die Zeile auf. Wer noch nicht fertig ist, steht beim Darüberfahren über „0 von 2 fertig“ und in der aufgeklappten Zeile (für das Handy). Bei der obersten Einheit je ein Block pro Einheit darunter.
  2. **Hinweis erst beim Auswählen:** Der Hinweis für die Leitung erscheint erst nach „Weitergabe vorbereiten“: in der Sammelrunde „Häkchen entfernen, was nicht weitergehen soll, dann bestätigen.“, in der Verteilrunde „Wähle, was weitergehen darf. Vertrauliches abwählen.“ Der frühere Hinweis „Wähle, was die nächste Stufe wissen muss …“ fällt weg.
  3. **Nur der passende Knopf:** Ohne Punkte steht nur „Nichts weitergeben“, mit Punkten „Weitergabe vorbereiten“ und daneben „Nichts weitergeben“ als Textlink, denn es ist eine Alternative zur Weitergabe und kein Schritt darin. Im Weitergabe-Schritt stehen nur „Weitergeben an …“ und „Abbrechen“; die Aufgabenleiste (D-071) zeigt dann statt Frist, „Fertig“ und „Fristen anpassen“ nur den Hinweis zum Auswählen. Vorgabe des Inhabers: Die Leiste war im Weitergabe-Schritt „vielleicht doch zu kompakt“, Vorschlag bestätigt („ja“). „Fertig 1 von 2“ bleibt ausserhalb des Weitergabe-Schritts in der Leiste, weil Teams keinen „Stand“ haben (D-030).
  Gilt für Sammel- und Verteilrunde, soweit es dort Fristen und Hinweise gibt (D-038).
- **Begründung:** Wunsch des Inhabers, die Ansicht zu entschlanken („können wir hier etwas entschlanken?“); von sechs Vorschlägen gewählt: 1 bis 5. Eine einzige Platzhalterzeile im leeren Bericht (Vorschlag 6) hat er nicht gewählt.
- **Folgen:** Ist der Termin vorbei, lässt sich die Zeile nicht mehr aufklappen; wer noch offen ist, zeigt dann nur das Darüberfahren und „Stand“.

### D-048 · Im Editor: Enter = neue Zeile, zweimal Enter = neuer Punkt

- **Entscheidung:** Beim Schreiben der eigenen Punkte (D-020) macht Enter eine neue Zeile im selben Punkt. Ein zweites Enter direkt danach entfernt die leere Zeile und beginnt ab dort einen neuen Punkt, am Ende wie mitten im Text. Enter am Anfang eines Punkts fügt wie bisher einen leeren Punkt davor ein; in Unterpunkten gilt das übliche Verhalten von Aufzählungen. Die leere Zeile „Neuer Punkt …“ am Ende bleibt anklickbar. Hinweis im Editor: „Enter = neue Zeile · zweimal Enter = neuer Punkt“.
- **Begründung:** Vorgabe des Inhabers: „besser wäre enter=neue zeile“; von drei Vorschlägen gewählt: zweimal Enter für einen neuen Punkt, wie in vielen Notiz- und Chat-Apps, ohne Tastenkürzel oder zusätzlichen Knopf.
- **Folgen:** Steht der Cursor am Anfang einer Zeile direkt nach einem Zeilenumbruch, teilt Enter dort den Punkt, statt eine weitere Zeile einzufügen.

### D-049 · Weniger Hinweistexte in den Runden, „Fertig gemeldet ✓“, erledigte Rückfragen als ✓

- **Entscheidung:** In den Runden stehen keine erklärenden Hinweise mehr, ausser beim Auswählen nach „Weitergabe vorbereiten“ (D-047). Gestrichen sind: bei der obersten Einheit in der Sammelrunde „Hier kommt an, was die Einheiten darunter weitergeben.“, bei Mitgliedern „Trage bei, was … wissen sollte. Deine Leitung wählt aus und gibt weiter.“, bei der GL in der Verteilrunde „Halte fest, was weitergehen soll. Ergänzen und korrigieren geht, bis die erste Einheit weitergibt.“ und bei Leitungen „Alle Einheiten haben weitergegeben.“ Nach „Ich bin fertig“ steht statt des Satzes „Du hast dich fertig gemeldet. Bis … weitergibt, kannst du das zurücknehmen.“ nur „Fertig gemeldet ✓“ neben „Doch nicht fertig“. Sind alle Rückfragen zu einem Punkt erledigt, steht am Computer statt einer Karte in der Randspalte nur ein kleines ✓ neben dem Punkt, ohne Linie und ohne Hinterlegung; ein Klick zeigt den Verlauf. Offene Rückfragen bleiben Karten.
- **Begründung:** Auftrag des Inhabers, weiter zu entschlanken; aus einer Liste von Vorschlägen gewählt (Hinweistexte, „Fertig gemeldet“, erledigte Rückfragen). Titel des Berichts, Platzhalter im Editor, „Ich bin fertig“, „Wartet auf …“ und „Stand“ zeigen dasselbe.
- **Folgen:** Neue Personen erfahren den Ablauf nicht mehr aus der Runde selbst; eine Einführung bleibt Sache der Firma oder einer späteren Hilfe.

### D-050 · Fristen mit verbleibenden Tagen

- **Entscheidung:** Überall, wo eine Frist steht, folgen die verbleibenden Kalendertage: „Frist Di., 15.12. · noch 2 Tage“, „· heute“, „· 3 Tage überfällig“. Das gilt im Eingang, in der Fristenzeile der Runde (D-047), im Bericht bei fehlenden Rückmeldungen, in „Stand“ und bei „Neue Runde“.
- **Begründung:** Vorgabe des Inhabers: „bei fristen jeweils zusätzlich die tage anzeigen“. Kalendertage statt Arbeitstagen, weil man sie ohne Nachrechnen versteht; die Fristen selbst sind in Arbeitstagen vorgeschlagen (D-046).
- **Folgen:** Logik in `daysUntil` (`src/lib/flow.ts`), Anzeige mit `fmtDue` (`src/ui/format.ts`). Die Tage richten sich nach dem Datum des Geräts.

### D-051 · Knöpfe zum Weitergeben oben, beim Scrollen sichtbar

- **Entscheidung:** „Weitergabe vorbereiten“ (bzw. „Nichts weitergeben“) und danach „Weitergeben an …“ mit „Abbrechen“ und dem Textlink „Nichts weitergeben“ stehen an derselben Stelle über dem Bericht. Die Leiste bleibt beim Scrollen oben am Fenster sichtbar. Gilt für Sammel- und Verteilrunde. Sie stehen in der Aufgabenleiste (D-071): am Computer rechts in der Leiste, die beim Scrollen oben bleibt, am Handy in einer festen Leiste unten im Daumenbereich.
- **Begründung:** Der Inhaber fragte, warum „vorbereiten“ oben und „weitergeben“ unten steht; aus drei Möglichkeiten gewählt: „Beide oben, Leiste bleibt sichtbar“. Ein fester Ort für beide Schritte, ohne Springen.
- **Folgen:** Die Warnung beim Weitergeben (D-037) steht ebenfalls in dieser Leiste oben.

### D-052 · Sammelrunde: „Keine Information“, „Bericht vollständig“, abgehängte Einheiten

- **Entscheidung:**
  1. **Keine Information:** Gibt eine Einheit nichts weiter, oder hat die Einheit darüber alle ihre Punkte weggelassen, steht im Bericht bei ihr „Keine Information weitergegeben.“ statt „Rückmeldung fehlt noch“.
  2. **Bericht vollständig:** Sobald alle Einheiten direkt unter der obersten weitergegeben oder nichts weitergegeben haben, sehen alle in der obersten Einheit über dem Bericht grün „Bericht vollständig: Alle Einheiten haben sich gemeldet.“ und auf der Karte im Eingang „Bericht vollständig“.
  3. **Abgehängte Einheiten:** Hat eine Einheit darüber schon weitergegeben, kommen Punkte einer noch offenen Einheit nicht mehr mit. Sie steht in keinem „Wartet auf …“ mehr, ihre Mitglieder werden nicht mehr zum Beitragen aufgefordert, und im Bericht steht „Nicht rechtzeitig weitergegeben.“ Mit „Wieder öffnen“ (D-012) ist sie wieder dabei.
- **Begründung:** Vorgabe des Inhabers: „wenn z.b. abteilungsleitung nichts weitergibt soll im bericht stehen keine information oder sowas“ und „wenn alle abteilungsleiter weitergegeben haben soll das sichtbar werden für gl“. Punkt 3 ist bei der Umsetzung aufgefallen: Sonst stand „Bericht vollständig“ neben „Wartet auf …“ mit Personen, die nichts mehr beitragen können.
- **Folgen:** Logik in `cutOff` und `unitDone` (`src/lib/flow.ts`), Kennzeichen `complete` im Eingang. In „Stand“ bleibt eine abgehängte Einheit „offen“.

### D-053 · Verteilrunde: „an alle verteilt“, Hinweis bei „Nichts weitergeben“; leerer Eingang

- **Entscheidung:**
  1. **An alle verteilt:** Sobald oben etwas steht und alle Einheiten weitergegeben oder nichts weitergegeben haben, sieht die oberste Einheit über dem Bericht grün „An alle verteilt: Alle Einheiten haben weitergegeben.“, auf der Karte im Eingang „an alle verteilt“ und in „Stand“ denselben Stand. Vorher steht dort „verteilt“.
  2. **Nichts weitergeben:** In der Verteilrunde steht unter dem Textlink „Nichts weitergeben“ (D-047), wer dann nichts erhält, z. B. „Mit „Nichts weitergeben“ erhalten Montage und Logistik nichts.“ (mit „deine Mitglieder“, falls es welche gibt). Die Mitglieder selbst sehen die Runde dann weiterhin nicht.
  3. **Leerer Eingang:** nur „Nichts zu tun.“, ohne Hinweis auf die Demo.
- **Begründung:** Aus der Liste von Vorschlägen gewählt (11 bis 13). Die GL soll den Abschluss sehen wie in der Sammelrunde (D-052); wer nichts weitergibt, soll die Folgen kennen.
- **Folgen:** `unitDone` der obersten Einheit gilt in der Verteilrunde erst, wenn es überall angekommen ist.

### D-054 · Eingang in drei Gruppen, Sammelrunde endet nach dem Termin

- **Entscheidung:**
  1. **Drei Gruppen** im Eingang, nach der Rolle in der Runde (in einer eigenen Abteilungsrunde ist die Abteilung „oben“, D-043):
     - **Zu erledigen:** beitragen, auswählen und weitergeben, Rückfragen beantworten, Antwort erhalten, und für die oberste Einheit „Bericht vollständig“, bis man den Bericht geöffnet hat. Die nächste Frist zuerst, Überfälliges zuoberst.
     - **Aktuell:** Sammelrunde oben vom Start bis 7 Tage nach dem Termin (fest), darunter bis zum Termin (z. B. nach dem Weitergeben oder beim Warten auf Mitglieder). Verteilrunde oben bis „an alle verteilt“ (D-053), darunter bis man sie geöffnet hat, mit „Neu“ markiert. Nach Termin sortiert.
     - **Abgeschlossen:** zugeklappt mit Anzahl, neueste zuerst, die neuesten 20 und „Ältere anzeigen“. Eine offene Rückfrage holt eine Runde nach „Zu erledigen“.
  2. **Sammelrunde endet nach dem Termin:** Ab dem Tag nach dem Termin kann darunter niemand mehr schreiben, fertig melden oder weitergeben; es gibt keine Aufgaben „Punkte beitragen“ oder „Auswählen und weitergeben“ mehr und kein „Wartet auf …“. Im Bericht steht bei offenen Einheiten „Nicht rechtzeitig weitergegeben.“ (D-052), in der Runde „Der Termin ist vorbei. Punkte kommen nicht mehr mit.“
  3. **Weitergegeben an wen:** Mitglieder sehen „Weitergegeben an Lea Brunner (Leitung Innendienst).“, Leitungen „Weitergegeben an Sandra Meier (Leitung Verkauf).“; ohne Leitung nur der Name der Einheit.
  4. **Eigene Frist bleibt sichtbar**, auch nach „Fertig gemeldet“ und nach dem Weitergeben, immer mit den verbleibenden Tagen (D-050).
- **Begründung:** Vorgaben des Inhabers: Verteilrunden gehören nach dem Lesen zu „Abgeschlossen“, der fertige Sammelbericht soll „noch gut sichtbar bleiben, z.b bis datum einige tage überschritten“; Konzept bestätigt („passt“) mit 7 Tagen fest, Runde „nicht unbegrenzt“ offen, „Bericht vollständig“ als Aufgabe, Archiv mit Suche später. Weiter: „teammitglieder geben an teamleitung weiter“, „teammitglieder sollen ihre deadline auch sehen“, „blaue weitergegeben tags braucht es nicht“.
- **Folgen:** Die Runde merkt sich, wer sie geöffnet hat (`seen`) und wer den vollständigen Bericht gesehen hat (`reportSeen`). Logik in `inboxGroups`, `markSeen` und `cutOff` (`src/lib/flow.ts`). „Wieder öffnen“ geht nach dem Termin nicht mehr. Ein Archiv mit Suche folgt später (F-033).

### D-055 · Stand auf einen Blick: Statuszeile

- **Entscheidung:** Direkt unter dem Titel jeder Runde steht eine Statuszeile in festen Farben: gelb „Du bist dran: Punkte beitragen“ (bzw. „Auswählen und weitergeben“, „Rückfrage beantworten“); blau, wenn es läuft („Wartet auf Mitglieder“, bei der obersten Einheit „Noch nicht bereit, es fehlt: Verkauf, Produktion“ (D-062), „Wird verteilt, offen: …“); grün mit Haken, wenn die eigene Arbeit erledigt ist („Fertig gemeldet“, „Weitergegeben an Lea Brunner (Leitung Innendienst).“, „Nichts weitergegeben.“, „Information erhalten.“, „Bericht bereit“, „An alle verteilt“); grau, wenn es vorbei ist („Der Termin ist vorbei …“, „Produktion hat schon weitergegeben …“). Eine offene Rückfrage geht vor. Die Statuszeile ist der linke Teil der Aufgabenleiste (D-071), mit Farbpunkt statt farbiger Fläche. Derselbe Satz steht auf der Karte der Runde im Eingang.
  Die gleichen Angaben stehen nicht noch einmal weiter unten; die Frist steht in der Fristenzeile (D-047).
- **Begründung:** Vorgabe des Inhabers: Haken bei „Weitergegeben an …“ und „überlege generell wie der aktuelle stand sichtbarer werden könnte“; aus vier Vorschlägen die Statuszeile gewählt. Eine Kette der Stufen darüber hat der Inhaber wieder entfernen lassen („kette wieder entfernen“).
- **Folgen:** Umsetzung in `src/ui/RoundStatus.tsx`. Ein Mini-Fortschritt auf den Karten im Eingang und das Verfolgen der eigenen Punkte nach oben sind noch offen (nicht gewählt).

### D-056 · Fristen und „Fertig“ als kleine Blöcke

- **Entscheidung:** Statt einer Zeile mit Punkten dazwischen stehen über dem Bericht kleine Blöcke nebeneinander, je mit grauem Label und fettem Wert: „Deine Frist“ (Di., 15.12. · noch 4 Tage), und bei Leitungen „Fertig“ (1 von 2, alle fertig mit ✓). Mitglieder sehen nur „Deine Frist“. Die Fristen der Mitglieder und der Einheiten darunter stehen nicht als Blöcke da (D-062); wer sie anpassen darf, klappt „Fristen anpassen“ auf (D-046). Die Tage stehen überall im Format „· noch 4 Tage“ statt in Klammern. In der Aufgabenleiste (D-071) stehen Label und Wert nebeneinander in einer Zeile unter der Statuszeile.
- **Begründung:** Dem Inhaber war die Zeile „Frist Di., 15.12. (noch 4 Tage) · Mitglieder Mo., 14.12. (noch 3 Tage) · 1 von 1 fertig“ „zu viel information“; aus zwei Varianten die Blöcke gewählt.
- **Folgen:** Überfällige Fristen sind im Block rot.

### D-057 · „Wartet auf“ nach Einheiten gruppiert

- **Entscheidung:** „Wartet auf:“ (D-030, nur in der Ansicht „Stand“, D-062) nennt die Personen nach Einheit gruppiert, z. B. „Wartet auf: Verkauf (Sandra Meier), Aussendienst (Jonas Weber), Produktion (Peter Huber), Montage (Elena Fischer, Tim Moser)“. Die Person, die schaut, steht nicht drin; ihr Auftrag steht in der Statuszeile (D-055). Mitglieder fehlen, sobald ihre Frist vorbei ist, weil die Leitung dann weitergeben darf (D-046). „Niemand muss mehr schreiben oder weitergeben.“ erscheint in der Ansicht „Stand“ nur, wenn auch die eigene Person nichts mehr tun muss.
- **Begründung:** Auftrag des Inhabers „Prüfe ob Wartet auf: immer sinnmacht und unmissverständlich ist“. Bisher standen Namen verschiedener Stufen ohne Einheit nebeneinander, die eigene Person doppelt zur Statuszeile und Mitglieder auch nach ihrer Frist. Aus drei Varianten hat er die Gruppierung nach Einheiten gewählt.
- **Folgen:** Eine Teamleitung, die selbst noch auf ihre Mitglieder wartet, erscheint nicht; ihre Einheit steht mit den Mitgliedern da.

### D-058 · Vertrauliche Punkte in der Verteilrunde

- **Entscheidung:** Wer die Verteilrunde schreibt (D-034), markiert einen Punkt mit dem Schloss in der Werkzeugleiste als vertraulich oder beginnt ihn mit „Vertraulich: “; das Wort wird dann automatisch zur Markierung. Ein vertraulicher Punkt beginnt überall mit fettem „Vertraulich:“, ohne andere Farbe. Die Leitungen der Stufe direkt darunter erhalten ihn mit dem Zusatz „· bleibt bei dir“. Sie können ihn nicht weitergeben (kein Häkchen beim Auswählen), sehen ihn aber auch nach dem Weitergeben. Ihre Mitglieder und alle Stufen darunter sehen ihn nie; in der Ansicht „Stand“ gilt er nicht als „weggelassen“. Ein neuer Punkt, der durch Enter aus einem vertraulichen entsteht, ist nicht vertraulich. In der Demo ist die Übernahme der Beispiel GmbH vertraulich.
- **Begründung:** Vorgabe des Inhabers: „Verteilrunden: elemente sollen als vertraulich markiert werden können. Diese können nicht weiter nach unten gegeben werden“; danach „vertrauliche punkte mit vertraulich: beginnen statt farbe anders“ und „text vertraulich: automatisch in vertraulich umwandeln“. Annahme von Claude: Die Stufe direkt darunter erhält den Punkt noch (sonst genügte das bisherige Abwählen), und zwar nur die Leitung.
- **Folgen:** Markieren kann nur, wer die Verteilrunde schreibt, solange die GL noch nicht weitergegeben hat (D-059). Leitungen weiter unten können eigene Punkte nicht als vertraulich markieren; abwählen geht weiterhin.

### D-059 · Verteilrunde: Die GL gibt aktiv weiter und kann wieder öffnen

- **Entscheidung:** Eine Verteilrunde bleibt nach dem Start bei der obersten Einheit (meist der GL), bis deren Leitung oder das Sekretariat mit „Weitergabe vorbereiten“ und „Weitergeben an Verkauf, Produktion“ weitergibt, wie jede andere Stufe; „Nichts weitergeben“ gibt es dort nicht. Bis dahin schreiben alle Mitglieder der obersten Einheit (D-034); Leitung und Sekretariat haben die Runde unter „Zu erledigen“ („Punkte beitragen“, sobald Punkte da sind „Auswählen und weitergeben“), die anderen lesen mit („Wird geschrieben, noch nicht weitergegeben.“). Die Stufe darunter sieht die Runde erst danach; im Eingang steht „wartet bei Geschäftsleitung“. Solange keine Einheit darunter weitergegeben hat, können Leitung und Sekretariat mit „Wieder öffnen“ zurückholen, anpassen und neu weitergeben; die Runde verschwindet dann bei den Abteilungen, bis sie wieder weitergegeben ist. Rückfragen bleiben erhalten.
- **Begründung:** Vorgabe des Inhabers: „GL soll verteilbericht ebenfalls aktiv heruntergeben müssen (und wieder eröffnen können um anpassungen zu machen)“. Annahme von Claude: Weitergeben und Wieder öffnen dürfen Leitung und Sekretariat der obersten Einheit, weil das Sekretariat die Runde meist schreibt.
- **Folgen:** In der Demo hat die GL die Verteilrunde schon weitergegeben. Vertrauliche Punkte (D-058) gibt die oberste Einheit mit weiter, erst die Stufe darunter kann sie nicht weitergeben.

### D-060 · Serien: Punkte vom letzten Mal übernehmen

- **Entscheidung:** Beim Starten einer Runde wählt man unter „Fortsetzung von“ eine frühere Runde derselben Art ab derselben Einheit; vorgeschlagen ist die neueste mit gleichem Titel, sonst die neueste überhaupt, „Keine (neue Serie)“ geht auch. So entsteht eine Serie, z. B. jede GL-Sitzung. Wer in der neuen Runde schreibt, sieht unter dem eigenen Feld zugeklappt „Letztes Mal: Vor GL-Sitzung, 28.11. (2 Punkte)“: in der Sammelrunde die eigenen Punkte aus der Runde davor (Mitglieder und Leitungen), in der Verteilrunde die Punkte der obersten Einheit (alle ihre Mitglieder, solange sie schreibt, D-059). Jeder Punkt hat „Übernehmen“, oben gibt es „Alle übernehmen“. Übernommene Punkte kommen als neue Punkte ans Ende und werden sofort gespeichert, vertrauliche bleiben vertraulich (D-058). Punkte mit gleichem Text wie schon vorhandene erscheinen nicht mehr; sind alle übernommen, verschwindet die Zeile.
- **Begründung:** Vorgabe des Inhabers: Bei regelmässigen Sitzungen sollen „die informationen vom letzten mal importiert werden können. Teammitglieder bei Sammelrunde und GL bei verteilrunde“. Aus vier Möglichkeiten hat er die Kombination aus einzeln und „Alle übernehmen“ gewählt („So umsetzen“). Annahme von Claude: Die Serie entsteht über „Fortsetzung von“ beim Start statt über einen eigenen Serien-Namen.
- **Folgen:** Rückfragen, Herkunft und Bearbeitungsvermerke kommen nicht mit. In der Demo setzt die laufende Sammelrunde eine Runde von vor zwei Wochen fort; Tim kann dort einen Punkt übernehmen.

### D-061 · Verteilrunde: „wartet“ oder „nichts erhalten“

- **Entscheidung:** In der Ansicht „Stand“ einer Verteilrunde haben Einheiten, bei denen noch nichts angekommen ist, weil darüber noch niemand weitergegeben hat, den Stand „wartet“ (blau) statt „offen“. Hat die nächste Einheit darüber, bei der die Runde angekommen ist, schon entschieden (meist „Nichts weitergeben“, oder die Einheit kam erst danach in die Struktur), kommt in dieser Runde nichts mehr an: Dann heisst der Stand „nichts erhalten“ (grau). Die oberste Einheit heisst bis zum Weitergeben „noch nicht weitergegeben“ (D-059). Die Regel steht in `notArrived` (`src/lib/flow.ts`).
- **Begründung:** Vorgabe des Inhabers: „Wenn bericht noch nicht weitergegeben wurde (verteilrunde) sollte status bei nachgelagerten ‚wartet‘ oder ähnlich sein“.
- **Folgen:** In der Sammelrunde bleibt es bei „offen“, weil dort alle Einheiten von Anfang an sammeln. „Nichts erhalten“ ergänzt auf Hinweis des Inhabers: Vorher stand bei solchen Einheiten „wartet“, obwohl oben schon „an alle verteilt“ stand.

### D-062 · Kopf einer Runde entschlackt: bereit oder was fehlt

- **Entscheidung:** Über dem Bericht steht nur noch das Nötigste. Die Statuszeile der obersten Einheit sagt, ob der Bericht bereit ist und welche Einheit noch fehlt: „Noch nicht bereit, es fehlt: Verkauf, Produktion“ bzw. „Bericht bereit“; in der Verteilrunde „Wird verteilt, offen: …“ bzw. „An alle verteilt“. „Wartet auf: …“ steht nur noch in der Ansicht „Stand“. Von den Fristen bleiben „Deine Frist“ und bei Leitungen „Fertig“ als Blöcke (D-056); die Fristen der Mitglieder und der Einheiten darunter stehen im Bericht bei jeder Einheit („Rückmeldung fehlt noch, Frist …“) und lassen sich über den kleinen Link „Fristen anpassen“ ändern.
- **Begründung:** Vorgabe des Inhabers: Statuszeile, „Wartet auf“ und Fristenblöcke im Kopf der GL-Sicht sind „zu viel infos“; „Gl muss nur wissen dass bereit oder nicht bereit und ggf welche abteilung noch fehlt“.
- **Folgen:** Wer im Bericht wissen will, welche Person noch fehlt, wechselt zu „Stand“.

### D-063 · Am Handy kein Zoom beim Tippen in Felder

- **Entscheidung:** Auf Geräten mit Touch haben alle Eingabefelder und Editoren mindestens 16 px Schrift. Damit zoomt das iPhone beim Antippen nicht mehr hinein. Zoomen mit zwei Fingern bleibt möglich.
- **Begründung:** Vorgabe des Inhabers: „Generell nicht zoomen wenn in textfelder geklickt wird“. Safari zoomt automatisch bei Feldern unter 16 px; das Sperren des Zooms im Viewport würde auch das bewusste Zoomen verhindern (Barrierefreiheit).
- **Folgen:** Texte in Feldern sind am Handy etwas grösser als der übrige Text.

### D-064 · Export ohne Rückfragen

- **Entscheidung:** PDF, Word und Text enthalten nur den Bericht mit seinen Punkten, ohne Rückfragen, Antworten und das ✓ erledigter Rückfragen.
- **Begründung:** Vorgabe des Inhabers: „Kommentare / rückfragen aus export streichen“.
- **Folgen:** Rückfragen bleiben in der App sichtbar; wer sie festhalten will, passt den Punkt an (D-028).

### D-065 · Keine festen Namen für Stufen in der App

- **Entscheidung:** Die Oberfläche nennt Stufen und Einheiten nur mit den Namen aus der Organisationsstruktur (D-003). Fest sind nur die Rollen „Leitung“, „Mitglied“ und „Sekretariat“, weil der Ablauf auf ihnen beruht, und die Bezeichnung „Stabsstelle“ (D-067). Bei der Prüfung fanden sich drei feste Begriffe, die jetzt angepasst sind: „Alle Leitungen (auch Abteilungen und Teams)“ heisst „Alle Leitungen (auf allen Stufen)“; die Titelvorschläge „GL-Sitzung“ und „Abteilungssitzung“ sind ersetzt durch „Sitzung“ mit dem Namen der eigenen obersten Einheit (z. B. „Sitzung Geschäftsleitung“), ebenso das Beispiel im Titelfeld. Das Beispiel „z. B. Geschäftsleitung“ beim Anlegen der obersten Einheit bleibt als Beispiel.
- **Begründung:** Auftrag des Inhabers: „Geschäftsleitung, abteilungsleitung etc sind bezeichnungen für hierarchiestufen die frei definierbar sind. Prüfe die ganze app ob diese flexibilität gegeben ist oder ob gewisse begriffe hardcoded sind“.
- **Folgen:** Die Demo-Firma verwendet weiterhin „Geschäftsleitung“, „Abteilung“ und „Team“ und Titel wie „Vor GL-Sitzung“; das sind Beispieldaten, keine festen Begriffe. Kommentare im Code nennen sie ebenfalls als Beispiele.

### D-066 · „Stand“ als eingerückte Liste

- **Entscheidung:** Die Ansicht „Stand“ (D-030) zeigt die Einheiten als eingerückte Liste in einer Karte: zuoberst die eigene Einheit (z. B. die Geschäftsleitung), darunter jede Einheit mit allem, was unter ihr liegt. Alle Zeilen sind gleich breit; jede Stufe ist etwas weiter eingerückt und hat links pro Stufe darüber eine durchgehende Linie. Stabsstellen (D-067) stehen als erste unter ihrer Einheit, mit gestrichelter Linie. Jede Einheit ist eine Zeile mit Stand, Frist und Personen, ohne Punkte und ohne ihre Anzahl (D-030). Keine Schrift kursiv. Am Handy gleich, nur weniger eingerückt. Gilt in der Web-App und in der Teams-App. Der Bericht bleibt unverändert.
- **Begründung:** Vom Inhaber gewählt, nachdem das Organigramm (GL als Karte in der Mitte, Abteilungen als Spalten) unruhig wirkte: „hierarchie bau wirkt nicht schön“. Die Liste wirkt ruhig, passt aufs Handy und bleibt bei vielen Einheiten übersichtlich, ohne seitliches Scrollen. Der Stand soll auf einen Blick zeigen, wo es klemmt.
- **Folgen:** Rein optisch, keine Änderung am Ablauf. Im PDF erscheint die gleiche Liste, Word und Text bleiben eine Liste.

### D-067 · Stabsstellen: schreiben direkt in den Bericht darüber, empfangen nur

- **Entscheidung:** In der Verwaltung lässt sich jede Einheit ausser der obersten als „Stabsstelle“ markieren, solange keine Einheiten darunter liegen. Eine Stabsstelle hängt direkt an ihrer übergeordneten Einheit (z. B. Kommunikation an der Geschäftsleitung) und liegt technisch auf der Stufe darunter. In ihr gibt niemand weiter, auch die Leitung schreibt wie ein Mitglied:
  1. **Sammelrunde:** Was die Personen der Stabsstelle schreiben, steht sofort und in der aktuellen Fassung im Bericht der Einheit darüber, als eigener Abschnitt („Information von Stabsstelle Kommunikation“), solange diese noch sammelt. Gibt die Einheit darüber weiter, geht es mit, danach kommt nichts mehr dazu. Alle in der Stabsstelle haben die Frist der Einheit (Frist wie die Einheiten ihrer Stufe) und melden „Ich bin fertig“, auch die Leitung. Die Stabsstelle hält nichts auf: Sie fehlt in „wartet bei“, und „Bericht vollständig“ wartet nicht auf sie. Die Leitung darüber wird beim Weitergeben gewarnt, solange in der Stabsstelle jemand noch nicht fertig ist und die Frist läuft. Ohne Punkte erscheint sie im Bericht nicht.
  2. **Verteilrunde:** Gibt die Einheit darüber weiter, hat die Stabsstelle es sofort, wie Mitglieder nach dem Weitergeben („Information erhalten“). Sie gibt nichts weiter und hält „Wieder öffnen“ der GL (D-059) nicht auf. Vertrauliches (D-058) sieht wie überall nur ihre Leitung, wenn sie direkt unter der obersten Einheit liegt.
  3. **Anzeige:** Sie heisst überall „Stabsstelle“ statt nach der Stufe („Kommunikation (Stabsstelle)“), steht vor den übrigen Einheiten derselben übergeordneten Einheit und ist in der Verwaltung gestrichelt markiert. Im Stand (D-066) steht sie als erste Zeile unter ihrer Einheit, mit gestrichelter Linie. Bei der Prüfung, ob eine Stufe leer ist, zählt sie nicht.
- **Begründung:** Auftrag des Inhabers: „Stabsstellen hinzufügen“ (Teil von F-008), dann auf die Frage, ob Stabsstellen anders zu behandeln wären: ohne eigenes Weitergeben in der Sammelrunde, nur empfangen in der Verteilrunde. Stabsstellen sind oft Einzelpersonen; ein Weitergabe-Schritt an die eigene Person wäre leerer Aufwand.
- **Folgen:** Für die Leitung darüber sind die Punkte der Stabsstelle wie Punkte, die von unten angekommen sind: Sie kann sie weglassen oder bearbeiten (D-039). Technisch hat die Stabsstelle eine eigene Station; nach jeder Änderung bekommt die Station darüber Kopien ihrer Punkte (`syncStaff` in `flow.ts`). Das Datenmodell hat das Feld `Unit.staff`; der Speicherschlüssel der Demo wechselt auf `it:state10` (S-004). Die Demo-Firma hat die Stabsstelle Kommunikation mit Nina Vogel als Leitung. Personen in mehreren Einheiten bleiben offen (F-008).

### D-068 · Firmendaten im Microsoft 365 der Kunden, nicht bei Infotrain

- **Entscheidung:** Echte Firmendaten liegen in SharePoint Embedded im Microsoft 365 der Firma, ein Container pro Einheit. Die App greift nur im Namen der angemeldeten Person darauf zu (delegiert). Infotrain betreibt keinen Dienst mit Zugriff auf Inhalte. Die Website bleibt vorerst Demo im Browser, echte Daten gibt es nur in der Teams-App. Details: [Variante M365](betriebskonzept-m365.md).
- **Begründung:** Vorgabe des Inhabers: Für eine Ein-Mann-Firma ist die Haftung als Betreiber eines Dienstes mit vertraulichen Firmendaten das grösste Problem. Die meisten Firmen der Zielgruppe arbeiten mit Microsoft 365 und Teams.
- **Folgen:** Wer die Daten sehen darf, regeln die Container pro Einheit; Infotrain hat keinen Zugriff. Zwei Punkte prüft Etappe 0: ob Container eines Schweizer Tenants in der Schweiz liegen (Prototyp) und ob Infotrain ohne Zugriff auf Inhalte kein Auftragsbearbeiter ist (Jurist). Firmen ohne Microsoft 365 fallen vorerst weg. Die Regeln aus `flow.ts` gelten nur in der App, Microsoft setzt nur die Sichtbarkeit pro Container durch. Vor der Umsetzung bestätigen ein Prototyp im Test-Tenant und eine Abklärung mit einem Juristen die Richtung; scheitert der Prototyp, kommt der eigene Server aus dem [Betriebskonzept](betriebskonzept.md) zurück auf den Tisch, mit den Fragen nach eigenem Server und Schweizer Hosting.

### D-069 · Infotrain zahlt Speicher und Aufrufe bei Microsoft

- **Entscheidung:** Der Container-Typ von SharePoint Embedded wird mit Standard-Abrechnung angelegt: Infotrain zahlt Speicher und Graph-Aufrufe über ein eigenes Azure-Abo, die Kosten sind im Preis enthalten.
- **Begründung:** Vorgabe des Inhabers. Viele KMU haben kein eigenes Azure-Abo; eine Hürde weniger bei der Einrichtung zählt mehr als die Kosten von rund 2–6 % des Umsatzes.
- **Folgen:** Lässt sich nach dem Anlegen des Container-Typs nicht mehr ändern. Infotrain braucht ein Azure-Abo und trägt rund USD 5–20 pro Firma mit 80 Personen und Monat. Die App muss mit wenigen Graph-Aufrufen auskommen (kein Polling, eine Datei pro Runde und Einheit, Zwischenspeicher).

### D-070 · Demo-Website löscht nach 7 Tagen ohne Besuch

- **Entscheidung:** Die Website ist vorerst nur Demo (D-006, D-068). Wer sie 7 Tage nicht besucht, findet beim nächsten Mal wieder die Muster AG im Ausgangszustand. Ein Hinweis sagt, dass es eine Demo ist, die Daten nur im Browser liegen und gelöscht werden, und dass keine echten Firmendaten hineingehören.
- **Begründung:** Vorgabe des Inhabers. Interessierte können über mehrere Tage testen; die Daten liegen ohnehin nur im Browser der Person.
- **Folgen:** Beim Laden den Zeitpunkt des letzten Besuchs prüfen und nach 7 Tagen „Demo zurücksetzen“ ausführen. In der Teams-App gilt das nicht.

### D-071 · Stimmiges UX: Aufgabe vor Inhalt, gleiche Bausteine, Farbe heisst Zustand

- **Entscheidung:** Jede Ansicht zeigt zuerst, was die Person tun muss und bis wann, dann den Inhalt, dann Details. Umgesetzt nach dem UX-Konzept vom 15.12.2026:
  1. **Runde:** Eine Zeile mit „‹ Eingang“ links und „Bericht | Stand“ rechts (D-030). Darunter der Titel, grau Art und Termin mit Pfeil, Export als Symbol. Dann die **Aufgabenleiste**: Statuszeile (D-055) mit Farbpunkt, Frist und „Fertig“ (D-056), „Fristen anpassen“ und der eine passende Knopf (Weitergabe vorbereiten, Ich bin fertig, Wieder öffnen). Am Computer bleibt sie oben (D-051), am Handy stehen die Knöpfe fest unten.
  2. **Bericht:** ohne Kartenrahmen, Abschnitte mit kurzem Namen und Anzahl Punkte, zuklappbar; die langen Titel nur im Export (D-014). Die eigene Einheit steht mit Namen über den eigenen Punkten.
  3. **Farben:** Gelb = du bist dran, Blau = es läuft, Grün = erledigt, Grau = vorbei, Rot = überfällig. Die Richtung einer Runde zeigt nur der Pfeil, ohne Farbe. Die Akzentfarbe nur für Hauptknopf, Auswahl und Links.
  4. **Eingang:** Karten mit Titel, demselben Zustand wie in der Runde, Rückfragen, grau Termin und Frist (D-023).
  5. **App-Rahmen:** eine Kopfzeile mit Logo, „+ Neue Runde“ (am Handy nur „+“), Zahnrad und Personen-Chip „Demo“ (D-040). Der Weg zurück heisst überall „Eingang“. Am Computer steht die Runde ohne Karte neben der Liste.
  6. **Verwaltung** in Reitern (D-003), **Neue Runde** mit Titel-Vorschlägen als Chips, Fristen als kleine Tabelle und „Punkte vom letzten Mal anbieten aus“ statt „Fortsetzung von“ (D-060); der Knopf am Handy unten.
- **Begründung:** Der Inhaber fand die Berichtsansicht am Handy „etwas wirr“ und wünschte „ein stimmiges ux“, am Computer zuerst; Konzept bestätigt („Ok umsetzen“), ebenso „Zurück“ und „Bericht | Stand“ auf einer Zeile („Ok umsetzen“).
- **Folgen:** „Wartet auf: …“ im Stand bleibt (D-062), weil es als einziges die Personen nennt. Die Einheit bearbeitet man neben dem Baum (D-072). Aus dem Konzept noch nicht umgesetzt: Punkte mit der Tastatur auswählen, die Sitzungsansicht für die GL-Sitzung und die feste Lesebreite mit drei Spalten am Computer.

### D-072 · Verwaltung: Baum links, gewählte Einheit rechts

- **Entscheidung:** Der Reiter „Aufbau“ der Verwaltung (D-011, D-071) zeigt links die Einheiten als aufklappbaren Baum mit Stufe, Anzahl Personen und einem Warnzeichen bei fehlender Leitung, darüber eine Suche nach Einheit oder Person. Rechts steht die gewählte Einheit (zu Beginn die oberste): Name (direkt im Text umbenennen), Personen als Liste mit der Rolle als Auswahl (Mitglied, Leitung, Sekretariat, D-075), je mit Verschieben in eine andere Einheit (dort als Mitglied) und Entfernen; „Person hinzufügen“ öffnet ein Feld, das für weitere Personen offen bleibt. Darunter die Einheiten der nächsten Stufe als Knöpfe und „<Stufe> hinzufügen“, zuletzt „Gehört zu“ (Umhängen unter eine Einheit derselben Stufe wie bisher), „Stabsstelle“ (D-067) und „Einheit entfernen“ (nur leer). Eingabefelder erscheinen erst nach einem Klick. Unter 760 px steht die Einheit unter dem Baum.
- **Begründung:** Frage des Inhabers: „Das Bauen der Organisation ist etwas unübersichtlich. Gibt es hier modernere Alternativen?“ Die alte Seite zeigte alles als ein offenes Formular mit einem Feld „Neue Person“ pro Einheit, was ab einigen Dutzend Personen unübersichtlich wird (Z-4). Baum mit Detailansicht ist das gängige Muster in HR- und Admin-Software und skaliert auf 500 Personen.
- **Folgen:** Umhängen nur innerhalb derselben Stufe, damit Einheiten nicht die Stufe wechseln; Stufen oben einfügen fehlt weiterhin (S-002). Statt eines Reiters „Personen“ (D-071) findet die Suche jede Person. Mit Microsoft 365 als Ablage könnten Einheiten später aus Teams- oder M365-Gruppen kommen und Personen aus dem Verzeichnis gewählt werden; dafür bräuchte eine Person eine Microsoft-ID. Ändert sich der Aufbau während einer Runde, gilt S-003.

### D-073 · Anmeldung nur mit dem Firmenkonto, Personen aus dem Verzeichnis

- **Entscheidung:** In der Teams-App melden sich alle mit ihrem Microsoft-Firmenkonto an (Entra ID, in Teams per Single Sign-on, im Browser per OpenID Connect). Das Sekretariat wählt die Personen der Organisationsstruktur aus dem Microsoft-Verzeichnis der Firma; erkannt werden sie an ihrer Microsoft-ID. Keine Gastkonten für Externe und kein E-Mail-Link.
- **Begründung:** Entscheid des Inhabers. Ohne eigenen Server (D-068) gibt es keinen E-Mail-Link; Firmenkonten braucht es ohnehin für den Zugriff auf die Container.
- **Folgen:** Personen im Modell tragen ihre Microsoft-ID, Einheiten und Personen kommen aus Gruppen (D-077). Externe wie Verwaltungsrat oder Berater können vorerst nicht mitmachen; Gastkonten lassen sich später ohne Umbau ergänzen. „Ansehen als“ gibt es nur in der Demo (D-006).

### D-074 · Personen und Einheiten aus Excel importieren

- **Entscheidung:** Die Verwaltung hat einen Reiter **„Import“**. Man kopiert Zeilen samt Überschriften aus Excel und fügt sie ein (Tabulator), oder wählt eine CSV-Datei (Semikolon oder Komma). Erkannt werden „Name“ (oder „Vorname“ und „Nachname“), eine Spalte je Stufe mit dem Namen der Stufe (z. B. „Abteilung“, „Team“) und optional „Rolle“ („Leitung“, auch Leiterin, Teamleiter, Chef; „Sekretariat“, nicht in Stabsstellen; sonst Mitglied); andere Spalten werden ignoriert. Die Person gehört zur tiefsten ausgefüllten Einheit. Fehlende Einheiten werden angelegt, Einheiten und Personen über den Namen gefunden (ohne Gross- und Kleinschreibung); eine bestehende Person wird verschoben und bekommt die Rolle aus der Tabelle. Bevor etwas passiert, zeigt eine Vorschau, wie viele Einheiten und Personen neu sind und welche Personen sich ändern, und welche Zeilen übersprungen werden (kein Name, leere Stufe dazwischen). „Übernehmen“ wendet alles an und wechselt zum Aufbau. „Aktuellen Aufbau als CSV“ lädt dieselbe Tabelle herunter, zum Bearbeiten in Excel und wieder Importieren.
- **Begründung:** Wahl des Inhabers („Dazu Import aus Excel/Liste“): Firmen mit 30 bis 500 Personen haben ihre Liste schon in Excel oder im HR-System; der Aufbau soll in unter 15 Minuten stehen (Z-4).
- **Folgen:** Personen werden nur angelegt oder geändert, nie entfernt; Stabsstellen legt der Import nicht an. Excel-Dateien (.xlsx) direkt gehen nicht, nur Kopieren und Einfügen oder CSV (S-022). Personen mit gleichem Namen lassen sich nicht unterscheiden; mit einer Microsoft-ID pro Person (D-072) würde das später über die ID laufen.

### D-075 · Sekretariat in jeder Einheit, als Assistenz der Leitung

- **Entscheidung:** Jede Einheit ausser Stabsstellen (D-067) kann ein Sekretariat haben, nicht nur die oberste. Es unterstützt die Leitung seiner Einheit: Es startet Runden für die eigene Einheit und darunter, wenn „Sekretariate“ unter „Runden starten“ angekreuzt ist (D-042, D-043), verwaltet diese Runden und sieht ihren Stand, passt die Fristen der Einheiten direkt darunter und der eigenen Mitglieder an (D-046), stellt Rückfragen zu Punkten aus Einheiten darunter (D-018) und gibt eine Verteilrunde, die bei seiner Einheit beginnt, weiter oder öffnet sie wieder (D-059). In der Sammelrunde trägt es wie ein Mitglied bei; Auswählen und Weitergeben an die Stufe darüber bleibt bei der Leitung. Die Verwaltung bleibt bei allen Personen der obersten Einheit (D-011). Wer in eine Stabsstelle wechselt, verliert die Rolle. In der Verwaltung ist es die dritte Wahl im Dropdown „Rolle“ (Mitglied, Leitung, Sekretariat); eine Person ist entweder Leitung oder Sekretariat, nicht beides.
- **Begründung:** Vorgabe des Inhabers: „Sekretariat sollte nicht nur bei GL möglich sein“; gewählt „Assistenz der Leitung“: was nach oben weitergeht, entscheidet weiterhin die Leitung (Z-1, Z-2). Dropdown statt Kästchen ebenfalls vom Inhaber gewählt („Ja, ins Dropdown“).
- **Folgen:** Die Demo-Firma hat weiterhin nur das Sekretariat der GL; ein Sekretariat weiter unten setzt man in der Verwaltung. Im Import gilt „Sekretariat“ in jeder Einheit ausser Stabsstellen (D-074).

### D-076 · Teams-App aus demselben Build, Anmeldung per MSAL ohne Server

- **Entscheidung:** Website und Teams-App sind ein Build („Zwei Wege, ein Code“, D-068). Die Adresse wählt den Modus: ohne Zusatz die Demo (D-006), `?host=teams` die Teams-App (so steht es im Teams-Manifest `teams/manifest.json`), `?m365` die Anmeldung mit dem Firmenkonto im Browser. Der Teil für Microsoft 365 (`src/m365/`) wird nur in diesen Modi geladen. Angemeldet wird mit MSAL.js: in Teams per Nested App Authentication (Single Sign-on ohne eigenen Server), im Browser per Popup mit der Rücksprungseite `redirect.html`. Eine App-Registrierung für alle Firmen (Authority `organizations`, nur Firmenkonten, D-073), delegierte Berechtigungen, vorerst nur `User.Read`. Für den Prototyp läuft die Teams-App von GitHub Pages; `npm run teams` packt das Manifest für den Upload in Teams. In Teams fehlen Logo und Name im Kopf der App, weil Teams sie schon darüber zeigt.
- **Begründung:** Plan aus der [Variante M365](betriebskonzept-m365.md). Nested App Authentication braucht keinen Server für den Token-Tausch (sonst wäre ein Dienst mit Zugriff auf Inhalte nötig, Risiko 2). Mehrmandantenfähig von Anfang an, damit später der zweite Test-Tenant und Kundenfirmen dieselbe Registrierung nutzen.
- **Folgen:** Die Client-ID der Registrierung „Infotrain (Test)“ im Test-Tenant steht in `src/m365/config.ts`; ist sie leer, zeigt die App „noch nicht eingerichtet“. In Entra braucht es die SPA-Rücksprungadressen `https://tminder.github.io/infotrain/redirect.html`, `http://localhost:5173/redirect.html` und `brk-multihub://tminder.github.io`. Die Content-Security-Policy erlaubt `login.microsoftonline.com` und `graph.microsoft.com` (D-002). Die echte Anmeldung testen die Oberflächen-Tests nicht, nur den Modus (S-023). Hosting für den Betrieb: S-024.

### D-077 · Teams-App: Einheiten aus Microsoft-365-Gruppen (Rückfall)

- **Entscheidung:** Für Firmen, die das Feld „Vorgesetzte/r“ in Entra nicht pflegen (sonst D-080), ist in der Teams-App jede Einheit eine Microsoft-365-Gruppe (jedes Team ist eine). In der Verwaltung ersetzt der Reiter „Aufbau“ die Gruppen: Beim ersten Start wählt jemand die Gruppe der obersten Einheit, danach hängt die Verwaltung Gruppen im Baum an oder entfernt sie und markiert Stabsstellen und Sekretariat. Besitzer der Gruppe sind Leitung, die übrigen Mitglieder Mitglieder. Ist eine Person in mehreren Gruppen, steht sie bei der obersten Gruppe, die sie leitet, sonst bei der tiefsten; die Verwaltung zeigt das als Hinweis. Eine Änderung am Aufbau (Gruppen oder Vorgesetzte, D-080), nach der die Person, die sie macht, nicht mehr in der obersten Einheit wäre, übernimmt die App nicht und erklärt warum (`locksOut`), weil sie sich sonst aus der Verwaltung aussperrt (D-011; im Test-Tenant passiert, als die Leitung eine Gruppe anhängte, die sie ebenfalls besitzt). Die Stufe ergibt sich aus der Tiefe im Baum; fehlende Stufen heissen „Stufe N“ und lassen sich umbenennen. Personen tragen ihre Microsoft-ID (D-073). „Aus Gruppen aktualisieren“ liest alle Gruppen in gebündelten Graph-Aufrufen neu (D-069). Danach läuft dieselbe App wie in der Demo, mit der angemeldeten Person statt „Ansehen als“. Berechtigungen: `GroupMember.Read.All` und `User.ReadBasic.All` für Namen und Anmeldenamen der Mitglieder (beide delegiert, Zustimmung eines Admins). Logik in `syncFromGroups` (`src/lib/structure.ts`).
- **Begründung:** Vorschlag aus F-037, vom Inhaber bestätigt („alles umsetzen“). Personen und Leitungen pflegt die Firma ohnehin in Teams; Abtippen veraltet schnell. Gruppen lassen sich später direkt als Mitglieder der Container eintragen (Risiko 3 in der [Variante M365](betriebskonzept-m365.md)).
- **Folgen:** Personen und Leitungen ändert man in Teams oder im Admin Center, nicht in Infotrain. Wer Besitzer einer Gruppe ist, aber nicht leitet (z. B. die IT), erscheint als Leitung und muss in Teams angepasst werden. Personen in mehreren Einheiten gehen weiterhin nicht (F-008). Teams sind oft Projekte oder Themen statt Abteilungen; darum bildet Infotrain die Einheiten bevorzugt aus den Vorgesetzten (D-080), Gruppen bleiben der Rückfall. Bis zur Ablage in SharePoint Embedded liegen die Daten nur im Browser (S-025).

### D-078 · Teams-App: Ablage in SharePoint Embedded, jede Einheit schreibt nur in ihren Container

- **Entscheidung:** Ein Container „Infotrain Organisation“ mit `org.json` (Struktur) und `container.json` (Einheit → Container) und ein Container pro Einheit. Mitglied eines Einheits-Containers sind nur die Personen der Einheit; den Container der Organisation lesen alle, die Verwaltung schreibt. Jede Einheit schreibt nur in ihren eigenen Container: `eigen.json` mit ihrer Station und je Einheit darüber und darunter eine Datei `an-<Einheit>.json`, die per Freigabe einzelner Dateien nur deren Personen lesen (vertrauliche Punkte in `an-<Einheit>-leitung.json` nur deren Leitungen). An alle Einheiten darüber und darunter gehen Kopf und Stand der Runde ohne Punkte; an die Einheit darüber die weitergegebenen Punkte mit ihrer Herkunft (für den Bericht); an die Einheiten darunter die gesetzten Fristen und in der Verteilrunde die weitergegebenen Punkte. Rückfragen gehen als eigener Teil der Dateien an alle Einheiten darüber und darunter, bei denen der Punkt angekommen ist (jede Einheit meldet dazu, welche Punkte bei ihr sind) und an alle, die im Verlauf mitschreiben. Jede Einheit schreibt nur, was ihre eigenen Personen beigetragen haben: die Rückfrage selbst, Beiträge, „gesehen“, „erledigt“ (mit Zeitpunkt, die späteste Angabe gilt) und das Weitergeben nach oben. Die App setzt den Stand einer Person aus `eigen.json` ihrer Einheit und den Dateien an ihre Einheit zusammen (`publish` und `assemble` in `src/lib/partition.ts`); `flow.ts` bleibt bis auf den Zeitpunkt von „erledigt“ unverändert. Container anlegen und Mitgliedschaften setzen macht das Skript `scripts/spe-setup.mjs`, das ein Admin der Firma auf dem eigenen Computer ausführt. Eingetragen ist der Test-Container-Typ „Infotrain Test“ des Test-Tenants (S-025); ohne Container-Typ speichert die Teams-App im Browser.
- **Begründung:** Vorgabe aus D-068 und D-030: Microsoft soll durchsetzen, wer was sieht, nicht die App. Vom Inhaber bestätigt („alles umsetzen“, strenge Variante empfohlen). Schreibt jede Einheit nur in den eigenen Container, braucht niemand Schreibrechte bei anderen Einheiten und kann dort nichts lesen. Container anlegen geht nur mit einem vertraulichen Client; ein Dienst von Infotrain dafür würde Risiko 2 der [Variante M365](betriebskonzept-m365.md) schaffen.
- **Folgen:** Was andere Einheiten schicken, ist so aktuell wie ihr letztes Speichern; Herkunft über zwei Stufen kommt über die Einheit dazwischen. Die App lädt beim Start und beim Zurückkehren neu, nie laufend (D-069). Ein Öffnen kostet rund 3 gebündelte Graph-Aufrufe, ein Speichern einen pro geänderter Datei. Eine Rückfrage der GL kommt direkt bei der Person an, die den Punkt geschrieben hat, und deren Antwort direkt bei der GL; Einheiten dazwischen müssen dafür nichts speichern. Eine neue Fassung nach Rückfrage (D-028) gilt auch für die Kopien weiter oben. In der Verteilrunde sehen den Verlauf nur die Einheiten auf dem Weg zur GL (S-030). Rücknahme von Freigaben (S-027) und gleichzeitiges Schreiben (S-028) sind noch offen. Kommt eine Einheit dazu oder wechseln Personen, muss das Skript erneut laufen. Wie Kundenfirmen ohne eigenen Admin mit Node einrichten: F-038.

### D-079 · Nächtlicher Test der echten Anmeldung im Test-Tenant

- **Entscheidung:** Der Workflow „Anmeldung im Test-Tenant“ (`.github/workflows/anmeldung.yml`) meldet jede Nacht und auf Knopfdruck die Testkonten echt bei Microsoft an, gegen die veröffentlichte App (`e2e-live/`, `playwright.live.config.ts`). Er prüft, dass die Anmeldung klappt und die App danach die Firma aus Microsoft 365 lädt, und ändert nichts. Anmeldenamen und Passwörter stehen nur im GitHub-Secret `M365_TEST_ACCOUNTS` (eine Zeile pro Konto: „anmeldename passwort“), werden in der Ausgabe verborgen, und der Workflow speichert keine Bilder oder Spuren.
- **Begründung:** Vom Inhaber gewählt: Das Testen von Hand mit allen Testpersonen ist zu aufwändig. Die Abläufe prüfen die Oberflächen-Tests mit nachgebautem SharePoint; von Hand bliebe nur die Anmeldung, und die lässt sich automatisch prüfen (S-023).
- **Folgen:** Die Testkonten im Test-Tenant brauchen eine Anmeldung ohne Zwei-Faktor (Sicherheitsstandards aus, Registrierungskampagne aus oder ohne die Testkonten). Ändert Microsoft das Anmeldefenster, muss der Test nachgezogen werden. Das Repository ist öffentlich: Testtitel und Ausgabe nennen keine Konten.

### D-080 · Teams-App: Einheiten aus den Vorgesetzten in Entra

- **Entscheidung:** Die Teams-App bildet die Einheiten bevorzugt aus dem Feld „Vorgesetzte/r“ in Entra: Unter der obersten Leitung leitet jede Person mit Unterstellten eine Einheit; ihre direkt Unterstellten ohne eigene Unterstellte sind Mitglieder, die übrigen leiten Einheiten darunter. Der Name kommt aus dem Feld „Abteilung“ der Leitung, sonst „Team <Leitung>“; gibt es einen Namen mehrfach, steht die Leitung dahinter. Die oberste Leitung ist, wer heute die oberste Einheit leitet, sonst die Person ohne Vorgesetzte mit den meisten Personen darunter (wählbar, wenn es mehrere gibt). Personen ausserhalb dieses Baums (Admins, Gäste, deaktivierte Konten) gehören zu keiner Einheit. Beim Einrichten und in der Verwaltung erscheint der Vorschlag von selbst, sobald die Berechtigung erteilt ist und mindestens zwei Einheiten entstehen; sonst gibt es den Knopf „Einheiten aus Vorgesetzten vorschlagen“, der beim ersten Mal die Berechtigung einholt. Im Vorschlag hakt die Verwaltung ab, was keine eigene Einheit sein soll (deren Personen gehören dann zur Einheit darüber, Einheiten darunter rücken hinauf), und übernimmt oder verwirft; „Übernehmen“ ersetzt die bisherigen Einheiten, auch solche aus Gruppen. Danach zeigt „Aufbau“ den Baum mit „Mit Einheit darüber zusammenlegen“, „Wieder eigene Einheit“, Stabsstellen, Sekretariat und „Aus Entra aktualisieren“; Stabsstellen, Sekretariat, Stufennamen und Fristen bleiben beim Aktualisieren erhalten. Die Einheit trägt die ID `m-<Microsoft-ID der Leitung>`, zusammengelegte Leitungen stehen in `org.merged`. Wer übernimmt, muss danach zur obersten Einheit gehören, sonst sperrt die App „Übernehmen“. Berechtigung: `User.Read.All` (delegiert, Zustimmung eines Admins), weil Graph Vorgesetzte und Abteilung anderer Personen nur damit liefert; die App verlangt sie getrennt von der Anmeldung (`MANAGER_SCOPES` in `src/m365/config.ts`). Logik in `managerUnits` (`src/lib/structure.ts`), Oberfläche in `src/m365/ManagersTab.tsx`; danach dieselbe Verarbeitung wie bei Gruppen (`syncFromGroups`).
- **Begründung:** Vom Inhaber gewählt: zuerst als Vorschlag für die Rangordnung der Gruppen, dann „falls Vorgesetzte definiert sind, automatisch als Basis für den Vorschlag, aber mit der Möglichkeit anzupassen oder zu verwerfen“, schliesslich „Einheiten direkt aus den Vorgesetzten bilden“ (ja), weil Teams als Einheiten schlecht passen: Im Test-Tenant waren die meisten Gruppen Firmen-, Projekt- oder Systemgruppen. Das Ergebnis entspricht dem Organigramm und aktualisiert sich mit Entra.
- **Folgen:** Funktioniert nur, wenn die Firma die Vorgesetzten pflegt; sonst Gruppen (D-077). In der App-Registrierung muss `User.Read.All` (delegiert) eingetragen und von einem Admin bestätigt sein. `User.Read.All` erlaubt das Lesen der vollständigen Profile aller Personen; Infotrain liest davon Name, Anmeldename, Abteilung, aktiv oder nicht und die ID der oder des Vorgesetzten. Ein Vorschlag oder ein Aktualisieren liest alle Personen in Seiten zu 100 (Verzeichnisaufrufe kosten nichts, D-069). Wechselt die Leitung einer Einheit, entsteht eine neue Einheit mit neuem Container (S-032). Das Einrichtungsskript (`scripts/spe-setup.mjs`) arbeitet wie bisher mit den Einheiten und Anmeldenamen aus `org.json` und muss nach Änderungen erneut laufen (D-078).

### D-081 · Teams-App: Letzte Änderung am Aufbau zurückstellen

- **Entscheidung:** Jede Änderung am Aufbau aus Gruppen oder Vorgesetzten (anhängen, entfernen, übernehmen, zusammenlegen, aktualisieren) speichert den Stand davor mit Person und Zeitpunkt in `org.json` (`org.undo`, ein Schritt). Die Verwaltung zeigt „Letzte Änderung am Aufbau: …, von …“ mit „Zurückstellen“. Wer die Änderung gemacht hat, sieht 24 Stunden lang auch ohne Verwaltung über der App einen Hinweis mit „Zurückstellen“, falls sie oder er seither nicht mehr in der obersten Einheit ist. Stabsstellen und Sekretariat ändern sich ohne Schritt zurück. Logik in `withUndo`, `canUndo` und `undoStructure` (`src/lib/structure.ts`).
- **Begründung:** Vorschlag des Inhabers („warum nicht ein Zurückstellen hinzufügen?“), nachdem er sich im Test-Tenant mit einer Änderung aus der Verwaltung ausgesperrt hatte. Zusätzlich zur Sperre gegen solche Änderungen (D-077), damit auch andere Versehen schnell rückgängig gehen.
- **Folgen:** `org.json` enthält den Aufbau zweimal (kleine Datei). Zurückstellen ändert Runden nicht; Stationen von Einheiten, die dabei wegfallen oder dazukommen, verhalten sich wie bei S-003. Ältere Schritte gibt es nicht; die Historie bleibt nur in der Versionierung von SharePoint Embedded.
