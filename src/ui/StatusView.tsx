// „Stand“ (D-030, D-045, D-066): Organigramm der Einheiten ab der eigenen, je eine Zeile mit Stand (offen / erledigt), Personen
// und einer Zusammenfassung. Aufgeklappt nur, was die Einheit selbst verändert hat, damit sich nichts wiederholt:
// Sammelrunde = eigene Punkte (mit „weitergegeben“ / „weggelassen“ und Rückfragen), Verteilrunde = ergänzt / weggelassen.
// Den ganzen Inhalt zeigt der Bericht. Ersetzt die frühere Ansicht „Hierarchie“ (D-016).
import { t } from '../i18n'
import { deadlineOf, stationOf, today, unitChanges, unitDone, type InsightPoint } from '../lib/flow'
import { childrenOf, membersOf, unitById, type Person, type Round, type State, type Unit } from '../lib/model'
import { StateChip } from './bits'
import { fmtDue, personName } from './format'
import { Md } from './Md'
import { Marks } from './PointMarks'
import { Questions } from './Questions'

export function StatusView({ state, me, r }: { state: State; me: Person; r: Round }) {
  const top = unitById(state.org, me.unitId)
  if (!top) return null
  const kids = childrenOf(state.org, top.id)
  // Organigramm (D-066): eigene Einheit oben, die Einheiten darunter als Spalten nebeneinander, in jeder Spalte die
  // weiteren Stufen untereinander als Baum. Ist der Platz zu schmal (Handy), stehen die Spalten untereinander.
  return (
    <article className="report status-view">
      <div className={'org-top' + (kids.length ? ' has-kids' : '')}>
        <Row state={state} me={me} r={r} unit={top} depth={0} />
      </div>
      {kids.length > 0 && (
        <div className="org-cols" style={{ '--n': kids.length } as React.CSSProperties}>
          {kids.map((c) => (
            <div key={c.id} className="org-col">
              <Rows state={state} me={me} r={r} unit={c} depth={1} base={1} rails={[]} last />
            </div>
          ))}
        </div>
      )}
    </article>
  )
}

type RowProps = { state: State; me: Person; r: Round; unit: Unit; depth: number }
/**
 * Baum in einer Spalte (D-066): `base` = Tiefe der Spaltenspitze (ohne Linien), `rails` = je Stufe darüber, ob dort die
 * Linie weiterläuft (es folgen noch Geschwister); `last` = letzte Einheit ihrer Ebene
 */
type TreeProps = RowProps & { base: number; rails: boolean[]; last: boolean }

/** Flach statt verschachtelt: Zuklappen einer Einheit versteckt nicht die Einheiten darunter; Linien zeigen trotzdem den Baum (D-066) */
function Rows({ base, rails, last, ...props }: TreeProps) {
  const kids = childrenOf(props.state.org, props.unit.id)
  return (
    <>
      <div className={'tree-row' + (kids.length ? ' has-kids' : '')}>
        {props.depth > base && (
          <span className="tree-guides" aria-hidden="true">
            {rails.map((on, i) => (
              <span key={i} className={'tree-g' + (on ? ' rail' : '')} />
            ))}
            <span className={'tree-g ' + (last ? 'elbow' : 'tee')} />
          </span>
        )}
        <Row {...props} />
      </div>
      {kids.map((c, i) => (
        <Rows
          key={c.id}
          {...props}
          unit={c}
          depth={props.depth + 1}
          base={base}
          rails={props.depth > base ? [...rails, !last] : []}
          last={i === kids.length - 1}
        />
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
  // Frist bei jeder Einheit (D-046); rot, wenn sie vorbei ist und die Einheit noch sammelt
  const due = deadlineOf(state, r, unit.id)
  const overdue = !!due && due < today() && !unitDone(state, r, unit.id)
  const people = membersOf(state.org, unit.id).sort((a, b) => Number(b.lead) - Number(a.lead))
  const H = depth === 0 ? 'h3' : depth === 1 ? 'h4' : 'h5'
  const head = (
    <>
      <span className="status-line">
        <H>
          {unit.name}
          {level !== unit.name && <span className="tree-level"> {level}</span>}
        </H>
        <StateChip state={state} round={r} unitId={unit.id} />
        {due && <span className={'status-due' + (overdue ? ' late' : '')}>{t('deadline', { date: fmtDue(due) })}</span>}
        {summary && <span className="status-sum">{summary}</span>}
      </span>
      <span className="all-people">
        {/* Stand nur pro Einheit (D-045); wer noch etwas tun muss, steht oben unter „Wartet auf“ */}
        {people.map((p) => personName(p)).join(' · ')}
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
                  {/* Nur „weggelassen“ markieren; weitergegeben ist der Normalfall (D-054) */}
                  {r.direction === 'up' && p.forwarded === false && <span className="fwd fwd-false">{t('fwd_false')}</span>}
                </>
              }
            />
          </span>
        </li>
      ))}
    </ul>
  )
}
