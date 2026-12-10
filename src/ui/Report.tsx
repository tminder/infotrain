// Sammelrunde als Bericht (D-014): Input gegliedert nach Abteilungen und Teams, wie ein Dokument.
import { t } from '../i18n'
import { report, stationPointFor, today, type ReportSection } from '../lib/flow'
import { Md } from './Md'
import { unitById, type Person, type Round, type State } from '../lib/model'
import { Questions } from './Questions'
import { fmtDate } from './format'

type Select = { keep: string[]; toggle: (stationPointId: string) => void }

export function Report({ state, me, r, unitId, select }: { state: State; me: Person; r: Round; unitId: string; select?: Select }) {
  const unit = unitById(state.org, unitId)
  const parent = unit?.parentId ? unitById(state.org, unit.parentId) : undefined
  const rep = report(state, r, unitId)
  const empty = !rep.own.length && !rep.children.length
  return (
    <article className="report">
      <h3 className="report-title">
        {parent ? t('reportFromTo', { from: unit?.name ?? '', to: parent.name }) : t('reportTo', { unit: unit?.name ?? '' })}
      </h3>
      {empty ? <p className="empty">{t('noPointsYet')}</p> : <Section state={state} me={me} r={r} station={unitId} sec={rep} depth={0} select={select} />}
    </article>
  )
}

type SectionProps = { state: State; me: Person; r: Round; station: string; sec: ReportSection; depth: number; select?: Select }

function Section({ state, me, r, station, sec, depth, select }: SectionProps) {
  const unit = unitById(state.org, sec.unitId)
  const level = state.org.levels.find((l) => l.id === unit?.levelId)?.name ?? ''
  const H = depth === 0 ? null : depth === 1 ? 'h4' : 'h5'
  return (
    <section className={`report-sec d${Math.min(depth, 3)}`}>
      {H && <H>{t('reportFrom', { level, unit: unit?.name ?? '' })}</H>}
      {depth > 0 && !sec.own.length && !sec.children.length && (
        <p className={'report-missing' + (sec.state === 'open' && sec.deadline && sec.deadline < today() ? ' late' : '')}>
          {sec.state === 'held'
            ? t('reportHeld')
            : sec.deadline
              ? t('reportMissingDue', { date: fmtDate(sec.deadline) }) + (sec.deadline < today() ? ` (${t('overdue')})` : '')
              : t('reportMissing')}
        </p>
      )}
      {sec.own.length > 0 && (
        <ul className="report-points">
          {sec.own.map((p) => {
            const sp = select ? stationPointFor(r, station, p.id) : undefined
            const on = sp ? select!.keep.includes(sp) : true
            const body = (
              <span>
                <span className={p.withdrawn ? 'struck' : undefined}>
                  <Md text={p.text} />
                </span>
                {p.from && <span className="by"> · {p.from}</span>}
                {p.withdrawn && <span className="by"> · {t('withdrawn')}</span>}
                {p.edited && <span className="edited"> {t('edited')}</span>}
              </span>
            )
            return (
              <li key={p.id} className={select && !on ? 'dropped' : ''}>
                {select && sp && !p.withdrawn ? (
                  <label>
                    <input type="checkbox" checked={on} onChange={() => select.toggle(sp)} />
                    {body}
                  </label>
                ) : (
                  body
                )}
                <Questions state={state} me={me} r={r} pointId={p.id} />
              </li>
            )
          })}
        </ul>
      )}
      {sec.children.map((c) => (
        <Section key={c.unitId} state={state} me={me} r={r} station={station} sec={c} depth={depth + 1} select={select} />
      ))}
    </section>
  )
}
