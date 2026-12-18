// „Stand“ (D-030, D-045, D-066): eingerückte Liste der Einheiten ab der eigenen, je eine Zeile mit Stand (offen / erledigt),
// Frist und Personen. Keine Punkte: den Inhalt zeigt der Bericht.
import { t } from '../i18n'
import { deadlineOf, today, unitDone } from '../lib/flow'
import { childrenOf, levelNameOf, membersOf, unitById, type Org, type Person, type Round, type State, type Unit } from '../lib/model'
import { StateChip } from './bits'
import { fmtDue, personName } from './format'

/** Reihenfolge der Zeilen (D-066): Einheit, darunter zuerst ihre Stabsstellen (D-067), dann die Einheiten der Linie, jeweils mit allem darunter */
function statusRows(org: Org, top: Unit, depth = 0): { unit: Unit; depth: number }[] {
  const all = childrenOf(org, top.id)
  const kids = [...all.filter((u) => u.staff), ...all.filter((u) => !u.staff)]
  return [{ unit: top, depth }, ...kids.flatMap((c) => statusRows(org, c, depth + 1))]
}

export function StatusView({ state, me, r }: { state: State; me: Person; r: Round }) {
  const top = unitById(state.org, me.unitId)
  if (!top) return null
  // Eingerückte Liste (D-066): alle Zeilen gleich breit, jede Stufe eine Linie links mehr
  return (
    <article className="report status-view">
      <div className="org-list">
        {statusRows(state.org, top).map(({ unit, depth }) => (
          <div key={unit.id} className={'org-item' + (unit.staff ? ' staff' : '')}>
            {depth > 0 && (
              <span className="org-rails" aria-hidden="true">
                {Array.from({ length: depth }, (_, i) => (
                  <span key={i} className="org-rail" />
                ))}
              </span>
            )}
            <Row state={state} r={r} unit={unit} depth={depth} />
          </div>
        ))}
      </div>
    </article>
  )
}

function Row({ state, r, unit, depth }: { state: State; r: Round; unit: Unit; depth: number }) {
  const level = levelNameOf(state.org, unit, t('staffUnit'))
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
        </span>
        <span className="all-people">
          {/* Stand nur pro Einheit (D-045); wer noch etwas tun muss, steht oben unter „Wartet auf“ */}
          {people.map((p) => personName(p)).join(' · ')}
        </span>
      </div>
    </div>
  )
}
