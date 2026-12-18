# Variante: Daten im Microsoft 365 der Kunden

Stand: 2026-12-18

Gewählte Richtung (D-068, D-069). Prototyp und Abklärung mit einem Juristen stehen noch aus. Rückfallebene ist das [Betriebskonzept](betriebskonzept.md) mit eigenem Server. Anlass: Für eine Ein-Mann-Firma ist die Haftung als Betreiber eines Dienstes mit vertraulichen Firmendaten das grösste Problem. Die meisten Firmen der Zielgruppe (KMU in der Schweiz, 30–500 Mitarbeitende) arbeiten mit Microsoft 365 und Teams.

**Kurz:** Infotrain speichert selbst keine Firmendaten und betreibt keinen Server, der Inhalte sieht. Die Inhalte liegen in SharePoint Embedded im Microsoft 365 der Firma. Die App läuft im Browser und als Teams-App und greift mit dem Konto der angemeldeten Person darauf zu. `flow.ts` und `structure.ts` laufen weiterhin im Browser.

## Was sich gegenüber dem Betriebskonzept ändert

| Thema | Eigener Server (Betriebskonzept) | Daten im M365 der Kunden |
| --- | --- | --- |
| Wo die Inhalte liegen | Datenbank von Infotrain in der Schweiz | SharePoint Embedded im Tenant der Firma. Der Datenort folgt dem Tenant, bei Schweizer Firmen meist die Schweiz. |
| Rolle von Infotrain | Auftragsbearbeiter (revDSG Art. 9), Meldepflicht bei Vorfällen | Softwarelieferant. Infotrain hat keinen Zugriff auf Inhalte. Ob damit die Rolle als Auftragsbearbeiter ganz entfällt, muss ein Jurist bestätigen. |
| Was ein Einbruch bei Infotrain trifft | Die Inhalte aller Kunden | Den ausgelieferten Code und die Abo-Daten, keine Inhalte |
| Betrieb | Server, Datenbank, Backups an zwei Orten, E-Mail-Versand | Statische Web-App, dazu höchstens ein kleiner Dienst für Abo und Lizenzen |
| Backups | Infotrain | Microsoft und die Firma (Versionen, Papierkorb, Aufbewahrung im Tenant) |
| Anmeldung | Microsoft und E-Mail-Link | Nur Firmenkonto (Entra ID, in Teams mit Single Sign-on), Personen aus dem Verzeichnis (D-073) |
| Wer es nutzen kann | Jede Firma | Nur Firmen mit Microsoft 365 |
| Speicherkosten | Hosting und Datenbank, rund CHF 110–220 pro Monat | Nach Verbrauch bei Microsoft: Speicher USD 0.0067 pro GB und Tag (bei reinem Text vernachlässigbar), jeder Graph-Aufruf USD 0.0005. Die Aufrufe sind der Hauptposten, grob USD 5–20 pro Firma mit 80 Personen und Monat, je nach Bauweise. |

## Wie es funktioniert

- **Ablage:** Pro Einheit der Organisationsstruktur gibt es einen SharePoint-Embedded-Container. Die Organisationsstruktur liegt in einem eigenen Container, den nur die Personen der obersten Einheit bearbeiten können. Microsoft verschlüsselt die Daten im Ruhezustand, hält Versionen und einen Papierkorb. Die Container erscheinen nicht in SharePoint oder OneDrive, nur in Infotrain und in den Admin-Werkzeugen der Firma.
- **Aufteilung der Runde (D-078):** Eine Runde bleibt im Code ein Objekt mit allen Stationen (`Round`, `Station` in `src/lib/model.ts`). Gespeichert schreibt jede Einheit nur in ihren Container: `eigen.json` mit ihrer Station und je Einheit darüber und darunter eine Datei `an-<Einheit>.json`, die nur deren Personen lesen. Beim Öffnen setzt die App daraus den Zustand für `flow.ts` zusammen (`src/lib/partition.ts`).
- **Sichtbarkeit (D-011, D-030):** Den Container einer Einheit lesen nur ihre eigenen Personen. Vorgesetzte sehen Punkte nur, wenn sie bei ihnen ankommen, nicht was unterwegs weggelassen wurde. Für die Ansicht „Stand“ (offen oder erledigt, Frist, Anzahl Punkte) bekommt jede Einheit pro Runde eine kleine Statusdatei ohne Punkte, die per Freigabe einzelner Dateien für die Einheiten darüber lesbar ist. Microsoft setzt das durch, nicht die App. Ob die Freigabe einzelner Dateien dafür taugt, klärt der Prototyp. Ändert sich die Struktur, passt die App die Mitgliedschaften der Container mit dem Konto des Sekretariats an.
- **Weitergeben:** Gibt eine Leitung Punkte nach unten oder oben weiter, schreibt die App sie in die Datei an die Ziel-Einheit im eigenen Container und gibt diese Datei für deren Personen frei. Niemand braucht Schreibrechte bei einer anderen Einheit. Was weggelassen wird, landet nie in einer Datei, die die nächste Stufe sehen kann.
- **Berechtigungen:** Delegiertes `FileStorageContainer.Selected`, also immer im Namen der angemeldeten Person. Kein App-only-Zugriff ohne Person.
- **Mitteilungen:** Beim Start einer Runde und beim Weitergeben sendet die App die Mitteilung im Namen der handelnden Person in den Teams-Aktivitätsfeed. Erinnerungen an Fristen ohne eigenen Server: Beim Start einer Runde erzeugt die App einen Kalendereintrag mit Erinnerung. Ob das genügt, muss sich zeigen.
- **Abo:** Wie im Betriebskonzept, direkt per Rechnung oder über den Microsoft Marketplace. Dafür braucht es einen kleinen Dienst (Landing Page, Fulfillment-Webhooks). Er kennt nur Firma, Plan und Anzahl Lizenzen.
- **Einrichtung bei der Firma:** Ein Admin bestätigt die Berechtigungen und führt das Einrichtungsskript aus (`scripts/spe-setup.mjs`): Es registriert den Container-Typ und legt die Container an, denn das geht nur mit einem vertraulichen Client (F-038). Danach übernimmt die Verwaltung die Einheiten aus den Vorgesetzten in Entra (D-080) oder wählt Gruppen als Einheiten (D-077), und das Skript läuft ein zweites Mal für die Container der Einheiten.
- **Zwei Wege, ein Code:** Die Website ist vorerst nur die Demo mit der Muster AG (D-006): Daten im Browser, „Ansehen als“, automatische Löschung nach 7 Tagen ohne Besuch (D-070). Echte Firmendaten gibt es nur in der Teams-App mit Anmeldung und Containern. Die App erkennt beim Start, ob sie in Teams läuft (`@microsoft/teams-js`), und wählt die Speicherschicht. So entstehen beide parallel aus demselben Code, und die Demo bleibt ohne Server und ohne Haftung. Wer Teams nicht installiert hat, nutzt Teams im Browser.

## Laufende Kosten (Richtwerte)

| Posten | Bis zum Pilot | Mit 100 Firmen |
| --- | --- | --- |
| Test-Tenant | erster Monat gratis, danach eine Lizenz Business Basic, rund CHF 5–6 pro Monat. Testpersonen ohne Lizenz kosten nichts. | gleich |
| SharePoint Embedded | Test-Container-Typ gratis (30 Tage, 5 Container, nur eigener Tenant), sonst Rappenbeträge | Graph-Aufrufe rund USD 5–20 pro Firma mit 80 Personen und Monat, also USD 500–2'000. Das sind etwa 2–6 % des Umsatzes. Infotrain zahlt, im Preis enthalten (D-069). |
| Web-App (statisch) | gratis bis wenige Franken. GitHub Pages ist für kommerziellen Betrieb nicht erlaubt. | gleich |
| Dienst für Abo und Marketplace | – | serverlos, gratis bis rund CHF 20 pro Monat |
| Domain, Partnerkonto | Domain rund CHF 20–30 pro Jahr, Partnerkonto gratis | gleich |
| Unverändert | Berufshaftpflicht und Cyberversicherung, GmbH, Marketplace-Gebühr 3 % | gleich |

Fixe Kosten für die Technik rund CHF 10–40 pro Monat statt CHF 110–220 mit eigenem Server. Der Engpass bei vielen Kunden ist nicht Geld, sondern Support: Jede Einrichtung braucht einen Admin der Firma, und Infotrain sieht die Daten nicht. Eine gute Anleitung zur Einrichtung ist deshalb wichtiger als Sparen bei der Technik.

## Einnahmen

- **Abo pro Firma:** pro Person und Monat (F-010) oder einfacher in Stufen nach Grösse (z. B. bis 50, 100, 250, 500 Personen, fester Jahrespreis). Die App prüft beim Start bei einem kleinen Dienst, ob der Tenant ein aktives Abo hat. Der Dienst kennt nur Tenant, Plan und Ablaufdatum.
- **Einführungspaket (einmalig):** Einrichtung mit dem Admin, Organisationsstruktur abbilden, kurze Schulung der Leitungen, z. B. CHF 500–1'500. Bringt früh Geld und senkt den Support, kostet aber eigene Zeit.
- **Verkaufswege:** zuerst direkt per Rechnung, später Microsoft Marketplace (Kauf im Teams Admin Center, 3 % Gebühr) und IT-Partner mit 20–30 % Marge, die verkaufen und einrichten.
- **Grössenordnung:** Eine Firma mit 80 Personen zu CHF 4 bringt CHF 320 pro Monat. Nach Graph-Aufrufen und Marketplace bleiben rund 90 %. 10 Firmen ergeben rund CHF 35'000 pro Jahr, 100 Firmen rund CHF 350'000.
- **Vorschlag:** Stufenpreise und Einführungspaket, direkt verkauft. Pilotfirmen gratis gegen Referenz. Marketplace und IT-Partner ab 3–5 zahlenden Firmen.

## Kritische Prüfung

### Was dafür spricht

- **Haftung:** Infotrain hält keine Inhalte. Das grösste Risiko, ein Einbruch mit Daten aller Kunden, gibt es nicht.
- **Vertrauen:** „Die Daten verlassen Ihr Microsoft 365 nie“ ist für KMU leicht verständlich. Der Datenschutz der Firma deckt Infotrain mit ab (Microsoft-Vertrag, Audit-Log, Aufbewahrung, eDiscovery).
- **Betrieb:** Kein Datenbankserver, keine eigenen Backups, kein E-Mail-Versand, keine nächtlichen Störungen.
- **Passt zum Markt:** Die meisten Firmen der Zielgruppe haben Microsoft 365 und Teams. Die Teams-App gehört ohnehin zum Konzept.
- **Wiederverwendung:** `flow.ts` und `structure.ts` laufen unverändert im Browser. Es braucht keinen Nachbau auf einem Server.

### Schwachstellen und Risiken

1. **Regeln gelten nur in der App, nicht in den Daten.** Microsoft setzt durch, wer einen Container lesen oder schreiben darf, aber nicht die Regeln aus `flow.ts` (wer weitergeben darf, Fristen, sichtbares Bearbeiten). Wer Schreibrechte auf einen Container hat, kann dessen Dateien mit dem eigenen Token auch an der App vorbei ändern. Gegenmittel: Versionen und Audit-Log machen Änderungen nachvollziehbar, verhindern sie aber nicht. Innerhalb einer Firma ist das vermutlich tragbar. Es muss aber offen kommuniziert werden und schwächt Z-2 („der Weg ist nachvollziehbar“).
2. **Kein Server mit App-only-Zugriff, sonst ist der Vorteil weg.** Ein Dienst von Infotrain, der ohne Person auf die Container zugreift, sieht die Inhalte aller Kunden. Infotrain wäre wieder Auftragsbearbeiter, und dieser Dienst wäre ein lohnenderes Angriffsziel als eine eigene Datenbank. Das schliesst serverseitige Prüfungen, automatische Fristen-Jobs und das automatische Weitergeben bei verpasster Frist (F-006) aus.
3. **Berechtigungen pro Einheit synchron halten.** Bei jeder Änderung der Organisationsstruktur müssen die Mitgliedschaften vieler Container angepasst werden. Geht das schief, sieht jemand zu viel oder zu wenig. Das ist der heikelste Teil der Umsetzung und braucht gründliche Tests. Einfacher würde es, wenn die Container-Rechte an einer Gruppe hingen; Einheiten kommen aber bevorzugt aus den Vorgesetzten (D-080), Gruppen nur als Rückfall (D-077).
4. **Kein Datenbank-Verhalten.** JSON-Dateien statt Tabellen: keine Transaktionen über mehrere Container hinweg. Gleichzeitige Änderungen müssen über ETags abgefangen werden. Weitergeben in mehrere Container ist nicht atomar und kann halb ausgeführt stehen bleiben. Abfragen über viele Runden (Archiv, F-033) werden langsam.
5. **Hürde bei der Einrichtung.** Ein Global- oder SharePoint-Embedded-Admin muss zustimmen und registrieren. Viele KMU haben dafür einen externen IT-Partner. Das verlängert den Verkauf und braucht eine gute Anleitung.
6. **Abhängigkeit von Microsoft.** SharePoint Embedded ist jung. Preise, APIs und Bedingungen kann Microsoft ändern. Das Abrechnungsmodell (Infotrain zahlt oder die Firma zahlt über ein eigenes Azure-Abo) lässt sich nach dem Anlegen des Container-Typs nicht mehr ändern. Für KMU ist ein eigenes Azure-Abo eine zusätzliche Hürde, also zahlt eher Infotrain und verrechnet weiter.
7. **Kosten pro Aufruf.** Jeder Graph-Aufruf kostet USD 0.0005. Ständiges Nachladen (Polling) oder viele kleine Dateien treiben die Kosten hoch. Die Ablage muss deshalb so gebaut werden, dass beim Öffnen wenige Aufrufe nötig sind (eine Datei pro Runde und Einheit, Delta-Abfragen, Zwischenspeicher im Browser).
8. **Erinnerungen ohne Server sind schwach.** „Frist morgen“ lässt sich ohne Dienst nur über Kalendereinträge oder beim nächsten Öffnen der App lösen. E-Mail-Erinnerungen fallen weg oder laufen über das Postfach der handelnden Person.
9. **Support ohne Einblick.** Infotrain sieht die Daten nicht. Fehler lassen sich nur mit Bildschirmfreigabe oder Exporten der Firma nachvollziehen.
10. **Firmen ohne Microsoft 365 fallen weg.** Dazu gehören gerade Firmen, die die Microsoft-Cloud aus Vertraulichkeitsgründen meiden. Für sie bliebe später eine selbst gehostete Version.
11. **Restliche Haftung bleibt.** Ein Fehler in der App, der einen vertraulichen Punkt an die falsche Stufe gibt, bleibt Infotrains Haftung als Softwarelieferant. GmbH statt Einzelfirma (F-031), eine Haftungsobergrenze in den AGB und eine Berufshaftpflicht braucht es weiterhin.

### Was vor dem Entscheid geprüft werden muss

| Was | Wie | Aufwand |
| --- | --- | --- |
| Rolle von Infotrain ohne Zugriff auf Inhalte (Auftragsbearbeiter oder nicht) und nötige Verträge | Kurze Abklärung mit einem Juristen, Teil der Rechtstexte | im Budget der Rechtstexte |
| SharePoint Embedded in einem Test-Tenant: Container-Typ registrieren, ein Container pro Einheit, Mitgliedschaften setzen, Lesen und Schreiben aus der Teams-App mit delegiertem Token | Technischer Prototyp | 3–5 Tage |
| Datenort: Liegen Container eines Schweizer Tenants in der Schweiz? | Microsoft-Dokumentation zum Datenort, Test-Tenant | im Prototyp |
| Kosten pro Firma (Speicher, Graph-Aufrufe) bei einer typischen Firma mit 80 Personen | Hochrechnung aus dem Prototyp | im Prototyp |
| Ist Risiko 1 für Kunden akzeptabel? | In den 2–3 Gesprächen mit GL-Leuten (Etappe 0) fragen | – |

## Vorgehen und Test

1. **Testumgebung (Inhaber):** Eigener Test-Tenant, nicht das produktive M365. Die Sandbox im Microsoft 365 Developer Program gibt es nur noch mit Visual-Studio-Abo oder als Partner, darum eine Testversion von Business Basic oder Standard. Die Personen der Demo-Firma als Benutzer ohne Lizenz anlegen. App-Registrierung in Entra und Container-Typ anlegen. Für mehr als 5 Einheiten ein Azure-Abo nach Verbrauch. Später ein zweiter Test-Tenant als „Kundenfirma“, um die Einrichtung durch einen fremden Admin durchzuspielen.
2. **Prototyp (3–5 Tage):** Speicherschicht in der App (lokal für die Demo, SharePoint Embedded für echte Daten), `flow.ts` unverändert. Ein Container pro Einheit, Anmeldung mit Microsoft, Weitergeben als Kopie. Als Teams-App, die der Inhaber im Test-Tenant selbst hochlädt. Die Speicherschicht lässt sich ohne Tenant gegen einen nachgebauten Graph-Speicher entwickeln und testen. Reihenfolge: zuerst Grundgerüst mit Anmeldung (D-076), dann Einheiten aus Teams-Gruppen (D-077), dann Ablage in Containern (D-078), zuletzt Rückfragen über Einheiten hinweg.
3. **Testen:** Statt „Ansehen als“ echt als verschiedene Personen anmelden (Browser-Profile oder private Fenster) und eine Sammelrunde ganz durchspielen. Gezielt prüfen: Sieht ein Mitglied nichts aus der Nachbareinheit, auch nicht direkt über Graph? Was passiert beim Verschieben einer Person? Wie aufwendig ist die Einrichtung im zweiten Tenant? Wie viele Graph-Aufrufe braucht das Öffnen der App?
4. **Parallel:** In den Gesprächen mit GL-Leuten fragen, wie sie das heute lösen, ob „Daten bleiben in Ihrem M365“ überzeugt und ob Risiko 1 tragbar ist. Abklärung mit einem Juristen.

### Grobe Etappen

| Etappe | Inhalt | Aufwand (Schätzung, ungeprüft) |
| --- | --- | --- |
| 0 · Klären | Gespräche mit GL-Leuten, Abklärung mit Jurist, Prototyp SharePoint Embedded | 5–8 Tage |
| 1 · Pilot in Teams, Demo-Website parallel | Speicherschicht auf Container, Berechtigungen pro Einheit, Anmeldung mit Microsoft, Teams-Tab, Mitteilungen, Kalender-Erinnerungen, Export. Parallel: Website als Demo mit automatischer Löschung, Startseite, Datenschutzerklärung (F-004, D-070). | 25–40 Tage |
| 2 · Verkauf | Abo direkt, später Marketplace mit Landing Page und Fulfillment | 7–12 Tage |

## Empfehlung

Die Richtung lohnt sich, weil sie das Haftungsproblem an der Wurzel löst und zum Markt passt. Zwei Bedingungen gehören dazu: Infotrain betreibt nie einen Dienst mit Zugriff auf Inhalte (Risiko 2), und die Kunden wissen, dass die Regeln in der App gelten und Änderungen über Versionen nachvollziehbar sind (Risiko 1). Vor dem Entscheid zuerst den Prototyp und die Abklärung mit dem Juristen machen. Scheitert der Prototyp, gilt das Betriebskonzept mit eigenem Server als Rückfallebene.

## Quellen

- [SharePoint Embedded: Authentifizierung und Berechtigungen](https://learn.microsoft.com/en-us/sharepoint/dev/embedded/concepts/app-concepts/auth)
- [SharePoint Embedded: Preise](https://adoption.microsoft.com/sharepoint/embedded)
- [SharePoint Embedded: Abrechnung](https://learn.microsoft.com/en-us/sharepoint/dev/embedded/concepts/admin-exp/billing/billing)
- [SharePoint Embedded: Leitfaden für Softwarefirmen](https://techcommunity.microsoft.com/t5/marketplace-blog/sharepoint-embedded-guide-for-software-companies-use-cases-make/ba-p/4469879)
- [Microsoft 365 Developer Program: wer eine Sandbox bekommt](https://learn.microsoft.com/en-us/answers/questions/5767482/unable-to-qualify-for-microsoft-365-developer-prog)
- [SharePoint Embedded: Container-Typen und Testvariante](https://learn.microsoft.com/en-us/sharepoint/dev/embedded/concepts/app-concepts/containertypes)
- [Secure by design: keep your data in your tenant with SharePoint Embedded](https://devblogs.microsoft.com/microsoft365dev/secure-by-design-keep-your-data-in-your-tenant-with-sharepoint-embedded/)
