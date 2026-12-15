# Betriebskonzept: eigener Server, Teams-App, Abo im Microsoft Marketplace

Stand: 2026-12-15

Rückfallebene: Entschieden ist die [Variante M365](betriebskonzept-m365.md) mit Daten im Microsoft 365 der Kunden (D-066). Dieses Konzept gilt nur, falls deren Prototyp scheitert. Die offenen Entscheide stehen am Ende und in [Offene Fragen](03-offene-fragen.md) (F-001, F-002, F-005, F-010, F-027 bis F-031). Den Vergleich mit den anderen geprüften Varianten (Daten im Microsoft 365 der Kunden, SharePoint Embedded, Ende-zu-Ende-Verschlüsselung, Nextcloud-App, Vertrieb über IT-Partner) gibt es als eigene Seite ausserhalb des Repos.

**Kurz:** Infotrain läuft auf einem eigenen kleinen Server in der Schweiz, der die Regeln aus `flow.ts` durchsetzt. Firmen nutzen die App im Browser oder als Teams-App. Die Teams-App meldet „Du bist dran“ direkt in Teams. Wer über Microsoft kaufen will, abonniert im Microsoft Marketplace, und Microsoft rechnet ab (3 % Gebühr). Die Daten liegen immer bei Infotrain, nie im Microsoft 365 der Firma.

## Architektur

| Teil | Was | Warum |
| --- | --- | --- |
| Oberfläche | Die bestehende React-App. Sie läuft im Browser und gleichzeitig als Tab in Teams (`@microsoft/teams-js`). Ein Code, zwei Wege hinein. | Kein zweites Frontend. |
| Server | Node mit TypeScript, kleine REST-Schnittstelle. Nutzt `flow.ts` und `structure.ts` unverändert, um jede Änderung zu prüfen, bevor sie gespeichert wird. | Dieselben Regeln in Browser und Server (S-009). Kein Nachbau in SQL-Regeln. |
| Datenbank | PostgreSQL, verwaltet, in der Schweiz, mit täglichen Backups und zusätzlich einer eigenen nächtlichen Sicherung an einem zweiten Ort. | Datenort Schweiz, Datenverlust höchstens ein Tag. |
| Paket | Ein Docker-Image (Server und Oberfläche) plus Postgres. | Läuft beim eigenen Hosting und später unverändert bei IT-Partnern. |
| E-Mail | Versanddienst mit Sitz in der Schweiz oder der EU. | Erinnerungen für alle, die nicht in Teams arbeiten. |

Statt Supabase (D-007) ein eigener Server, weil er `flow.ts` direkt nutzen kann und sich als Docker-Paket ausliefern lässt. Mehraufwand gegenüber Supabase etwa 3 Tage. `supabase/schema.sql` und der Wachhalte-Workflow fallen weg, sobald das entschieden ist (F-030).

## Wo die Daten liegen

- Alle Inhalte (Organisationsstruktur, Runden, Punkte, Rückfragen) liegen in der Datenbank von Infotrain in der Schweiz. Microsoft speichert keine Inhalte. Microsoft kennt nur das Abo (Firma, Anzahl Lizenzen, Rechnung).
- Infotrain ist Auftragsbearbeiter der Firma (revDSG Art. 9): Vertrag zur Auftragsbearbeitung, Liste der Unterauftragnehmer (Hosting, E-Mail), Meldung jedes Vorfalls an die Firma.
- Mitteilungen in Teams und E-Mails enthalten nur Art der Runde, Sitzungsdatum und Frist, keine Punkte (Z-2).
- Kündigt eine Firma, bleiben die Daten 30 Tage lesbar und exportierbar, danach werden sie gelöscht.

## Anmeldung

- **Mit Microsoft (Entra ID, mehrere Mandanten):** Hauptweg. Im Browser per OpenID Connect, in Teams per Single Sign-on (Token von Teams, auf dem Server getauscht). Braucht nur die Grundrechte (Profil lesen), die Nutzer selbst bestätigen können.
- **Mit E-Mail-Link:** für Firmen ohne Microsoft 365.
- Eine Firma in Infotrain gehört zu genau einem Microsoft-Mandanten. Personen werden über ihre Microsoft-ID erkannt, beim ersten Mal über die E-Mail-Adresse zugeordnet.
- Die Organisationsstruktur pflegt weiterhin das Sekretariat in Infotrain (D-003). Ein Import aus Entra ID ist später möglich.
- Die Microsoft-App braucht eine Publisher-Verifizierung (gratis, verlangt Partnerkonto und eigene Domain, F-009).

## Abo und Lizenzen

**Verkauf direkt:** Rechnung durch Infotrain, Zahlung per Rechnung. Für den Pilot reicht das.

**Verkauf über den Microsoft Marketplace:**

1. Ein Teams-Admin kauft Infotrain im Teams Admin Center oder in AppSource, per Karte oder Rechnung. Microsoft zieht den Betrag ein, rechnet die Mehrwertsteuer ab und überweist abzüglich 3 %.
2. Danach öffnet der Admin die Landing Page von Infotrain (Anmeldung mit Microsoft). Infotrain legt die Firma an und aktiviert das Abo über die SaaS Fulfillment API.
3. Änderungen am Abo (mehr Lizenzen, anderer Plan, Sperre, Kündigung) meldet Microsoft per Webhook. Infotrain bestätigt sie und passt den Zugang an.

**Lizenzprüfung (F-027, nach Veröffentlichung nicht mehr änderbar):**

- *Vorschlag, Lizenzen in Infotrain:* Das Abo legt fest, wie viele Personen die Organisationsstruktur haben darf. Wer drin ist, hat eine Lizenz. Das gilt gleich für direkte und Marketplace-Kunden und braucht keine Beta-Schnittstelle.
- *Alternative, Lizenzen bei Microsoft:* Der Admin verteilt Lizenzen im Teams Admin Center, Infotrain prüft beim Start über die usageRights-Schnittstelle (Beta). Für Admins vertraut, aber eine zweite Liste neben der Organisationsstruktur.

## Teams-Funktionen

| Funktion | Etappe | Was es bringt | Voraussetzung |
| --- | --- | --- | --- |
| Persönliche App (Tab) „Infotrain“ | 2 | Eingang und Runden direkt in Teams, ohne zweites Login. | Teams-App-Paket, SSO. |
| Mitteilungen im Aktivitätsfeed | 2 | „Sammelrunde gestartet“, „Frist morgen“, „Rückfrage an dich“, „Informationen aus der GL-Sitzung“. Ein Klick öffnet die Runde. Löst F-005 für Teams-Firmen. | Berechtigung `TeamsActivity.Send` mit Admin-Freigabe, App bei den Personen installiert (Admin kann sie für alle vorinstallieren). |
| E-Mail-Erinnerungen | 1 | Gleiche Mitteilungen für alle ohne Teams. | Versanddienst. |
| Bericht als Tab in der GL-Sitzung | später | Der Bericht der Sammelrunde direkt im Teams-Meeting. | Meeting-Erweiterung, eigene Prüfung. |

Regeln von Microsoft für die Prüfung: Die Kernabläufe bleiben in Teams, Antworten innert 2 Sekunden oder mit Ladeanzeige, Abmelden nur aus Infotrain, Datenschutzerklärung und Nutzungsbedingungen auf eigener Domain ohne Anmeldung erreichbar, Testkonten mit Beispieldaten (die Demo-Firma, D-006).

## Preis (Vorschlag, F-010)

- **Pro Person und Monat**, gezählt werden alle Personen in der Organisationsstruktur. Richtwert CHF 3–5, jährlich bezahlt 15 % günstiger.
- **Mindestbetrag** pro Firma, z. B. CHF 100 pro Monat, damit kleine Kunden die Kosten decken.
- **30 Tage gratis** testen. Im Marketplace geht das, dann ist aber keine Rechnung als Zahlungsart möglich.
- **Pilotfirmen** 3–6 Monate gratis gegen Rückmeldungen und Referenz.
- Gleicher Preis direkt und im Marketplace. Die 3 % trägt Infotrain.
- Rechenbeispiel: Firma mit 80 Personen à CHF 4 ergibt CHF 320 pro Monat. Die festen Kosten (Hosting, Versicherung, rund CHF 110–220 pro Monat) sind ab der ersten Firma gedeckt.

Ob Lesende günstiger oder gratis sein sollen, ist offen (F-010).

## Etappen

| Etappe | Inhalt | Aufwand |
| --- | --- | --- |
| 0 · Klären | 2–3 Gespräche mit GL-Leuten, Pilotfirma finden (F-011), Name und Domain (F-009), Entscheide unten. | 1–2 Tage |
| 1 · Server und Pilot im Browser | Server mit `flow.ts`, Postgres in der Schweiz, Anmeldung mit Microsoft und E-Mail-Link, mehrere Firmen, Speichern pro Punkt, E-Mail-Erinnerungen, Export, Backups, Hosting. AGB, Vertrag zur Auftragsbearbeitung, Datenschutzerklärung (F-004). Demo bleibt lokal (D-006). | 28–42 Tage |
| 2 · Teams-App | Tab mit Single Sign-on, Mitteilungen im Aktivitätsfeed, Partnerkonto und Publisher-Verifizierung. Die Pilotfirma lädt die App selbst hoch, ohne Marketplace. | 6–11 Tage |
| 3 · Marketplace | SaaS-Angebot und Pläne, Landing Page, Fulfillment API mit Webhooks, Lizenzprüfung, Eintrag und Prüfung durch Microsoft. | 7–12 Tage |
| Später | Ende-zu-Ende-Verschlüsselung (12–17 Tage, F-029), Paket für IT-Partner (5–8 Tage), Bericht im Teams-Meeting, Import der Personen aus Entra ID. | je nach Wahl |

**Total bis zum Marketplace: rund 42–67 Arbeitstage.**

Einmalige Kosten: Rechtstexte CHF 1'500–4'000, Domain. Laufend: Hosting und Datenbank, E-Mail, eigene Sicherung, Versicherung, zusammen rund CHF 110–220 pro Monat (Richtwerte, keine Offerten). Im Marketplace 3 % pro Verkauf.

## Offene Entscheide

| Entscheid | Vorschlag | Frage |
| --- | --- | --- |
| Lizenzen in Infotrain oder bei Microsoft | in Infotrain | F-027 |
| Preis und was eine Person zählt | pro Person, CHF 3–5, Mindestbetrag | F-010 |
| Hosting in der Schweiz | verwaltetes Postgres bei einem Schweizer Anbieter | F-028, F-002 |
| Ende-zu-Ende-Verschlüsselung von Anfang an | erst nach den Gesprächen mit GL-Leuten entscheiden | F-029 |
| Eigener Server statt Supabase | eigener Server | F-030 |
| Firma für Partnerkonto und Verträge | Einzelfirma oder GmbH mit eigener Domain klären | F-031 |
