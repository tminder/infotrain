// Eine Runde aus Sicht der gewählten Person (D-012): beitragen, auswählen, weitergeben, Fristen.
import { ArrowLeft, Printer } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import { addPoint, deadlineOf, hold, missing, passOn, setDeadline, stationOf, today } from '../lib/flow'
import { childrenOf, isBottom, isOrganizer, personById, subtree, unitById, unitLabel, type Person, type Round, type State, type Station } from '../lib/model'
import { store } from '../lib/store'
import { DirBadge } from './bits'
import { Report } from './Report'
import { fmtDate, unitName } from './format'

export function Detail({ state, me, roundId, onBack }: { state: State; me: Person; roundId: string; onBack: () => void }) {
  const r = state.rounds.find((x) => x.id === roundId)
  if (!r) return null
  const st = stationOf(r, me.unitId)
  const author = personById(state.org, r.createdBy)
  return (
    <section className="detail">
      <button className="back no-print" onClick={onBack}>
        <ArrowLeft size={18} aria-hidden="true" />
        {t('back')}
      </button>
      <div className="row spread">
        <DirBadge dir={r.direction} />
        <button className="link no-print" onClick={() => window.print()}>
          <Printer size={16} aria-hidden="true" />
          {t('print')}
        </button>
      </div>
      <h2 className="title">{r.title}</h2>
      <p className="meta">
        {t('meetingOn', { date: fmtDate(r.date) })} · {t('startedBy', { name: author?.name ?? '–' })}
      </p>
      {r.direction === 'up' && isOrganizer(state.org, me) && r.date >= today() && <Deadlines state={state} me={me} r={r} />}
      {!st ? (
        <p className="empty">{t('notAtYourUnit')}</p>
      ) : r.direction === 'up' ? (
        <Collect key={`${st.unitId}-${st.state}-${st.points.length}`} state={state} me={me} r={r} st={st} />
      ) : (
        <Distribute key={`${st.unitId}-${st.state}`} state={state} me={me} r={r} st={st} />
      )}
      <Path state={state} me={me} r={r} />
    </section>
  )
}

function Points({ st, deciding, keep, toggle }: { st: Station; deciding: boolean; keep: string[]; toggle: (id: string) => void }) {
  if (!st.points.length) return <p className="empty">{t('noPointsYet')}</p>
  return (
    <ul className="points">
      {st.points.map((p) => {
        const body = (
          <span>
            {p.from && <b>{p.from}: </b>}
            {p.text}
          </span>
        )
        return (
          <li key={p.id} className={deciding && !keep.includes(p.id) ? 'dropped' : ''}>
            {deciding ? (
              <label>
                <input type="checkbox" checked={keep.includes(p.id)} onChange={() => toggle(p.id)} />
                {body}
              </label>
            ) : (
              body
            )}
          </li>
        )
      })}
    </ul>
  )
}

function useKeep(st: Station) {
  const [keep, setKeep] = useState<string[]>(st.points.map((p) => p.id))
  return [keep, (id: string) => setKeep((k) => (k.includes(id) ? k.filter((x) => x !== id) : [...k, id]))] as const
}

/** Sammelrunde: Punkte beitragen; Leitung wählt aus und gibt an die übergeordnete Einheit weiter */
function Collect({ state, me, r, st }: { state: State; me: Person; r: Round; st: Station }) {
  const [keep, toggle] = useKeep(st)
  const [text, setText] = useState('')
  const unit = unitById(state.org, st.unitId)
  const parent = unit?.parentId ? unitById(state.org, unit.parentId) : undefined
  const parentSt = parent && stationOf(r, parent.id)
  const open = st.state === 'open'
  const deciding = open && me.lead && !!parent && parentSt?.state === 'open'
  const deadline = deadlineOf(state, r, st.unitId)
  const late = missing(state, r, st.unitId)

  return (
    <>
      {deadline && open && (
        <p className={'meta' + (deadline < today() ? ' late' : '')}>
          {t('deadline', { date: fmtDate(deadline) })}
          {deadline < today() && ` (${t('overdue')})`}
        </p>
      )}
      {childrenOf(state.org, st.unitId).length > 0 && open && (
        <p className="meta">{late.length ? t('missingTitle', { units: late.map((id) => unitName(state.org, id)).join(', ') }) : t('allIn')}</p>
      )}
      {open && parent && <p className="hint">{t(me.lead ? 'hintUp' : 'hintContribute')}</p>}
      <Report state={state} r={r} unitId={st.unitId} select={deciding ? { keep, toggle } : undefined} />
      {open && parent && parentSt?.state === 'open' && (
        <form
          className="add-inline"
          onSubmit={(e) => {
            e.preventDefault()
            store.set((s) => addPoint(s, r.id, me.id, text))
            setText('')
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('yourPoint')} aria-label={t('yourPoint')} />
          <button type="submit" disabled={!text.trim()}>
            {t('addPointBtn')}
          </button>
        </form>
      )}
      {open && parent && parentSt?.state !== 'open' && <p className="status">{t('parentClosed', { unit: parent.name })}</p>}
      {deciding && (
        <div className="actions">
          <button className="primary" disabled={!keep.length} onClick={() => store.set((s) => passOn(s, r.id, st.unitId, keep))}>
            {t('passTo', { names: parent.name })}
          </button>
          <button onClick={() => store.set((s) => hold(s, r.id, st.unitId))}>{t('hold')}</button>
        </div>
      )}
      {st.state === 'passed' && <p className="status">{t('statePassedUp')}</p>}
      {st.state === 'held' && <p className="status">{t('stateHeld')}</p>}
    </>
  )
}

/** Verteilrunde: Leitung lässt Vertrauliches weg und gibt nach unten weiter; Mitglieder lesen die weitergegebene Fassung */
function Distribute({ state, me, r, st }: { state: State; me: Person; r: Round; st: Station }) {
  const [keep, toggle] = useKeep(st)
  const unit = unitById(state.org, st.unitId)
  const deciding = st.state === 'open' && me.lead
  if (!me.lead && st.state !== 'passed') return <p className="empty">{t('notAtYourUnit')}</p>
  const targets = unit && !isBottom(state.org, unit) ? childrenOf(state.org, unit.id).map((u) => u.name) : []
  return (
    <>
      {deciding && <p className="hint">{t('hintDown')}</p>}
      <article className="report">
        <h3 className="report-title">{t('reportMeeting', { date: fmtDate(r.date) })}</h3>
        <Points st={st} deciding={deciding} keep={keep} toggle={toggle} />
      </article>
      {deciding && (
        <div className="actions">
          <button className="primary" disabled={!keep.length} onClick={() => store.set((s) => passOn(s, r.id, st.unitId, keep))}>
            {targets.length ? t('passTo', { names: targets.join(', ') }) : t('passMembers')}
          </button>
          <button onClick={() => store.set((s) => hold(s, r.id, st.unitId))}>{t('hold')}</button>
        </div>
      )}
      {st.state === 'held' && <p className="status">{t('stateHeld')}</p>}
    </>
  )
}

/** Sekretariat: Fristen dieser Sammelrunde pro Stufe anpassen (D-012) */
function Deadlines({ state, me, r }: { state: State; me: Person; r: Round }) {
  return (
    <div className="deadlines">
      <h3>{t('deadlinesTitle')}</h3>
      {state.org.levels
        .filter((l) => l.id in r.deadlines)
        .map((l) => (
          <label key={l.id} className="field inline">
            <span>{t('deadlineFor', { level: l.name })}</span>
            <input
              type="date"
              value={r.deadlines[l.id]}
              max={r.date}
              onChange={(e) => store.set((s) => setDeadline(s, r.id, me.id, l.id, e.target.value))}
            />
          </label>
        ))}
    </div>
  )
}

/** Stand der Runde in der eigenen Einheit und darunter (nichts darüber, D-011) */
function Path({ state, me, r }: { state: State; me: Person; r: Round }) {
  const units = subtree(state.org, me.unitId).filter((u) => stationOf(r, u.id))
  if (units.length < 2) return null
  const render = (unitId: string) => {
    const st = stationOf(r, unitId)!
    const kids = childrenOf(state.org, unitId).filter((u) => stationOf(r, u.id))
    return (
      <li key={unitId}>
        {/* Oberste Einheit der Sammelrunde gibt nicht weiter: dort liegt der Input */}
        {r.direction === 'up' && !unitById(state.org, unitId)?.parentId ? (
          <span className="state s-passed">{t('state_input')}</span>
        ) : (
          <span className={`state s-${st.state}`}>{t(st.state === 'open' ? `state_open_${r.direction}` : `state_${st.state}`)}</span>
        )} {unitLabel(state.org, unitId)} · {t('points', { n: st.points.length })}
        {kids.length > 0 && <ul>{kids.map((k) => render(k.id))}</ul>}
      </li>
    )
  }
  return (
    <div className="path">
      <h3>{t('pathTitle')}</h3>
      <ul>{render(me.unitId)}</ul>
    </div>
  )
}
