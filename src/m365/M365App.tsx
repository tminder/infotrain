// Teams-App und Firmenkonto im Browser (D-068, D-076, D-077): Anmeldung, dann dieselbe App wie in der Demo,
// aber mit der angemeldeten Person und Einheiten aus Microsoft-365-Gruppen.
import { useEffect, useMemo, useState } from 'react'
import App from '../App'
import { t } from '../i18n'
import type { AppMode } from '../lib/host'
import { store, useStore } from '../lib/store'
import { HostContext, type Host } from '../ui/host'
import { getToken, signIn, signOut, silentSignIn, type Session } from './auth'
import { CLIENT_ID } from './config'
import { graph, type Token } from './graph'
import { GroupsTab, NoUnit } from './GroupsTab'
import { loadLocal, saveLocal } from './local'

type Status = { k: 'setup' } | { k: 'loading' } | { k: 'out' } | { k: 'in'; session: Session } | { k: 'error'; msg: string }

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export default function M365App({ mode }: { mode: Exclude<AppMode, 'demo'> }) {
  const inTeams = mode === 'teams'
  const [status, setStatus] = useState<Status>(CLIENT_ID ? { k: 'loading' } : { k: 'setup' })
  const fail = (e: unknown) => setStatus({ k: 'error', msg: message(e) })

  useEffect(() => {
    if (!CLIENT_ID) return
    silentSignIn(inTeams).then((s) => setStatus(s ? { k: 'in', session: s } : { k: 'out' }), fail)
  }, [inTeams])

  const login = () => {
    setStatus({ k: 'loading' })
    signIn(inTeams).then((s) => setStatus({ k: 'in', session: s }), fail)
  }

  if (status.k === 'in') return <Signedin session={status.session} inTeams={inTeams} mode={mode} onOut={() => setStatus({ k: 'out' })} />

  return (
    <div className="app m365">
      <header className="top">
        <span className="brand">
          <span className="logo" aria-hidden="true">
            ⇅
          </span>
          <span>Infotrain</span>
        </span>
      </header>
      <main>
        <section className="m365-card">
          <h1>{t(inTeams ? 'm365_titleTeams' : 'm365_titleBrowser')}</h1>
          <p className="empty">{t('m365_prototype')}</p>
          {status.k === 'setup' && <p role="status">{t('m365_notSetUp')}</p>}
          {status.k === 'loading' && <p role="status">{t('m365_loading')}</p>}
          {status.k === 'out' && (
            <button className="primary" onClick={login}>
              {t('m365_signIn')}
            </button>
          )}
          {status.k === 'error' && (
            <>
              <p role="alert">{t('m365_error', { msg: status.msg })}</p>
              <button onClick={login}>{t('m365_signIn')}</button>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

/** Angemeldet: Daten der Firma laden, Store verbinden, gemeinsame Oberfläche zeigen */
function Signedin({ session, inTeams, mode, onOut }: { session: Session; inTeams: boolean; mode: AppMode; onOut: () => void }) {
  const { account } = session
  const tenant = account.tenantId
  const me = account.localAccountId
  const token: Token = useMemo(() => () => getToken(inTeams), [inTeams])
  // Store sofort verbinden, damit die App nie die Demo-Daten zeigt
  useState(() => store.connect(loadLocal(tenant), me, (s) => saveLocal(tenant, s)))

  useEffect(() => {
    // Name der Firma aus dem Verzeichnis, solange keiner gesetzt ist
    if (!store.get().org.name)
      graph<{ value: { displayName: string }[] }>(token, '/organization?$select=displayName')
        .then((r) => {
          const name = r.value[0]?.displayName
          if (name) store.set((s) => ({ ...s, org: { ...s.org, name } }))
        })
        .catch(() => {})
  }, [tenant, me, token])

  const s = useStore()
  const host: Host = {
    mode,
    account: (
      <span className="m365-account" title={account.username}>
        <span>{account.name ?? account.username}</span>
        {!inTeams && (
          <button className="link" onClick={() => void signOut(inTeams).then(onOut)}>
            {t('m365_signOut')}
          </button>
        )}
      </span>
    ),
    groupsTab: () => <GroupsTab org={s.org} token={token} />,
    noUnit: () => <NoUnit org={s.org} token={token} name={account.name ?? account.username} />,
  }
  return (
    <HostContext.Provider value={host}>
      <App />
    </HostContext.Provider>
  )
}
