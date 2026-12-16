# Infotrain

Informationen in einem Unternehmen Stufe für Stufe weitergeben, zum Beispiel rund um Sitzungen der Geschäftsleitung, für einen Monatsbericht oder einen Stichtag. **Sammelrunde** bis zu einem Termin: Die Teams liefern Punkte, jede Stufe lässt Unwichtiges weg und gibt gebündelt nach oben. **Verteilrunde**: Informationen der obersten Einheit gehen Stufe für Stufe nach unten, jede Stufe lässt Vertrauliches weg. Wer Runden startet, legt die Verwaltung nach Rolle fest; Infotrain schlägt Fristen ohne Wochenenden vor, die Leitungen passen sie für ihre Mitglieder und die Einheiten darunter an. Gebaut für den Computer. Jede Runde hat einen Bericht und, für Leitungen mit Einheiten darunter, eine Ansicht „Stand“ ab der eigenen Stufe.

**Demo:** https://tminder.github.io/infotrain/ – Beispielfirma „Muster AG“. Oben unter „Ansehen als“ jede Person wählen und die Abläufe allein durchspielen. Das Sekretariat ist Eva Roth. Daten bleiben nur im eigenen Browser.

## Entwickeln

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # Unit-Tests (Abläufe, Aufbau, Texte, Datenbank-Schema)
npm run e2e        # Oberflächen-Tests im Browser (Playwright)
npm run lint
npm run build
npm run teams      # Teams-App packen (dist-teams/infotrain-teams.zip)
```

Ein Push auf `main` prüft alles und veröffentlicht auf GitHub Pages.

## Aufbau

- `src/lib/model.ts` – Datenmodell (Stufen, Einheiten und Stabsstellen, Personen, Runden)
- `src/lib/flow.ts` – Ablauf: Runden starten, Punkte beitragen (direkt im Bericht), weitergeben, anhalten, Fristen, Rückfragen
- `src/lib/markdown.ts` – schlanke Formatierung (fett, kursiv, Aufzählungen, Links) und Einfügen aus Word
- `src/lib/structure.ts` – Organisationsstruktur bearbeiten
- `src/lib/demo.ts` – Beispielfirma
- `src/ui/` – Oberfläche (`Report.tsx`: Bericht, `StatusView.tsx`: Stand einer Runde, `Questions.tsx`: Rückfragen)
- `src/m365/` – Teams-App und Anmeldung mit dem Firmenkonto (D-076): startet mit `?host=teams` (in Teams) oder `?m365` (im Browser), sonst läuft die Demo
- `src/lib/partition.ts` – Teams-App: Runden auf Container der Einheiten aufteilen und wieder zusammensetzen (D-078)
- `scripts/spe-setup.mjs` – Teams-App: Container in SharePoint Embedded einrichten (führt ein Admin der Firma aus)
- `teams/` – Manifest und Icons der Teams-App
- `supabase/schema.sql` – Datenbank (vorbereitet, noch ohne Firmendaten)

## Planung

Ziele, Entscheidungen, offene Fragen, technische Schulden und regelmässige Prüfungen in [`docs/`](docs/README.md).
