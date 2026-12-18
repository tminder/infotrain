// Teams-App und Firmenkonto im Browser (D-068, D-076, D-077): Anmeldung, dann dieselbe App wie in der Demo,
// aber mit der angemeldeten Person und Einheiten aus Microsoft-365-Gruppen.
import { useEffect, useMemo, useRef, useState } from 'react'
import App from '../App'
import { t, type MessageKey } from '../i18n'
import type { AppMode } from '../lib/host'
import { store, useStore } from '../lib/store'
import { HostContext, type Host } from '../ui/host'
import { getExtraToken, getToken, signIn, signOut, silentSignIn, type Session } from './auth'
import { CLIENT_ID, containerType, MANAGER_SCOPES } from './config'
import { graph, type Token } from './graph'
import { GroupsTab, NoUnit } from './GroupsTab'
import { UndoBar } from './ManagersTab'
import { loadLocal, saveLocal } from './local'
import { isConflict, SpeStore } from './spe'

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
  const token: Token = useMemo(() => () => getToken(inTeams), [inTeams])
  const managerToken = useMemo(() => (interactive: boolean) => getExtraToken(inTeams, MANAGER_SCOPES, interactive), [inTeams])
  const name = account.name ?? account.username
  const [phase, setPhase] = useState<'loading' | 'ready' | 'noContainer'>(containerType() ? 'loading' : 'ready')
  const [problem, setProblem] = useState<string | null>(null)
  const [step, setStep] = useState<MessageKey | ''>('')
  const speRef = useRef<SpeStore | null>(null)

  // Ohne Container-Typ: Zwischenschritt im Browser (S-025). Store sofort verbinden, damit nie die Demo erscheint.
  useState(() => {
    if (!containerType()) store.connect(loadLocal(account.tenantId), account.localAccountId, (s) => saveLocal(account.tenantId, s))
  })

  // Mit Container-Typ: SharePoint Embedded (D-078)
  useEffect(() => {
    if (!containerType()) return
    const spe = new SpeStore(token, account.localAccountId)
    spe.onStep = setStep
    speRef.current = spe
    let queue = Promise.resolve()
    const reload = () =>
      spe.load().then((s) => {
        if (s) store.replace(s)
      })
    spe
      .load()
      .then((s) => {
        if (!s) return setPhase('noContainer')
        store.connect(s, account.localAccountId, (next, prev) => {
          // Nacheinander schreiben; bei einem Konflikt neu laden statt fremde Änderungen zu überschreiben
          queue = queue
            .then(() => spe.save(prev, next))
            .then(() => setProblem(null))
            .catch((e: unknown) => {
              setProblem(isConflict(e) ? t('m365_conflict') : t('m365_saveError', { msg: message(e) }))
              return reload()
            })
            .catch(() => {})
        })
        setPhase('ready')
      })
      .catch((e: unknown) => setProblem(message(e)))
    // Beim Zurückkehren zur App neu laden (kein ständiges Abfragen, D-069)
    const onVisible = () => {
      if (document.visibilityState === 'visible') queue = queue.then(reload).catch(() => {})
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [token, account.localAccountId])

  useEffect(() => {
    if (phase !== 'ready') return
    // Name der Firma aus dem Verzeichnis, solange keiner gesetzt ist
    if (!store.get().org.name)
      graph<{ value: { displayName: string }[] }>(token, '/organization?$select=displayName')
        .then((r) => {
          const orgName = r.value[0]?.displayName
          if (orgName) store.set((s) => ({ ...s, org: { ...s.org, name: orgName } }))
        })
        .catch(() => {})
  }, [phase, token])

  const s = useStore()
  if (phase !== 'ready')
    return (
      <div className="app m365">
        <main>
          <section className="m365-card">
            <h1>{t(inTeams ? 'm365_titleTeams' : 'm365_titleBrowser')}</h1>
            {problem ? <p role="alert">{t('m365_error', { msg: problem })}</p> : <p role="status">{phase === 'loading' ? t('m365_loadingData', { step: step ? t(step) : '…' }) : t('m365_noContainer')}</p>}
          </section>
        </main>
      </div>
    )
  const host: Host = {
    mode,
    account: (
      <span className="m365-account" title={account.username}>
        {problem && (
          <span role="alert" className="m365-problem">
            {problem}
          </span>
        )}
        <span>{name}</span>
        {!inTeams && (
          <button className="link" onClick={() => void signOut(inTeams).then(onOut)}>
            {t('m365_signOut')}
          </button>
        )}
      </span>
    ),
    groupsTab: () => <GroupsTab org={s.org} token={token} managerToken={managerToken} me={account.localAccountId} missing={speRef.current?.dir ? s.org.units.filter((u) => !speRef.current?.dir?.units[u.id]).map((u) => u.name) : []} />,
    banner: () => <UndoBar org={s.org} me={account.localAccountId} banner />,
    noUnit: () => <NoUnit org={s.org} token={token} name={name} managerToken={managerToken} me={account.localAccountId} />,
  }
  return (
    <HostContext.Provider value={host}>
      <App />
    </HostContext.Provider>
  )
}
