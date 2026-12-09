import { useState } from 'react'
import { t } from './i18n'
import { personById, unitById } from './lib/model'
import { useStore, useViewAs } from './lib/store'
import { Compose } from './ui/Compose'
import { Detail } from './ui/Detail'
import { Inbox } from './ui/Inbox'
import { Structure } from './ui/Structure'
import { ViewAs } from './ui/ViewAs'
import { Overview } from './ui/Overview'

type Tab = 'inbox' | 'compose' | 'overview' | 'structure'

export default function App() {
  const s = useStore()
  const viewAs = useViewAs()
  const [tab, setTab] = useState<Tab>('inbox')
  const [open, setOpen] = useState<string | null>(null)
  const me = personById(s.org, viewAs) ?? s.org.people[0]
  const unit = me && unitById(s.org, me.unitId)

  const go = (next: Tab) => {
    setOpen(null)
    setTab(next)
  }

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ⇅
          </span>
          <span>Infotrain</span>
        </div>
        <ViewAs org={s.org} value={me?.id ?? ''} onChange={() => setOpen(null)} />
      </header>
      <p className="demo-note">{t('demoNote', { org: s.org.name })}</p>
      <nav className="tabs" aria-label={t('navLabel')}>
        {(['inbox', 'compose', 'overview', 'structure'] as Tab[]).map((k) => (
          <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => go(k)}>
            {t(`tab_${k}`)}
          </button>
        ))}
      </nav>
      <main>
        {!me || !unit ? (
          <p className="empty">{t('noPeople')}</p>
        ) : open ? (
          <Detail state={s} me={me} messageId={open} onBack={() => setOpen(null)} />
        ) : tab === 'inbox' ? (
          <Inbox state={s} me={me} onOpen={setOpen} />
        ) : tab === 'compose' ? (
          <Compose
            state={s}
            me={me}
            onDone={() => {
              setTab('inbox')
            }}
          />
        ) : tab === 'overview' ? (
          <Overview state={s} onOpen={setOpen} />
        ) : (
          <Structure state={s} />
        )}
      </main>
    </div>
  )
}
