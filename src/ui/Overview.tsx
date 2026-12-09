// Alle Runden der Demo-Firma mit Stand (D-006): zeigt beim Testen, wo eine Runde gerade wartet.
import { t } from '../i18n'
import { isOrganizer, topUnit, unitLabel, type State } from '../lib/model'
import { store } from '../lib/store'
import { DirBadge } from './bits'
import { fmtDate } from './format'

export function Overview({ state, onOpen, openId }: { state: State; onOpen: (id: string) => void; openId?: string | null }) {
  const top = topUnit(state.org)
  return (
    <section>
      <p className="hint">{t('overviewHint')}</p>
      <ul className="cards">
        {state.rounds.map((r) => {
          const open = r.stations.filter((x) => x.state === 'open' && x.unitId !== top?.id)
          return (
            <li key={r.id}>
              <button
                className={'card' + (openId === r.id ? ' on' : '')}
                onClick={() => {
                  // Aus Sicht der Leitung öffnen, bei der die Runde wartet (unterste zuerst bei der Sammelrunde), sonst Sekretariat
                  const at = r.direction === 'up' ? open.at(-1) : open[0]
                  const who =
                    (at && state.org.people.find((p) => p.unitId === at.unitId && p.lead)) ??
                    state.org.people.find((p) => p.id === r.createdBy) ??
                    state.org.people.find((p) => isOrganizer(state.org, p))
                  if (who) store.setViewAs(who.id)
                  onOpen(r.id)
                }}
              >
                <DirBadge dir={r.direction} />
                <strong>{r.title}</strong>
                <span className="meta">
                  {t('meetingOn', { date: fmtDate(r.date) })} ·{' '}
                  {open.length ? t('waitingAt', { units: open.map((x) => unitLabel(state.org, x.unitId)).join(', ') }) : t('nothingWaiting')}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
