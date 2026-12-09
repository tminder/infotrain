# Technische Schulden

Priorität: **hoch**: vor dem Test mit echten Nutzern beheben · **mittel**: vor einem öffentlichen Start · **niedrig**: wenn es stört

Stand: 2026-12-09 · Nur Schulden, die aktuell im Code bestehen.

| ID | Schuld | Auswirkung | Lösungsidee | Prio |
| --- | --- | --- | --- | --- |
| S-001 | Alles liegt im `localStorage` eines Browsers (D-007), ohne Server und ohne Anmeldung. | Kein Teilen zwischen Personen und Geräten; Daten weg beim Löschen der Browserdaten. Für die Demo genügt es, für echte Nutzer nicht. | Nach F-001 und F-002: Tabellen in Supabase mit Zugriffsregeln, die `flow.ts` entsprechen; Demo-Modus bleibt lokal. | hoch |
| S-002 | Im Aufbau fehlen: Einheiten und Personen umbenennen, Personen in eine andere Einheit verschieben, Einheiten umhängen, Stufen oben oder in der Mitte einfügen. Die Funktionen fürs Umbenennen und Verschieben gibt es in `structure.ts` schon. | Änderungen am Aufbau nur über Löschen und neu Anlegen. | Bearbeiten-Ansicht pro Einheit und Person. | mittel |
| S-003 | Wird eine Person oder Einheit entfernt, während Meldungen bei ihr unterwegs sind, verweisen diese ins Leere. | Meldungen bleiben unsichtbar hängen. | Entfernen nur ohne offene Meldungen, oder offene Meldungen an die übergeordnete Einheit weitergeben. | mittel |
| S-004 | Das gespeicherte Format (`it:state1`) hat keine Versionierung und keine Umwandlung. | Ändert sich das Datenmodell, sind gespeicherte Demo-Daten kaputt (dann hilft „Demo zurücksetzen“). | Version im gespeicherten Objekt, beim Laden umwandeln oder Demo neu laden. | niedrig |
| S-005 | Das Icon ist ein schlichter Entwurf (Pfeile auf Indigo), im Kopf der App steht nur ein Zeichen statt eines Logos. | Wirkt unfertig. | Logo gestalten, sobald der Name feststeht (F-009). | niedrig |
| S-006 | Barrierefreiheit nur nebenbei berücksichtigt (Beschriftungen, Tastatur), nicht geprüft. | Firmen müssen Barrierefreiheit teils nachweisen. | Prüfung mit Screenreader und axe in den Oberflächen-Tests. | niedrig |
| S-007 | `npm audit` meldet mittlere Lücken in `glob` und `minimatch`, über `vite-plugin-pwa` → `workbox-build`. Sie betreffen nur den Build, nicht die App im Browser. Behebbar nur mit einer älteren Version des Plugins. | Kein Risiko für Nutzer; der Audit-Bericht bleibt rot. | Bei R-001 prüfen, ob eine neue Version von `vite-plugin-pwa` die Lücken schliesst. | niedrig |
| S-008 | Der Code kennt noch einzelne Meldungen in drei Arten (nach oben, nach unten, Anfrage), nicht die Sitzungen der GL mit Vorbereitung und Nachbereitung (D-012). | Die Demo zeigt noch nicht den gewünschten Ablauf. | Modell mit Anlass (Sitzung) und Station pro Einheit, `flow.ts`, Oberfläche, Demo und Tests umbauen, sobald F-012 und F-013 geklärt sind. | hoch |
