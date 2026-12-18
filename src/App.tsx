import { ArrowLeft, Plus, Settings } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { t } from './i18n'
import { inbox } from './lib/flow'
import { canManage, canStartRounds, personById, unitById } from './lib/model'
import { useStore, useViewAs } from './lib/store'
import { Compose } from './ui/Compose'
import { Detail, type View } from './ui/Detail'
import { Inbox } from './ui/Inbox'
import { Structure } from './ui/Structure'
import { useHost } from './ui/host'
import { ViewAs } from './ui/ViewAs'

type Tab = 'inbox' | 'compose' | 'structure'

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

// Geöffnete Runde in der Adresse (D-015): #/runde/<id> (Bericht) oder #/runde/<id>/stand (Stand, D-030),
// damit sich eine Runde verlinken und mit Zurück verlassen lässt. Alte Links auf /alles und /hierarchie öffnen „Stand“.
const ROUTE = /^#\/runde\/([^/?#]+)(?:\/(stand|alles|hierarchie))?/
type Open = { id: string; view: View } | null
function roundFromUrl(): Open {
  const m = location.hash.match(ROUTE)
  return m ? { id: decodeURIComponent(m[1]), view: m[2] ? 'stand' : 'team' } : null
}

export default function App() {
  const s = useStore()
  const viewAs = useViewAs()
  const host = useHost()
  const wide = useWide()
  const [tab, setTab] = useState<Tab>('inbox')
  const [route, setRoute] = useState<Open>(roundFromUrl)
  const open = route?.id ?? null
  const setOpen = (id: string | null, view: View = 'team') => {
    setRoute(id ? { id, view } : null)
    const hash = id ? `#/runde/${encodeURIComponent(id)}${view === 'stand' ? '/stand' : ''}` : ''
    if (location.hash !== hash) history.pushState(null, '', hash || location.pathname + location.search)
  }
  useEffect(() => {
    const sync = () => setRoute(roundFromUrl())
    window.addEventListener('popstate', sync)
    window.addEventListener('hashchange', sync)
    return () => {
      window.removeEventListener('popstate', sync)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  // Teams-App: nur die angemeldete Person, nie ersatzweise jemand anderes (D-077)
  const me = personById(s.org, viewAs) ?? (host.mode === 'demo' ? s.org.people[0] : undefined)
  const unit = me && unitById(s.org, me.unitId)

  // Neue Runde: wer Runden starten darf (D-042) · Verwaltung: Sekretariat und Leitung oben
  const allowed = tab === 'inbox' || (me && (tab === 'compose' ? canStartRounds(s.org, me) : canManage(s.org, me)))
  if (!allowed) setTab('inbox')

  const go = (next: Tab) => {
    setOpen(null)
    setTab(next)
  }

  const list =
    !me || !unit ? null : tab === 'inbox' ? (
      <Inbox state={s} me={me} onOpen={setOpen} openId={open} />
    ) : null
  const detail =
    me && route ? (
      <Detail
        key={`${route.id}-${me.id}`}
        state={s}
        me={me}
        roundId={route.id}
        view={route.view}
        onView={(v) => setOpen(route.id, v)}
        onBack={() => setOpen(null)}
      />
    ) : null

  return (
    <div className={wide ? 'app wide' : 'app'}>
      <header className="top">
        {/* Klick auf den Namen führt zurück zum Eingang. In Teams zeigt Teams Logo und Namen schon selbst (D-076) */}
        {host.mode !== 'teams' && (
          <button className="brand" onClick={() => go('inbox')}>
            <span className="logo" aria-hidden="true">
              ⇅
            </span>
            <span>Infotrain</span>
          </button>
        )}
        {/* Neue Runde: wer Runden starten darf (D-042); Verwaltung: alle der obersten Einheit (D-011). Keine Tabs, der Eingang ist die Startseite */}
        {me && canStartRounds(s.org, me) && (
          <button className={'new-round' + (tab === 'compose' ? ' on' : '')} aria-current={tab === 'compose' ? 'page' : undefined} aria-label={t('tab_compose')} title={t('tab_compose')} onClick={() => go('compose')}>
            <Plus size={16} aria-hidden="true" />
            <span className="new-round-label">{t('tab_compose')}</span>
          </button>
        )}
        {me && canManage(s.org, me) && (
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
        {host.account ?? (
        <ViewAs
          org={s.org}
          value={me?.id ?? ''}
          // Geöffnete Runde bleiben, wenn die neue Person sie auch sieht (D-040)
          onChange={(id) => {
            const next = personById(s.org, id)
            if (!route || !next || !inbox(s, next).some((e) => e.round.id === route.id)) setOpen(null)
          }}
        />
        )}
      </header>
      {tab !== 'inbox' && (
        <button className="back" onClick={() => go('inbox')}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t('toInbox')}
        </button>
      )}
      {host.banner?.()}
      <main className={wide && list ? 'split' : undefined}>
        {!me || !unit ? (
          (host.noUnit?.() ?? <p className="empty">{t('noPeople')}</p>)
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
            // Neue Runde gleich öffnen: in der Verteilrunde werden die Punkte dort geschrieben (D-043)
            onDone={(id) => {
              setTab('inbox')
              if (id) setOpen(id)
            }}
          />
        ) : (
          <Structure state={s} />
        )}
      </main>
    </div>
  )
}
