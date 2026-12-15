# Ziele

Stand: 2026-12-15

**Kurz:** Eine Web-App für Firmen (SaaS, am Computer zuerst, D-011), mit der Informationen Stufe für Stufe weitergegeben werden, in zwei unabhängigen Runden (D-012). Anlass kann eine Sitzung der Geschäftsleitung sein, aber auch ein Monatsbericht, ein Stichtag oder eine Ankündigung (D-041). **Sammelrunde bis zu einem Termin:** Wer dafür freigegeben ist, startet sie für die ganze Firma oder die eigene Abteilung (D-042, D-043), die Teams liefern Punkte, jede Stufe lässt weg, was für die nächste unwichtig ist, und gibt gebündelt nach oben. **Verteilrunde:** Die Informationen der obersten Einheit gehen Stufe für Stufe nach unten, jede Stufe lässt Vertrauliches weg. Alle Runden richten sich nach einer Organisationsstruktur (D-003).

**Zielgruppe:** Unternehmen als zahlende Kunden (Business-SaaS, nicht primär Handy-App), mit mehreren Hierarchiestufen (vorerst KMU in der Schweiz, etwa 30–500 Mitarbeitende). Genutzt wird die App vor allem von Leitungspersonen (Team-, Abteilungs-, Geschäftsleitung), die heute Protokolle, Berichte und Mails von Hand kürzen und weiterleiten. Mitglieder lesen und antworten.

**Rahmen:** Infotrain ist eine Ein-Mann-Firma. Die Haftung als Betreiber eines Dienstes mit vertraulichen Firmendaten ist das grösste Problem, darum sollen Betrieb und Haftung klein bleiben: Firmendaten liegen im Microsoft 365 der Kunden (D-068).

## Kernziele

| ID | Ziel | Woran wir es erkennen |
| --- | --- | --- |
| Z-1 | **Stufengerecht informieren.** Jede Stufe bekommt, was sie wissen muss, ohne Protokolle von Hand zu kürzen und weiterzuleiten. | Eine Leitung gibt den Input ihrer Einheit in wenigen Minuten weiter. |
| Z-2 | **Vertrauliches bleibt, wo es hingehört.** Jede Stufe entscheidet selbst, was nach unten weitergeht, und der Weg ist nachvollziehbar. | Testpersonen vertrauen der App vertrauliche Punkte an und finden jederzeit, wer was gesehen hat. |
| Z-3 | **Termine gut vorbereitet.** Die Sammelrunde erreicht alle Stufen, und der Input kommt fristgerecht, gebündelt und mit Herkunft bei der obersten Einheit an. | Der Input liegt zum Termin (z. B. vor jeder GL-Sitzung) vollständig vor, ohne Mails an alle. |
| Z-4 | **Passt zu jeder Firma.** Anzahl und Namen der Stufen, Einheiten und Personen sind frei festlegbar (D-003). | Testfirmen bilden ihren Aufbau ohne Hilfe in unter 15 Minuten ab. |
| Z-5 | **Allein testbar.** Eine Person kann alle Rollen durchspielen, ohne Konten und ohne Kollegen (D-006). | Der Inhaber prüft jede Änderung selbst in wenigen Minuten. |

## Bewusst nicht (vorerst)

- Kein allgemeiner Chat; zu einem Punkt nur ein Rückfrage-Verlauf, der mit „Erledigt“ oder der Frist endet (D-029, D-033)
- Keine einzelnen Meldungen ohne Runde (etwa für Dringendes): später, nicht im MVP (D-012)
- Keine mehreren Organisationsstrukturen: vielleicht später (D-003)
- Runden einer Abteilung verbinden sich nicht zu einer Kette mit Runden der GL: vielleicht später (D-012, D-043)
- Keine Dokumentablage und kein Intranet
- Keine Aufgabenverwaltung mit Fristen und Zuständigkeiten
- Keine echten Firmendaten, bevor Anmeldung und Datenschutz geklärt sind (F-001, F-002)

## Abgrenzung zu bestehenden Tools

Stand der Suche 2026-12-14. Eine Lösung, die Sammel- und Verteilrunde Stufe für Stufe mit Weglassen pro Stufe verbindet, wurde nicht gefunden.

| Art | Beispiele | Unterschied zu Infotrain |
| --- | --- | --- |
| Tools für das EOS-Führungssystem | Ninety, Bloom Growth, Strety | „Cascading Messages“ nach der GL-Sitzung an ausgewählte Teams, in einem Sprung. Keine Stufe kürzt für die nächste, kein Sammeln nach oben. Teil eines ganzen Führungssystems, englisch. |
| Mitarbeiter-Apps | Staffbase, Flip, Beekeeper | News von oben an Zielgruppen. Kein Filtern durch die Leitungen, kein Sammeln nach oben, eher für grosse Firmen. |
| Shopfloor- und Tier-Meetings | fabriq, Poka | Eskalieren Stufe für Stufe nach oben, aber für Kennzahlen und Probleme in der Produktion. |
| Agenda-Tools, Teams, Mail | Loop, Kanäle, Mails | Sammeln für eine Sitzung, nicht über die Hierarchie. Das ist der heutige Zustand, den Infotrain ersetzen soll. |

Risiken: Für viele Firmen ist „Mail und Teams“ gut genug, und die EOS-Tools könnten das Weitergeben über Stufen nachbauen. In den Gesprächen mit GL-Leuten zuerst fragen, wie es heute läuft, wie lange es dauert und was verloren geht (F-011).

## Ziel des MVP

Lernen, ob Leitungspersonen Sammel- und Verteilrunden (z. B. rund um GL-Sitzungen) lieber über die App stufenweise erledigen als über Protokolle und Mails, und ob die Kürzung durch Weglassen und Bearbeiten von Punkten (D-005, D-039) reicht.
