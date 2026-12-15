// Rücksprungseite der Anmeldung (D-076): gibt die Antwort von Microsoft an das Hauptfenster weiter (MSAL.js ab v5)
import { broadcastResponseToMainFrame } from '@azure/msal-browser/redirect-bridge'

broadcastResponseToMainFrame().catch((e: unknown) => console.error(e))
