import { Settings } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { t } from './i18n'
import { isOrganizer, personById, unitById } from './lib/model'
import { useStore, useViewAs } from './lib/store'
import { Compose } from './ui/Compose'
import { Detail } from './ui/Detail'
import { Inbox } from './ui/Inbox'
import { Insight, type Focus } from './ui/Insight'
import { OrgTree } from './ui/OrgTree'
import { Structure } from './ui/Structure'
import { ViewAs } from './ui/ViewAs'
import { Overview } from './ui/Overview'

type Tab = 'inbox' | 'compose' | 'overview' | 'structure'

// Desktop zuerst (D-011): ab dieser Breite Seitenleiste mit Hierarchie und Liste neben der Meldung
const WIDE = '(min-width: 1000px)'
const wideQuery = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(WIDE) : null
function useWide(): boolean {
  return useSyncExternalStore(
    (l) => {
      wideQuery?.addEventListener('change', l)
      return () => wideQuery?.removeEventListener('change', l)
    },
    () => wideQuery?.matches ?? true,
  )
}

// Geöffnete Runde in der Adresse (D-015): #/runde/<id>, damit sich eine Runde verlinken und mit Zurück verlassen lässt
const ROUTE = /^#\/runde\/([^/?#]+)/
function roundFromUrl(): string | null {
  const m = location.hash.match(ROUTE)
  return m ? decodeURIComponent(m[1]) : null
}

export default function App() {
  const s = useStore()
  const viewAs = useViewAs()
  const wide = useWide()
  const [tab, setTab] = useState<Tab>('inbox')
  const [open, setOpenState] = useState<string | null>(roundFromUrl)
  const setOpen = (id: string | null) => {
    setOpenState(id)
    const hash = id ? `#/runde/${encodeURIComponent(id)}` : ''
    if (location.hash !== hash) history.pushState(null, '', hash || location.pathname + location.search)
  }
  useEffect(() => {
    const sync = () => setOpenState(roundFromUrl())
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  // Einblick aus dem Baum (D-013): zeigt eine Einheit oder Person darunter, ohne „Ansehen als“ zu wechseln
  const [focus, setFocus] = useState<Focus | null>(null)
  const me = personById(s.org, viewAs) ?? s.org.people[0]
  const unit = me && unitById(s.org, me.unitId)

  const allowed = tab === 'inbox' || (me && isOrganizer(s.org, me))
  if (!allowed) setTab('inbox')

  const go = (next: Tab) => {
    setOpen(null)
    setFocus(null)
    setTab(next)
  }

  const list =
    !me || !unit ? null : tab === 'inbox' ? (
      <Inbox state={s} me={me} onOpen={setOpen} openId={open} />
    ) : tab === 'overview' ? (
      <Overview state={s} onOpen={setOpen} openId={open} />
    ) : null
  const detail = me && open ? <Detail state={s} me={me} roundId={open} onBack={() => setOpen(null)} /> : null

  const tree = me ? (
    <OrgTree
      state={s}
      me={me}
      focus={focus}
      onFocus={(f) => {
        setOpen(null)
        setFocus(f)
      }}
    />
  ) : null

  return (
    <div className={wide ? 'app wide' : 'app'}>
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ⇅
          </span>
          <span>Infotrain</span>
        </div>
        <p className="demo-note">{t('demoNote', { org: s.org.name })}</p>
        {me && isOrganizer(s.org, me) && (
          // Verwaltung (D-011): Organisationsstruktur hinter dem Zahnrad statt als Bereich, nur für Sekretariat und GL-Leitung
          <button
            className={'icon settings' + (tab === 'structure' ? ' on' : '')}
            aria-label={t('settings')}
            title={t('settings')}
            aria-current={tab === 'structure' ? 'page' : undefined}
            onClick={() => go('structure')}
          >
            <Settings size={22} />
          </button>
        )}
        <ViewAs
          org={s.org}
          value={me?.id ?? ''}
          onChange={() => {
            setOpen(null)
            setFocus(null)
          }}
        />
      </header>
      <nav className="tabs" aria-label={t('navLabel')}>
        {(['inbox', 'compose', 'overview'] as const)
          // Neue Runde und Alle Runden nur für Sekretariat und GL-Leitung: andere sehen nichts über ihrer Stufe (D-011)
          .filter((k) => k === 'inbox' || (me && isOrganizer(s.org, me)))
          .map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
            {t(`tab_${k}`)}
          </button>
        ))}
      </nav>
      {wide ? (
        <aside className="side">{tree}</aside>
      ) : (
        <details className="side-mobile">
          <summary>{t('showOrgTree')}</summary>
          {tree}
        </details>
      )}
      <main className={wide && list && !focus ? 'split' : undefined}>
        {!me || !unit ? (
          <p className="empty">{t('noPeople')}</p>
        ) : focus ? (
          <Insight state={s} me={me} focus={focus} onClose={() => setFocus(null)} />
        ) : wide && list ? (
          <>
            <div className="list-pane">{list}</div>
            <div className="detail-pane">{detail ?? <p className="empty pick">{t('pickMessage')}</p>}</div>
          </>
        ) : detail ? (
          detail
        ) : list ? (
          list
        ) : tab === 'compose' ? (
          <Compose
            state={s}
            me={me}
            onDone={() => {
              setTab('inbox')
            }}
          />
        ) : (
          <Structure state={s} />
        )}
      </main>
    </div>
  )
}
