// „Mit Details“ (D-030): der ganze Bericht ab der eigenen Einheit, nach Hierarchie gegliedert. Jede Einheit hat ihren Stand
// an der einklappbaren Überschrift, darunter ihre eigenen Punkte (Sammelrunde: mit „weitergegeben“ / „weggelassen“)
// und wer darin noch etwas tun muss. Oben eine Zeile „Wartet auf: …“. Ersetzt die frühere Ansicht „Hierarchie“ (D-016).
import { t } from '../i18n'
import { insight, isDone, todoIn, waitingFor } from '../lib/flow'
import { childrenOf, membersOf, unitById, type Person, type Round, type State, type Unit } from '../lib/model'
import { StateChip } from './bits'
import { personName } from './format'
import { Md } from './Md'
import { Questions } from './Questions'

export function AllView({ state, me, r }: { state: State; me: Person; r: Round }) {
  const top = unitById(state.org, me.unitId)
  if (!top) return null
  const waiting = waitingFor(state, r, top.id)
  return (
    <div className="all-view">
      <p className={'status' + (waiting.length ? '' : ' ok')}>
        {waiting.length ? t('waitingFor', { names: waiting.map((p) => p.name).join(', ') }) : t('nobodyWaiting')}
      </p>
      <article className="report">
        <Section state={state} me={me} r={r} unit={top} depth={0} />
      </article>
    </div>
  )
}

function Section({ state, me, r, unit, depth }: { state: State; me: Person; r: Round; unit: Unit; depth: number }) {
  const level = state.org.levels.find((l) => l.id === unit.levelId)?.name ?? ''
  const entry = insight(state, unit.id, undefined, r.id)[0]
  // Sammelrunde: nur eigene Punkte der Einheit; Weitergegebenes von unten steht bei der Einheit darunter
  const points = (entry?.points ?? []).filter((p) => r.direction === 'down' || !p.src)
  const people = membersOf(state.org, unit.id).sort((a, b) => Number(b.lead) - Number(a.lead))
  const H = depth === 0 ? 'h3' : depth === 1 ? 'h4' : 'h5'
  return (
    <details open className={`all-sec d${Math.min(depth, 3)}`}>
      <summary>
        <H>
          {unit.name}
          {level !== unit.name && <span className="tree-level"> {level}</span>}
        </H>
        {entry && <StateChip state={state} round={r} unitId={unit.id} />}
      </summary>
      <p className="all-people">
        {people.map((p, i) => {
          const todo = todoIn(state, p, r.id)
          return (
            <span key={p.id}>
              {i > 0 && ' · '}
              {personName(p)}
              {todo && <span className="tree-count">{t(`todo_${todo}`)}</span>}
              {isDone(r, p) && <span className="tree-done">{t('personDone')}</span>}
            </span>
          )
        })}
      </p>
      {points.length > 0 ? (
        <ul className="report-points">
          {points.map((p) => (
            <li key={p.id} tabIndex={-1} className={p.forwarded === false ? 'dropped' : ''}>
              {/* Rückfragen nur in der Sammelrunde: dort steht jeder Punkt genau einmal (Verteilrunde: dieselbe ID in jeder Einheit) */}
              {r.direction === 'up' && <Questions state={state} me={me} r={r} pointId={p.id} />}
              <span>
                <Md
                  text={p.text}
                  tail={
                    <>
                      {p.from && r.direction === 'up' && <span className="by"> · {p.from}</span>}
                      {p.revised ? <span className="edited"> {t('revised')}</span> : p.edited && <span className="edited"> {t('edited')}</span>}
                      {p.forwarded !== null && <span className={`fwd fwd-${p.forwarded}`}>{t(p.forwarded ? 'fwd_true' : 'fwd_false')}</span>}
                    </>
                  }
                />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="report-missing">{t(entry ? 'noPointsYet' : 'notReached')}</p>
      )}
      {childrenOf(state.org, unit.id).map((c) => (
        <Section key={c.id} state={state} me={me} r={r} unit={c} depth={depth + 1} />
      ))}
    </details>
  )
}
