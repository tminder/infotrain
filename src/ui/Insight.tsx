// Einblick (D-013): Vorgesetzte sehen, was in einer Einheit oder von einer Person darunter in den Runden vorliegt,
// auch Punkte, die nicht weitergegeben wurden. Wechselt nicht „Ansehen als“.
import { X } from 'lucide-react'
import { t } from '../i18n'
import { Md } from './Md'
import { canSee, insight, today } from '../lib/flow'
import { personById, unitLabel, type Person, type State } from '../lib/model'
import { StateChip } from './bits'
import { fmtDate } from './format'
import { Report } from './Report'

export type Focus = { kind: 'unit' | 'person'; id: string }

export function Insight({ state, me, focus, roundId, onClose }: { state: State; me: Person; focus: Focus; roundId: string; onClose: () => void }) {
  const person = focus.kind === 'person' ? personById(state.org, focus.id) : undefined
  const unitId = person ? person.unitId : focus.id
  if (!canSee(state, me, unitId)) return null
  const entries = insight(state, unitId, person?.id, roundId)
  const now = today()
  return (
    <section className="insight">
      <div className="insight-head">
        <h2 className="title">
          {person ? t('insightPerson', { name: person.name, unit: unitLabel(state.org, unitId) }) : t('insightUnit', { unit: unitLabel(state.org, unitId) })}
        </h2>
        <button className="icon" aria-label={t('close')} onClick={onClose}>
          <X size={18} />
        </button>
      </div>
      <p className="hint">{t('insightHint')}</p>
      {entries.length === 0 && <p className="empty">{t('insightEmpty')}</p>}
      <ul className="cards">
        {entries.map(({ round, station, points, deadline }) => (
          <li key={round.id} className="insight-round">
            <span className="meta">
              <StateChip state={state} round={round} unitId={station.unitId} />
              {deadline && station.state === 'open' && (
                <>
                  {' · '}
                  <span className={deadline < now ? 'late' : ''}>
                    {t('deadline', { date: fmtDate(deadline) })}
                    {deadline < now && ` (${t('overdue')})`}
                  </span>
                </>
              )}
            </span>
            {round.direction === 'up' && !person ? (
              <Report state={state} me={me} r={round} unitId={unitId} />
            ) : points.length === 0 ? (
              <p className="empty">{t('noPointsYet')}</p>
            ) : (
              <article className="report">
                {round.direction === 'down' && <h3 className="report-title">{t('reportMeeting', { date: fmtDate(round.date) })}</h3>}
                <ul className="points">
                {points.map((p) => (
                  <li key={p.id} className={p.forwarded === false ? 'dropped' : ''}>
                    <span>
                      {p.from && !person && <b>{p.from}: </b>}
                      <Md text={p.text} />
                    </span>
                    {p.forwarded !== null && <span className={`fwd fwd-${p.forwarded}`}>{t(p.forwarded ? 'fwd_true' : 'fwd_false')}</span>}
                  </li>
                ))}
                </ul>
              </article>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
