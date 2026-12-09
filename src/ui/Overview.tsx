// Alle Meldungen der Demo-Firma mit Stand (D-006): zeigt beim Testen, wo eine Meldung gerade steht.
import { t } from '../i18n'
import { unitLabel, type State } from '../lib/model'
import { store } from '../lib/store'
import { KindBadge } from './bits'

export function Overview({ state, onOpen }: { state: State; onOpen: (id: string) => void }) {
  return (
    <section>
      <p className="hint">{t('overviewHint')}</p>
      <ul className="cards">
        {state.messages.map((m) => {
          const waiting = m.hops.filter((h) => h.state === 'new').map((h) => unitLabel(state.org, h.unitId))
          return (
            <li key={m.id}>
              <button
                className="card"
                onClick={() => {
                  // Aus Sicht der Person öffnen, bei der die Meldung gerade wartet: sonst aus Sicht des Absenders
                  const at = m.hops.find((h) => h.state === 'new')?.unitId ?? m.originUnitId
                  const who = state.org.people.find((p) => p.unitId === at && p.lead) ?? state.org.people.find((p) => p.id === m.authorId)
                  if (who) store.setViewAs(who.id)
                  onOpen(m.id)
                }}
              >
                <KindBadge kind={m.kind} />
                <strong>{m.title}</strong>
                <span className="meta">{waiting.length ? t('waitingAt', { units: waiting.join(', ') }) : t('nothingWaiting')}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
