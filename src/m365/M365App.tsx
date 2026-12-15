// Teams-App und Firmenkonto im Browser (D-068, D-076): vorerst nur das Grundgerüst mit Anmeldung.
// Einheiten aus Teams-Gruppen (F-037) und Ablage in SharePoint Embedded folgen in eigenen Schritten.
import { useEffect, useState } from 'react'
import { t } from '../i18n'
import type { AppMode } from '../lib/host'
import { CLIENT_ID } from './config'
import { fetchMe, signIn, signOut, silentSignIn, type Me, type Session } from './auth'

type Status = { k: 'setup' } | { k: 'loading' } | { k: 'out' } | { k: 'in'; session: Session; me: Me | null } | { k: 'error'; msg: string }

const message = (e: unknown) => (e instanceof Error ? e.message : String(e))

export default function M365App({ mode }: { mode: Exclude<AppMode, 'demo'> }) {
  const inTeams = mode === 'teams'
  const [status, setStatus] = useState<Status>(CLIENT_ID ? { k: 'loading' } : { k: 'setup' })

  const show = async (session: Session | null) => {
    if (!session) return setStatus({ k: 'out' })
    setStatus({ k: 'in', session, me: null })
    try {
      setStatus({ k: 'in', session, me: await fetchMe(session.token) })
    } catch (e) {
      setStatus({ k: 'error', msg: message(e) })
    }
  }

  useEffect(() => {
    if (!CLIENT_ID) return
    silentSignIn(inTeams).then(show, (e: unknown) => setStatus({ k: 'error', msg: message(e) }))
    // oxlint-disable-next-line react/exhaustive-deps
  }, [inTeams])

  const login = () => {
    setStatus({ k: 'loading' })
    signIn(inTeams).then(show, (e: unknown) => setStatus({ k: 'error', msg: message(e) }))
  }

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
          {status.k === 'in' && (
            <>
              <p role="status">{t('m365_signedInAs', { name: status.me?.displayName ?? status.session.account.name ?? '' })}</p>
              <dl className="m365-facts">
                <dt>{t('m365_account')}</dt>
                <dd>{status.me?.userPrincipalName ?? status.session.account.username}</dd>
                {status.me?.jobTitle && (
                  <>
                    <dt>{t('m365_jobTitle')}</dt>
                    <dd>{status.me.jobTitle}</dd>
                  </>
                )}
                <dt>{t('m365_tenant')}</dt>
                <dd>{status.session.account.tenantId}</dd>
              </dl>
              {!inTeams && (
                <button onClick={() => void signOut(inTeams).then(() => setStatus({ k: 'out' }))}>{t('m365_signOut')}</button>
              )}
            </>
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
