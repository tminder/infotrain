// Einblick (D-013): Vorgesetzte sehen, was in einer Einheit oder von einer Person darunter in den Runden vorliegt,
// auch Punkte, die nicht weitergegeben wurden. Wechselt nicht „Ansehen als“.
import { X } from 'lucide-react'
import { t } from '../i18n'
import { canSee, insight, today } from '../lib/flow'
import { personById, unitLabel, type Person, type State } from '../lib/model'
import { DirBadge } from './bits'
import { fmtDate } from './format'
import { Report } from './Report'

export type Focus = { kind: 'unit' | 'person'; id: string }

export function Insight({ state, me, focus, onClose }: { state: State; me: Person; focus: Focus; onClose: () => void }) {
  const person = focus.kind === 'person' ? personById(state.org, focus.id) : undefined
  const unitId = person ? person.unitId : focus.id
  if (!canSee(state, me, unitId)) return null
  const entries = insight(state, unitId, person?.id)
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
            <span className="row">
              <DirBadge dir={round.direction} />
              <span className={`state s-${station.state}`}>{t(station.state === 'open' ? `state_open_${round.direction}` : `state_${station.state}`)}</span>
            </span>
            <strong>{round.title}</strong>
            <span className="meta">
              {t('meetingOn', { date: fmtDate(round.date) })}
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
              <Report state={state} r={round} unitId={unitId} />
            ) : points.length === 0 ? (
              <p className="empty">{t('noPointsYet')}</p>
            ) : (
              <ul className="points">
                {points.map((p) => (
                  <li key={p.id} className={p.forwarded === false ? 'dropped' : ''}>
                    <span>
                      {p.from && !person && <b>{p.from}: </b>}
                      {p.text}
                    </span>
                    {p.forwarded !== null && <span className={`fwd fwd-${p.forwarded}`}>{t(p.forwarded ? 'fwd_true' : 'fwd_false')}</span>}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
