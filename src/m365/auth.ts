// Anmeldung mit dem Firmenkonto (D-073, D-076) über MSAL.js.
// In Teams per Nested App Authentication (Single Sign-on, kein eigener Server nötig),
// im Browser per Popup. Wird nur geladen, wenn die App nicht als Demo läuft.
import {
  createNestablePublicClientApplication,
  InteractionRequiredAuthError,
  type AccountInfo,
  type IPublicClientApplication,
} from '@azure/msal-browser'
import { redirectUri } from '../lib/host'
import { AUTHORITY, CLIENT_ID, SCOPES } from './config'

let pca: Promise<IPublicClientApplication> | null = null
let loginHint: string | undefined

/** In Teams zuerst TeamsJS starten (Pflicht vor MSAL), dann MSAL mit Nested App Authentication */
function client(inTeams: boolean): Promise<IPublicClientApplication> {
  pca ??= (async () => {
    if (inTeams) {
      const { app } = await import('@microsoft/teams-js')
      await app.initialize()
      const ctx = await app.getContext()
      loginHint = ctx.user?.loginHint
      app.notifySuccess()
    }
    return createNestablePublicClientApplication({
      auth: {
        clientId: CLIENT_ID,
        authority: AUTHORITY,
        redirectUri: redirectUri(location.origin, import.meta.env.BASE_URL),
      },
      cache: { cacheLocation: 'sessionStorage' },
    })
  })()
  return pca
}

export type Session = { account: AccountInfo; token: string }

/**
 * Nur im Build für die Oberflächen-Tests (vite --mode e2e): angemeldete Person aus sessionStorage statt Microsoft,
 * Graph beantwortet der Test (S-023). Im normalen Build fällt dieser Teil weg.
 */
function fakeSession(): Session | null {
  if (import.meta.env.MODE !== 'e2e') return null
  const raw = sessionStorage.getItem('it:fakeAccount')
  if (!raw) return null
  const a = JSON.parse(raw) as { id: string; name: string; tenantId: string }
  const account = { homeAccountId: `${a.id}.${a.tenantId}`, localAccountId: a.id, tenantId: a.tenantId, name: a.name, username: a.name, environment: 'e2e' } as AccountInfo
  return { account, token: 'e2e' }
}

/** Ohne Klick anmelden: vorhandenes Konto oder Single Sign-on in Teams. null, wenn die Person klicken muss. */
export async function silentSignIn(inTeams: boolean): Promise<Session | null> {
  const fake = fakeSession()
  if (fake) return fake
  const p = await client(inTeams)
  const account = p.getActiveAccount() ?? p.getAllAccounts()[0]
  try {
    const r = account
      ? await p.acquireTokenSilent({ scopes: SCOPES, account })
      : inTeams
        ? await p.ssoSilent({ scopes: SCOPES, loginHint })
        : null
    if (!r) return null
    p.setActiveAccount(r.account)
    return { account: r.account, token: r.accessToken }
  } catch (e) {
    if (e instanceof InteractionRequiredAuthError) return null
    throw e
  }
}

/** Anmelden nach Klick (Popup, in Teams öffnet Teams das Fenster) */
export async function signIn(inTeams: boolean): Promise<Session> {
  const p = await client(inTeams)
  // Nur nach einem Klick: Ein abgebrochenes Anmeldefenster (z. B. bei der Einrichtung der Zwei-Faktor-Anmeldung)
  // hinterlässt sonst „interaction_in_progress“, und die Anmeldung geht bis zum Schliessen des Browsers nicht mehr
  const r = await p.acquireTokenPopup({ scopes: SCOPES, loginHint, overrideInteractionInProgress: true })
  p.setActiveAccount(r.account)
  return { account: r.account, token: r.accessToken }
}

/** Gültiges Token für Graph: aus dem Zwischenspeicher von MSAL, bei Bedarf still erneuert */
export async function getToken(inTeams: boolean): Promise<string> {
  // Die Oberflächen-Tests sehen die verlangten Berechtigungen und liefern wie Microsoft nur, was sie erlauben
  if (fakeSession()) return `e2e ${SCOPES.join(' ')}`
  const p = await client(inTeams)
  const account = p.getActiveAccount()
  if (!account) throw new Error('not signed in')
  return (await p.acquireTokenSilent({ scopes: SCOPES, account })).accessToken
}

/**
 * Token mit zusätzlichen Berechtigungen, die erst bei Bedarf verlangt werden (D-080). Ohne `interactive` still,
 * null, wenn die Person zustimmen muss; mit `interactive` (nur nach einem Klick) öffnet sich das Zustimmungsfenster.
 */
export async function getExtraToken(inTeams: boolean, scopes: string[], interactive: boolean): Promise<string | null> {
  if (fakeSession()) {
    // Oberflächen-Tests: Zustimmung erst nach dem Klick, dann wie Microsoft mit allen Berechtigungen im Token
    if (interactive) sessionStorage.setItem('it:fakeConsent', '1')
    return sessionStorage.getItem('it:fakeConsent') ? `e2e ${[...SCOPES, ...scopes].join(' ')}` : null
  }
  const p = await client(inTeams)
  const account = p.getActiveAccount()
  if (!account) throw new Error('not signed in')
  if (interactive) return (await p.acquireTokenPopup({ scopes, account, loginHint, overrideInteractionInProgress: true })).accessToken
  try {
    return (await p.acquireTokenSilent({ scopes, account })).accessToken
  } catch (e) {
    if (e instanceof InteractionRequiredAuthError) return null
    throw e
  }
}

export async function signOut(inTeams: boolean): Promise<void> {
  const p = await client(inTeams)
  await p.clearCache()
}
