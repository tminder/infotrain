# Regelmässige Prüfungen

Stand: 2026-12-10 · Was von Hand wiederkehrend geprüft oder erneuert werden muss. „Zuletzt“ ist das Datum des letzten Durchgangs (– = noch nie); der Commit dazu heisst „Prüfung: R-…“.

| ID | Was | Wann | Wie | Zuletzt |
| --- | --- | --- | --- | --- |
| R-001 | Abhängigkeiten und GitHub-Actions auf dem neuesten Stand, keine bekannten Sicherheitslücken. | Alle 3 Monate. | `npm outdated` und `npm audit`, Updates einspielen, Build und alle Tests laufen lassen; Versionen der Actions in `.github/workflows/` prüfen. | 2026-12-09 |
| R-002 | Demo-Durchgang von Hand: alle Abläufe mit „Ansehen als“ und dem Bericht „Alles“ durchspielen. | Nach grösseren Änderungen am Ablauf, sonst alle 3 Monate. | Zuerst am Computer in Chrome oder Edge und Safari (D-011), danach kurz auf dem Handy; Auffälligkeiten Claude melden. | – |
