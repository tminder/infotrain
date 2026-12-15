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

/** Ohne Klick anmelden: vorhandenes Konto oder Single Sign-on in Teams. null, wenn die Person klicken muss. */
export async function silentSignIn(inTeams: boolean): Promise<Session | null> {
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
  const r = await p.acquireTokenPopup({ scopes: SCOPES, loginHint })
  p.setActiveAccount(r.account)
  return { account: r.account, token: r.accessToken }
}

export async function signOut(inTeams: boolean): Promise<void> {
  const p = await client(inTeams)
  await p.clearCache()
}

export type Me = { displayName: string; mail: string | null; userPrincipalName: string; jobTitle: string | null }

/** Eigenes Profil aus Microsoft Graph: zeigt, dass der Zugriff im Namen der Person klappt */
export async function fetchMe(token: string): Promise<Me> {
  const r = await fetch('https://graph.microsoft.com/v1.0/me?$select=displayName,mail,userPrincipalName,jobTitle', {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (!r.ok) throw new Error(`Graph ${r.status}`)
  return (await r.json()) as Me
}
