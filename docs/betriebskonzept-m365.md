# Variante: Daten im Microsoft 365 der Kunden

Stand: 2026-12-14

Eine Richtung, noch nicht entschieden (F-034). Sie ist eine Alternative zum [Betriebskonzept](betriebskonzept.md) mit eigenem Server. Anlass: Für eine Ein-Mann-Firma ist die Haftung als Betreiber eines Dienstes mit vertraulichen Firmendaten das grösste Problem. Die meisten Firmen der Zielgruppe (KMU in der Schweiz, 30–500 Mitarbeitende) arbeiten mit Microsoft 365 und Teams.

**Kurz:** Infotrain speichert selbst keine Firmendaten und betreibt keinen Server, der Inhalte sieht. Die Inhalte liegen in SharePoint Embedded im Microsoft 365 der Firma. Die App läuft im Browser und als Teams-App und greift mit dem Konto der angemeldeten Person darauf zu. `flow.ts` und `structure.ts` laufen weiterhin im Browser.

## Was sich gegenüber dem Betriebskonzept ändert

| Thema | Eigener Server (Betriebskonzept) | Daten im M365 der Kunden |
| --- | --- | --- |
| Wo die Inhalte liegen | Datenbank von Infotrain in der Schweiz | SharePoint Embedded im Tenant der Firma. Der Datenort folgt dem Tenant, bei Schweizer Firmen meist die Schweiz. |
| Rolle von Infotrain | Auftragsbearbeiter (revDSG Art. 9), Meldepflicht bei Vorfällen | Softwarelieferant. Infotrain hat keinen Zugriff auf Inhalte. Ob damit die Rolle als Auftragsbearbeiter ganz entfällt, muss ein Jurist bestätigen. |
| Was ein Einbruch bei Infotrain trifft | Die Inhalte aller Kunden | Den ausgelieferten Code und die Abo-Daten, keine Inhalte |
| Betrieb | Server, Datenbank, Backups an zwei Orten, E-Mail-Versand | Statische Web-App, dazu höchstens ein kleiner Dienst für Abo und Lizenzen |
| Backups | Infotrain | Microsoft und die Firma (Versionen, Papierkorb, Aufbewahrung im Tenant) |
| Anmeldung | Microsoft und E-Mail-Link | Nur Microsoft (Entra ID, in Teams mit Single Sign-on) |
| Wer es nutzen kann | Jede Firma | Nur Firmen mit Microsoft 365 |
| Speicherkosten | Hosting und Datenbank, rund CHF 110–220 pro Monat | Nach Verbrauch bei Microsoft: Speicher USD 0.0067 pro GB und Tag (bei reinem Text vernachlässigbar), jeder Graph-Aufruf USD 0.0005. Die Aufrufe sind der Hauptposten, grob USD 5–20 pro Firma mit 80 Personen und Monat, je nach Bauweise. |

## Wie es funktioniert

- **Ablage:** Pro Einheit der Organisationsstruktur gibt es einen SharePoint-Embedded-Container. Runden, Stationen, Punkte und Rückfragen liegen dort als JSON-Dateien. Die Organisationsstruktur liegt in einem eigenen Container, den nur Sekretariat und GL-Leitung bearbeiten können.
- **Sichtbarkeit (D-011, D-013):** Lesen darf einen Container, wer zur Einheit oder zu einer Einheit darüber gehört. Microsoft setzt das durch, nicht die App. Ändert sich die Struktur, passt die App die Mitgliedschaften der Container mit dem Konto des Sekretariats an.
- **Weitergeben:** Gibt eine Leitung Punkte nach unten oder oben weiter, schreibt die App eine Kopie in den Container der Ziel-Einheit. Was weggelassen wird, landet nie in einem Container, den die nächste Stufe sehen kann.
- **Berechtigungen:** Delegiertes `FileStorageContainer.Selected`, also immer im Namen der angemeldeten Person. Kein App-only-Zugriff ohne Person.
- **Mitteilungen:** Beim Start einer Runde und beim Weitergeben sendet die App die Mitteilung im Namen der handelnden Person in den Teams-Aktivitätsfeed. Erinnerungen an Fristen ohne eigenen Server: Beim Start einer Runde erzeugt die App einen Kalendereintrag mit Erinnerung. Ob das genügt, muss sich zeigen.
- **Abo:** Wie im Betriebskonzept, direkt per Rechnung oder über den Microsoft Marketplace. Dafür braucht es einen kleinen Dienst (Landing Page, Fulfillment-Webhooks). Er kennt nur Firma, Plan und Anzahl Lizenzen.
- **Einrichtung bei der Firma:** Ein Admin bestätigt die Berechtigungen und registriert den Container-Typ von Infotrain im Tenant. Danach legt das Sekretariat die Organisationsstruktur an.
- **Demo:** Bleibt lokal im Browser (D-006).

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
3. **Berechtigungen pro Einheit synchron halten.** Bei jeder Änderung der Organisationsstruktur müssen die Mitgliedschaften vieler Container angepasst werden. Geht das schief, sieht jemand zu viel oder zu wenig. Das ist der heikelste Teil der Umsetzung und braucht gründliche Tests.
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
| Ist Regel 1 für Kunden akzeptabel? | In den 2–3 Gesprächen mit GL-Leuten (Etappe 0) fragen | – |

## Grobe Etappen

| Etappe | Inhalt | Aufwand (Schätzung, ungeprüft) |
| --- | --- | --- |
| 0 · Klären | Gespräche mit GL-Leuten, Abklärung mit Jurist, Prototyp SharePoint Embedded | 5–8 Tage |
| 1 · Pilot in Teams und im Browser | Speicherschicht auf Container, Berechtigungen pro Einheit, Anmeldung mit Microsoft, Teams-Tab, Mitteilungen, Kalender-Erinnerungen, Export | 25–40 Tage |
| 2 · Verkauf | Abo direkt, später Marketplace mit Landing Page und Fulfillment | 7–12 Tage |

## Empfehlung

Die Richtung lohnt sich, weil sie das Haftungsproblem an der Wurzel löst und zum Markt passt. Zwei Bedingungen gehören dazu: Infotrain betreibt nie einen Dienst mit Zugriff auf Inhalte (Risiko 2), und die Kunden wissen, dass die Regeln in der App gelten und Änderungen über Versionen nachvollziehbar sind (Risiko 1). Vor dem Entscheid zuerst den Prototyp und die Abklärung mit dem Juristen machen. Erst danach F-030 und F-028 aus dem Betriebskonzept weiterverfolgen oder fallen lassen.

## Quellen

- [SharePoint Embedded: Authentifizierung und Berechtigungen](https://learn.microsoft.com/en-us/sharepoint/dev/embedded/concepts/app-concepts/auth)
- [SharePoint Embedded: Preise](https://adoption.microsoft.com/sharepoint/embedded)
- [SharePoint Embedded: Abrechnung](https://learn.microsoft.com/en-us/sharepoint/dev/embedded/concepts/admin-exp/billing/billing)
- [SharePoint Embedded: Leitfaden für Softwarefirmen](https://techcommunity.microsoft.com/t5/marketplace-blog/sharepoint-embedded-guide-for-software-companies-use-cases-make/ba-p/4469879)
- [Secure by design: keep your data in your tenant with SharePoint Embedded](https://devblogs.microsoft.com/microsoft365dev/secure-by-design-keep-your-data-in-your-tenant-with-sharepoint-embedded/)
