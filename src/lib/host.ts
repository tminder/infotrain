// Zwei Wege, ein Code (D-068, D-076): Beim Start entscheidet die Adresse, welche App läuft.
// - Demo: die Website mit der Muster AG, Daten nur im Browser (D-006)
// - Teams: die Teams-App lädt `?host=teams` (siehe teams/manifest.json), Anmeldung per Single Sign-on
// - M365 im Browser: `?m365`, Anmeldung mit dem Firmenkonto ohne Teams (D-073)

export type AppMode = 'demo' | 'teams' | 'm365'

export function appMode(search: string): AppMode {
  const q = new URLSearchParams(search)
  if (q.get('host') === 'teams') return 'teams'
  if (q.has('m365')) return 'm365'
  return 'demo'
}

/** Adresse der Seite, auf die Microsoft nach der Anmeldung zurückleitet (muss in Entra genau so eingetragen sein) */
export function redirectUri(origin: string, base: string): string {
  return new URL('redirect.html', origin + base).toString()
}
