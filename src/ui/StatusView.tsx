// „Stand“ (D-030, D-045, D-066): Organigramm der Einheiten ab der eigenen, je eine Zeile mit Stand (offen / erledigt),
// Frist, Anzahl eigener Punkte und Personen. Keine Punkte: den Inhalt zeigt der Bericht.
import { t } from '../i18n'
import { deadlineOf, stationOf, today, unitDone } from '../lib/flow'
import { childrenOf, levelNameOf, membersOf, unitById, type Person, type Round, type State, type Unit } from '../lib/model'
import { StateChip } from './bits'
import { fmtDue, personName } from './format'

export function StatusView({ state, me, r }: { state: State; me: Person; r: Round }) {
  const top = unitById(state.org, me.unitId)
  if (!top) return null
  const all = childrenOf(state.org, top.id)
  // Stabsstellen (D-067) hängen seitlich an der Linie zwischen der eigenen Einheit und den Spalten
  const staff = all.filter((u) => u.staff)
  const kids = all.filter((u) => !u.staff)
  // Organigramm (D-066): eigene Einheit oben, die Einheiten darunter als Spalten nebeneinander, in jeder Spalte die
  // weiteren Stufen untereinander als Baum. Ist der Platz zu schmal (Handy), stehen die Spalten untereinander.
  return (
    <article className="report status-view">
      <div className={'org-top' + (all.length ? ' has-kids' : '')}>
        <Row state={state} me={me} r={r} unit={top} depth={0} />
      </div>
      {staff.length > 0 && (
        <div className={'org-staff' + (kids.length ? ' has-cols' : '')}>
          {staff.map((c) => (
            <div key={c.id} className="org-staff-unit">
              <Row state={state} me={me} r={r} unit={c} depth={1} />
            </div>
          ))}
        </div>
      )}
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

function Row({ state, r, unit, depth }: RowProps) {
  const level = levelNameOf(state.org, unit, t('staffUnit'))
  // Nur der Stand, keine Punkte (D-030); in der Sammelrunde zählt, wie viele eigene Punkte die Einheit hat
  const own = r.direction === 'up' ? (stationOf(r, unit.id)?.points ?? []).filter((p) => !p.src && !p.withdrawn).length : 0
  // Frist bei jeder Einheit (D-046); rot, wenn sie vorbei ist und die Einheit noch sammelt
  const due = deadlineOf(state, r, unit.id)
  const overdue = !!due && due < today() && !unitDone(state, r, unit.id)
  const people = membersOf(state.org, unit.id).sort((a, b) => Number(b.lead) - Number(a.lead))
  const H = depth === 0 ? 'h3' : depth === 1 ? 'h4' : 'h5'
  return (
    <div className={`status-row d${Math.min(depth, 3)}`}>
      <div className="status-head">
        <span className="status-line">
          <H>
            {unit.name}
            {level !== unit.name && <span className="tree-level"> {level}</span>}
          </H>
          <StateChip state={state} round={r} unitId={unit.id} />
          {due && <span className={'status-due' + (overdue ? ' late' : '')}>{t('deadline', { date: fmtDue(due) })}</span>}
          {own > 0 && <span className="status-sum">{t('statusOwn', { n: own })}</span>}
        </span>
        <span className="all-people">
          {/* Stand nur pro Einheit (D-045); wer noch etwas tun muss, steht oben unter „Wartet auf“ */}
          {people.map((p) => personName(p)).join(' · ')}
        </span>
      </div>
    </div>
  )
}
