// „Stand“ (D-030): kompakte Liste der Einheiten ab der eigenen, je eine Zeile mit Stand, Personen mit offenen Aufgaben
// und einer Zusammenfassung. Aufgeklappt nur, was die Einheit selbst verändert hat, damit sich nichts wiederholt:
// Sammelrunde = eigene Punkte (mit „weitergegeben“ / „weggelassen“ und Rückfragen), Verteilrunde = ergänzt / weggelassen.
// Den ganzen Inhalt zeigt der Bericht. Ersetzt die frühere Ansicht „Hierarchie“ (D-016).
import { t } from '../i18n'
import { deadlineOf, isDone, missing, stationOf, today, todoIn, unitChanges, type InsightPoint } from '../lib/flow'
import { childrenOf, membersOf, unitById, type Person, type Round, type State, type Unit } from '../lib/model'
import { StateChip } from './bits'
import { personName } from './format'
import { Md } from './Md'
import { Marks } from './PointMarks'
import { Questions } from './Questions'

export function StatusView({ state, me, r }: { state: State; me: Person; r: Round }) {
  const top = unitById(state.org, me.unitId)
  if (!top) return null
  return (
    <article className="report status-view">
      <Rows state={state} me={me} r={r} unit={top} depth={0} />
    </article>
  )
}

type RowProps = { state: State; me: Person; r: Round; unit: Unit; depth: number }

/** Flach statt verschachtelt: Zuklappen einer Einheit versteckt nicht die Einheiten darunter */
function Rows(props: RowProps) {
  return (
    <>
      <Row {...props} />
      {childrenOf(props.state.org, props.unit.id).map((c) => (
        <Rows key={c.id} {...props} unit={c} depth={props.depth + 1} />
      ))}
    </>
  )
}

function Row({ state, me, r, unit, depth }: RowProps) {
  const level = state.org.levels.find((l) => l.id === unit.levelId)?.name ?? ''
  const st = stationOf(r, unit.id)
  const changes = unitChanges(state, r, unit.id)
  const { dropped } = changes
  // Verteilrunde, oberste Einheit: nur die Punkte mit Rückfragen (der Rest steht im Bericht)
  const asked = r.direction === 'down' && !unit.parentId ? (st?.points ?? []).filter((p) => p.questions?.length) : []
  const added = asked.length ? asked.map((p) => ({ ...p, forwarded: null })) : changes.added
  const left = added.filter((p) => p.forwarded === false).length
  const summary =
    r.direction === 'up'
      ? added.length
        ? [t('statusOwn', { n: added.length }), left ? t('statusDropped', { n: left }) : ''].filter(Boolean).join(' · ')
        : ''
      : asked.length
        ? t('openQuestions', { n: asked.length })
        : added.length || dropped.length
        ? [added.length ? t('statusAdded', { n: added.length }) : '', dropped.length ? t('statusDropped', { n: dropped.length }) : ''].filter(Boolean).join(' · ')
        : st?.state === 'passed' && unit.parentId
          ? t('statusSame')
          : ''
  const people = membersOf(state.org, unit.id).sort((a, b) => Number(b.lead) - Number(a.lead))
  // Bezeichnungen (D-044): Leitung wartet, solange Einheiten darunter noch sammeln (ausser nach der Frist)
  const deadline = r.direction === 'up' ? deadlineOf(state, r, unit.id) : undefined
  const late = !!deadline && deadline < today()
  const below = r.direction === 'up' && missing(state, r, unit.id).length > 0
  const H = depth === 0 ? 'h3' : depth === 1 ? 'h4' : 'h5'
  const head = (
    <>
      <span className="status-line">
        <H>
          {unit.name}
          {level !== unit.name && <span className="tree-level"> {level}</span>}
        </H>
        {st ? <StateChip state={state} round={r} unitId={unit.id} /> : <span className="state s-none">{t('state_notReached')}</span>}
        {summary && <span className="status-sum">{summary}</span>}
      </span>
      <span className="all-people">
        {people.map((p, i) => {
          const todo = todoIn(state, p, r.id)
          return (
            <span key={p.id}>
              {i > 0 && ' · '}
              {personName(p)}
              {todo && (
                <span className="tree-count">{t(todo === 'decide' && below && !late ? 'todo_waitingBelow' : `todo_${todo}`)}</span>
              )}
              {isDone(r, p) && <span className="tree-done">{t('personDone')}</span>}
            </span>
          )
        })}
      </span>
    </>
  )
  const cls = `status-row d${Math.min(depth, 3)}`
  if (!added.length && !dropped.length)
    return (
      <div className={cls}>
        <div className="status-head">{head}</div>
      </div>
    )
  // Sammelrunde offen: dort stehen die Beiträge und Rückfragen. Verteilrunde zu: ergänzt / weggelassen nur bei Bedarf
  return (
    <details className={cls} open={r.direction === 'up'}>
      <summary className="status-head">{head}</summary>
      {added.length > 0 && (
        <>
          {r.direction === 'down' && <p className="status-label">{t(asked.length ? 'askedHead' : 'addedHead')}</p>}
          <List state={state} me={me} r={r} points={added} ask={r.direction === 'up' || asked.length > 0} />
        </>
      )}
      {dropped.length > 0 && (
        <>
          <p className="status-label">{t('droppedHead')}</p>
          <List state={state} me={me} r={r} points={dropped.map((p) => ({ ...p, forwarded: false }))} ask={false} />
        </>
      )}
    </details>
  )
}

function List({ state, me, r, points, ask }: { state: State; me: Person; r: Round; points: InsightPoint[]; ask: boolean }) {
  return (
    <ul className="report-points">
      {points.map((p) => (
        <li key={p.id} tabIndex={-1} className={p.forwarded === false ? 'dropped' : ''}>
          {/* Rückfragen dort, wo der Punkt genau einmal steht: Sammelrunde, Verteilrunde nur bei der obersten Einheit */}
          {ask && <Questions state={state} me={me} r={r} pointId={p.id} />}
          <span>
            <Md
              text={p.text}
              tail={
                <>
                  {p.from && r.direction === 'up' && <span className="by">{'\u00a0· '}{p.from}</span>}
                  <Marks state={state} p={p} />
                  {r.direction === 'up' && p.forwarded !== null && <span className={`fwd fwd-${p.forwarded}`}>{t(p.forwarded ? 'fwd_true' : 'fwd_false')}</span>}
                </>
              }
            />
          </span>
        </li>
      ))}
    </ul>
  )
}
