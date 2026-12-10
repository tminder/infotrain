// Eine Runde aus Sicht der gewählten Person (D-012): beitragen, auswählen, weitergeben, Fristen.
import { ArrowLeft, Printer } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { t } from '../i18n'
import { canEditDistribute, canMarkDone, saveDistributePoints, canReopen, canWrite, isDone, notDone, setDone, myPoints, savePoints, type Block, deadlineOf, hold, markAnswersSeen, missing, newAnswers, passOn, reopen, setDeadline, stationOf, today } from '../lib/flow'
import { childrenOf, membersOf, isBottom, isOrganizer, personById, unitById, type Person, type Point, type Round, type State, type Station } from '../lib/model'
import { store } from '../lib/store'
import { DirBadge } from './bits'
import { Md } from './Md'
import { plain } from '../lib/markdown'
import { LazyEditor as PointsEditor } from './LazyEditor'
import { Questions } from './Questions'
import { Report } from './Report'
import { Insight, type Focus } from './Insight'
import { OrgTree } from './OrgTree'
import { fmtDate } from './format'

export type View = 'bericht' | 'hierarchie'

type DetailProps = { state: State; me: Person; roundId: string; view: View; onView: (v: View) => void; onBack: () => void }

export function Detail({ state, me, roundId, view, onView, onBack }: DetailProps) {
  const r = state.rounds.find((x) => x.id === roundId)
  const [focus, setFocus] = useState<Focus | null>(null)
  // Antworten auf eigene Rückfragen gelten als gesehen, sobald die Runde offen ist (D-018)
  const unseen = r ? newAnswers(r, me) : 0
  useEffect(() => {
    if (unseen) store.set((s) => markAnswersSeen(s, roundId, me.id))
  }, [unseen, roundId, me.id])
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
      {/* Jede Runde ist eine eigene Instanz (D-016): Bericht und Hierarchie dieser Runde */}
      <nav className="subtabs no-print" aria-label={t('roundViews')}>
        {(['bericht', 'hierarchie'] as View[]).map((v) => (
          <button key={v} className={view === v ? 'on' : ''} aria-current={view === v ? 'page' : undefined} onClick={() => onView(v)}>
            {t(v === 'bericht' ? 'view_report' : 'tab_tree')}
          </button>
        ))}
      </nav>
      {view === 'hierarchie' ? (
        <div className="round-tree">
          <OrgTree state={state} me={me} round={r} focus={focus} onFocus={setFocus} />
          <div>
            {focus ? (
              <Insight state={state} me={me} focus={focus} roundId={r.id} onClose={() => setFocus(null)} />
            ) : (
              <p className="empty pick">{t('pickTree')}</p>
            )}
          </div>
        </div>
      ) : (
        <>
          {r.direction === 'up' && isOrganizer(state.org, me) && r.date >= today() && <Deadlines state={state} me={me} r={r} />}
          <MyStation state={state} me={me} r={r} st={st} />
        </>
      )}
    </section>
  )
}

function MyStation({ state, me, r, st }: { state: State; me: Person; r: Round; st: Station | undefined }) {
  return (
    <>
      {!st ? (
        <p className="empty">{t('notAtYourUnit')}</p>
      ) : r.direction === 'up' ? (
        <Collect key={`${st.unitId}-${st.state}`} state={state} me={me} r={r} st={st} />
      ) : (
        <Distribute key={`${st.unitId}-${st.state}`} state={state} me={me} r={r} st={st} />
      )}
    </>
  )
}

type PointsProps = { state: State; me: Person; r: Round; st: Station; deciding: boolean; keep: string[]; toggle: (id: string) => void }

/** Verteilrunde: Punkte der Station, mit Rückfragen an die vorgesetzte Person (D-018) */
function Points({ state, me, r, st, deciding, keep, toggle }: PointsProps) {
  // Sekretariat: Informationen direkt im Bericht schreiben, solange noch niemand weitergegeben hat (D-025)
  const writing = !deciding && canEditDistribute(state, r, me)
  if (!st.points.length && !writing) return <p className="empty">{t('noPointsYet')}</p>
  const shown = writing ? st.points.filter((p) => p.withdrawn) : st.points
  return (
    <ul className="report-points">
      {writing && (
        <li key="mine" className="mine">
          <AutoEditor
            key={me.id}
            label={t('meetingInfo')}
            state={state}
            me={me}
            r={r}
            points={st.points.filter((p) => !p.withdrawn)}
            save={(s, b) => saveDistributePoints(s, r.id, me.id, b)}
          />
        </li>
      )}
      {shown.map((p) => {
        const body = (
          <span>
            <span className={p.withdrawn ? 'struck' : undefined}>
              <Md text={p.text} />
            </span>
            {p.withdrawn && <span className="by"> · {t('withdrawn')}</span>}
            {p.edited && <span className="edited"> {t('edited')}</span>}
          </span>
        )
        return (
          <li key={p.id} className={deciding && !keep.includes(p.id) ? 'dropped' : ''}>
            {deciding && !p.withdrawn ? (
              <label>
                <input type="checkbox" checked={keep.includes(p.id)} onChange={() => toggle(p.id)} />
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
  )
}

/** Auswahl beim Weitergeben: alles ist ausgewählt, ausser was die Leitung abwählt (neue Punkte sind automatisch dabei) */
function useKeep(st: Station) {
  const [dropped, setDropped] = useState<string[]>([])
  const keep = st.points.filter((p) => !dropped.includes(p.id) && !p.withdrawn).map((p) => p.id)
  return [keep, (id: string) => setDropped((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]))] as const
}

/**
 * Weitergeben in zwei Schritten: „Weitergabe vorbereiten“ zeigt die Häkchen, danach bestätigen.
 * Vorher liest sich der Bericht ohne Häkchen.
 */
function PassActions({ choosing, setChoosing, disabled, passLabel, onPass, onHold }: {
  choosing: boolean
  setChoosing: (v: boolean) => void
  disabled: boolean
  passLabel: string
  onPass: () => void
  onHold: () => void
}) {
  return choosing ? (
    <div className="actions sticky">
      <button className="primary" disabled={disabled} onClick={onPass}>
        {passLabel}
      </button>
      <button onClick={() => setChoosing(false)}>{t('cancel')}</button>
    </div>
  ) : (
    <div className="actions">
      <button className="primary" onClick={() => setChoosing(true)}>
        {t('preparePass')}
      </button>
      <button onClick={onHold}>{t('hold')}</button>
    </div>
  )
}

/**
 * Punkte direkt im Bericht schreiben (D-020, D-025): Editor an der Stelle der Punkte, speichert kurz nach dem Schreiben
 * und beim Verlassen. Rückfragen zu diesen Punkten stehen darunter.
 */
function AutoEditor({ state, me, r, points, save, label }: { state: State; me: Person; r: Round; points: Point[]; save: (s: State, b: Block[]) => State; label: string }) {
  const pending = useRef<Block[] | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })
  const [saved, setSaved] = useState(true)
  // Inhalt nur beim Öffnen übernehmen; danach ist der Editor massgebend
  const [initial] = useState(() => points.map((p) => ({ id: p.id, text: p.text })))
  const withQ = points.filter((p) => p.questions?.length)
  const questioned = new Map(withQ.map((p) => [p.id, p.questions!.length]))
  const flush = useCallback(() => {
    window.clearTimeout(timer.current)
    const b = pending.current
    if (!b) return
    pending.current = null
    store.set((s) => saveRef.current(s, b))
    setSaved(true)
  }, [])
  useEffect(() => flush, [flush])
  return (
    <div className="my-points">
      <PointsEditor
        label={label}
        initial={initial}
        questioned={questioned}
        onBlur={flush}
        status={t(saved ? 'saved' : 'saving')}
        onChange={(b) => {
          pending.current = b.map((x) => ({ id: x.id!, text: x.text }))
          setSaved(false)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(flush, 600)
        }}
      />
      {withQ.length > 0 && (
        <ul className="mine-questions">
          {withQ.map((p) => (
            <li key={p.id}>
              <span className="by">
                <Md text={plain(p.text).slice(0, 80)} />
              </span>
              <Questions state={state} me={me} r={r} pointId={p.id} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Sammelrunde: Punkte beitragen; Leitung wählt aus und gibt an die übergeordnete Einheit weiter */
function Collect({ state, me, r, st }: { state: State; me: Person; r: Round; st: Station }) {
  const [keep, toggle] = useKeep(st)
  const unit = unitById(state.org, st.unitId)
  const parent = unit?.parentId ? unitById(state.org, unit.parentId) : undefined
  const parentSt = parent && stationOf(r, parent.id)
  const open = st.state === 'open'
  const deciding = open && me.lead && !!parent && parentSt?.state === 'open'
  const [choosing, setChoosing] = useState(false)
  const deadline = deadlineOf(state, r, st.unitId)
  const late = missing(state, r, st.unitId)
  const members = membersOf(state.org, st.unitId).filter((p) => !p.lead)
  const pending = notDone(state, r, st.unitId)
  const passUp = deciding && (
    <PassActions
      choosing={choosing}
      setChoosing={setChoosing}
      disabled={!keep.length}
      passLabel={t('passTo', { names: parent.name })}
      onPass={() => store.set((s) => passOn(s, r.id, st.unitId, keep))}
      onHold={() => store.set((s) => hold(s, r.id, st.unitId))}
    />
  )

  return (
    <>
      {deadline && open && (
        <p className={'meta' + (deadline < today() ? ' late' : '')}>
          {t('deadline', { date: fmtDate(deadline) })}
          {deadline < today() && ` (${t('overdue')})`}
        </p>
      )}
      {childrenOf(state.org, st.unitId).length > 0 && open && !late.length && <p className="meta">{t('allIn')}</p>}
      {me.lead && open && members.length > 0 && (
        <p className="meta">
          {pending.length
            ? t('doneWaiting', { done: members.length - pending.length, all: members.length, names: pending.map((p) => p.name).join(', ') })
            : t('doneCount', { done: members.length, all: members.length })}
        </p>
      )}
      {open && parent && <p className="hint">{t(choosing ? 'hintChoose' : me.lead ? 'hintUp' : 'hintContribute')}</p>}
      {/* Weitergabe vorbereiten steht oben: Neue Punkte verschieben den Bericht darunter, nicht die Knöpfe */}
      {deciding && !choosing && passUp}
      <Report
        state={state}
        me={me}
        r={r}
        unitId={st.unitId}
        select={deciding && choosing ? { keep, toggle } : undefined}
        slot={
          canWrite(state, r, me) && !choosing
            ? { ids: new Set(myPoints(r, me).map((p) => p.id)), node: <AutoEditor key={me.id} label={t('myPoints')} state={state} me={me} r={r} points={myPoints(r, me)} save={(s, b) => savePoints(s, r.id, me.id, b)} /> }
            : undefined
        }
      />
      {/* „Ich bin fertig“ (D-024): Mitglieder melden, dass ihre Punkte vollständig sind */}
      {canMarkDone(state, r, me) &&
        (isDone(r, me) ? (
          <div className="actions">
            <p className="status">{t('youAreDone', { unit: unit?.name ?? '' })}</p>
            <button onClick={() => store.set((s) => setDone(s, r.id, me.id, false))}>{t('undoDone')}</button>
          </div>
        ) : (
          <div className="actions">
            <button className="primary" onClick={() => store.set((s) => setDone(s, r.id, me.id, true))}>
              {t('imDone')}
            </button>
          </div>
        ))}
      {open && parent && parentSt?.state !== 'open' && <p className="status">{t('parentClosed', { unit: parent.name })}</p>}
      {deciding && choosing && passUp}
      {st.state !== 'open' && (
        <p className="status">
          {t(st.state === 'passed' ? 'statePassedUp' : 'stateHeld')}{' '}
          {parent && (canReopen(state, r, st.unitId) ? t('canReopen', { unit: parent.name }) : t('parentPassed', { unit: parent.name }))}
        </p>
      )}
      {me.lead && canReopen(state, r, st.unitId) && (
        <div className="actions">
          <button onClick={() => store.set((s) => reopen(s, r.id, st.unitId))}>{t('reopen')}</button>
        </div>
      )}
    </>
  )
}

/** Verteilrunde: Leitung lässt Vertrauliches weg und gibt nach unten weiter; Mitglieder lesen die weitergegebene Fassung */
function Distribute({ state, me, r, st }: { state: State; me: Person; r: Round; st: Station }) {
  const [keep, toggle] = useKeep(st)
  const unit = unitById(state.org, st.unitId)
  const open = st.state === 'open' && me.lead
  const [choosing, setChoosing] = useState(false)
  const deciding = open && choosing
  if (!me.lead && st.state !== 'passed') return <p className="empty">{t('notAtYourUnit')}</p>
  const targets = unit && !isBottom(state.org, unit) ? childrenOf(state.org, unit.id).map((u) => u.name) : []
  const members = membersOf(state.org, st.unitId).filter((p) => !p.lead)
  const pending = notDone(state, r, st.unitId)
  return (
    <>
      {open && <p className="hint">{t(choosing ? 'hintChoose' : 'hintDown')}</p>}
      <article className="report">
        <h3 className="report-title">{t('reportMeeting', { date: fmtDate(r.date) })}</h3>
        <Points state={state} me={me} r={r} st={st} deciding={deciding} keep={keep} toggle={toggle} />
      </article>
      {open && (
        <PassActions
          choosing={choosing}
          setChoosing={setChoosing}
          disabled={!keep.length}
          passLabel={targets.length ? t('passTo', { names: targets.join(', ') }) : t('passMembers')}
          onPass={() => store.set((s) => passOn(s, r.id, st.unitId, keep))}
          onHold={() => store.set((s) => hold(s, r.id, st.unitId))}
        />
      )}
      {st.state === 'held' && <p className="status">{t('stateHeld')}</p>}
      {/* Lesebestätigung (D-025): Mitglieder bestätigen, die Leitung sieht den Stand */}
      {me.lead && st.state === 'passed' && members.length > 0 && (
        <p className="meta">
          {pending.length
            ? t('readWaiting', { done: members.length - pending.length, all: members.length, names: pending.map((p) => p.name).join(', ') })
            : t('readCount', { done: members.length, all: members.length })}
        </p>
      )}
      {canMarkDone(state, r, me) &&
        (isDone(r, me) ? (
          <p className="status">{t('youRead')}</p>
        ) : (
          <div className="actions">
            <button className="primary" onClick={() => store.set((s) => setDone(s, r.id, me.id, true))}>
              {t('readConfirm')}
            </button>
          </div>
        ))}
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
