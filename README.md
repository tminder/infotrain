# Infotrain

Informationen in einem Unternehmen Stufe für Stufe weitergeben: von den Teams über die Abteilungen zur Geschäftsleitung und zurück. Jede Stufe entscheidet, was weitergeht: Nach oben fällt Unwichtiges weg, nach unten Vertrauliches. Künftig gekoppelt an die Sitzungen der Geschäftsleitung: Vorbereitung nach oben, Nachbereitung nach unten (siehe D-012 in `docs/`). Gebaut für den Computer, links zeigt ein Baum die Hierarchie.

**Demo:** https://tminder.github.io/infotrain/ – Beispielfirma „Muster AG“. Oben unter „Ansehen als“ jede Person wählen und die Abläufe allein durchspielen. Daten bleiben nur im eigenen Browser.

## Entwickeln

```bash
npm install
npm run dev        # Entwicklungsserver
npm test           # Unit-Tests (Abläufe, Aufbau, Texte, Datenbank-Schema)
npm run e2e        # Oberflächen-Tests im Browser (Playwright)
npm run lint
npm run build
```

Ein Push auf `main` prüft alles und veröffentlicht auf GitHub Pages.

## Aufbau

- `src/lib/model.ts` – Datenmodell (Stufen, Einheiten, Personen, Meldungen)
- `src/lib/flow.ts` – Ablauf: erstellen, weitergeben, anhalten, beantworten, Antworten senden
- `src/lib/structure.ts` – Aufbau der Firma bearbeiten
- `src/lib/demo.ts` – Beispielfirma
- `src/ui/` – Oberfläche (`OrgTree.tsx`: Hierarchie als Baum)
- `supabase/schema.sql` – Datenbank (vorbereitet, noch ohne Firmendaten)

## Planung

Ziele, Entscheidungen, offene Fragen, technische Schulden und regelmässige Prüfungen in [`docs/`](docs/README.md).
