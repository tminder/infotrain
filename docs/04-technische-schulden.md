# Technische Schulden

Priorität: **hoch**: vor dem Test mit echten Nutzern beheben · **mittel**: vor einem öffentlichen Start · **niedrig**: wenn es stört

Stand: 2026-12-10 · Nur Schulden, die aktuell im Code bestehen.

| ID | Schuld | Auswirkung | Lösungsidee | Prio |
| --- | --- | --- | --- | --- |
| S-001 | Alles liegt im `localStorage` eines Browsers (D-007), ohne Server und ohne Anmeldung. | Kein Teilen zwischen Personen und Geräten; Daten weg beim Löschen der Browserdaten. Für die Demo genügt es, für echte Nutzer nicht. | Nach F-001 und F-002: Tabellen in Supabase mit Zugriffsregeln, die `flow.ts` entsprechen; Demo-Modus bleibt lokal. | hoch |
| S-002 | Im Aufbau fehlen: Einheiten und Personen umbenennen, Personen in eine andere Einheit verschieben, Einheiten umhängen, Stufen oben oder in der Mitte einfügen. Die Funktionen fürs Umbenennen und Verschieben gibt es in `structure.ts` schon. | Änderungen am Aufbau nur über Löschen und neu Anlegen. | Bearbeiten-Ansicht pro Einheit und Person. | mittel |
| S-003 | Ändert sich die Organisationsstruktur, während Runden unterwegs sind, passen die Stationen nicht mehr: Entfernte Einheiten verweisen ins Leere, neue Einheiten haben in einer laufenden Sammelrunde keine Station. | Runden bleiben hängen, oder neue Einheiten können nicht beitragen. | Entfernen nur ohne offene Runden; neue Einheiten in offene Sammelrunden aufnehmen. | mittel |
| S-004 | Das gespeicherte Format hat keine Versionierung und keine Umwandlung; bei Modell- oder Demo-Änderungen wird der Schlüssel gewechselt (jetzt `it:state5`), ältere Demo-Daten fallen weg. | Ändert sich das Datenmodell wieder, sind gespeicherte Demo-Daten kaputt (dann hilft „Demo zurücksetzen“). | Version im gespeicherten Objekt, beim Laden umwandeln oder Demo neu laden. | niedrig |
| S-005 | Das Icon ist ein schlichter Entwurf (Pfeile auf Indigo), im Kopf der App steht nur ein Zeichen statt eines Logos. | Wirkt unfertig. | Logo gestalten, sobald der Name feststeht (F-009). | niedrig |
| S-006 | Barrierefreiheit nur nebenbei berücksichtigt (Beschriftungen, Tastatur), nicht geprüft. | Firmen müssen Barrierefreiheit teils nachweisen. | Prüfung mit Screenreader und axe in den Oberflächen-Tests. | niedrig |
| S-007 | `npm audit` meldet mittlere Lücken in `glob` und `minimatch`, über `vite-plugin-pwa` → `workbox-build`. Sie betreffen nur den Build, nicht die App im Browser. Behebbar nur mit einer älteren Version des Plugins. | Kein Risiko für Nutzer; der Audit-Bericht bleibt rot. | Bei R-001 prüfen, ob eine neue Version von `vite-plugin-pwa` die Lücken schliesst. | niedrig |
| S-009 | Die Sichtbarkeit (jede Person nur ihre Stufe und darunter, D-011) gilt nur in der Oberfläche. Alle Daten liegen vollständig im Browser, und „Ansehen als“ zeigt alle Personen. | Für die Demo gewollt, für echte Firmen nicht sicher. | Mit Supabase (S-001): Zugriffsregeln pro Person, die nur die eigene Einheit und darunter freigeben. | hoch |
| S-010 | Rückfragen (D-017) haben kein Ende: Offene Rückfragen bleiben nach dem Sitzungstermin im Eingang und im Baum als „zu tun“. Die fragende Person sieht neue Antworten nicht im Eingang. Beim Drucken erscheint das Antwortfeld mit. | Alte Runden bleiben dauerhaft „zu tun“, und Antworten gehen unter. | Mit F-012 umsetzen: Frist bis zur Sitzung, „Antwort erhalten“ im Eingang, Antwortfeld beim Drucken ausblenden. | mittel |
