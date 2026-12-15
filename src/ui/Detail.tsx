// Eine Runde aus Sicht der gewählten Person (D-012): beitragen, auswählen, weitergeben, Fristen.
import { ArrowLeft, ChevronRight } from 'lucide-react'
import { Export } from './Export'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { t } from '../i18n'
import { canEditDistribute, canMarkDone, canPassTop, saveDistributePoints, canReopen, canWrite, isDone, notDone, setDone, myPoints, savePoints, type Block, deadlineOf, hold, markAnswersSeen, markSeen, newAnswers, passOn, passWarning, rootOf, reopen, stationOf, unitDone, canSetDeadline, canSetMemberDeadline, deadlineMax, memberDeadlineOf, setMemberDeadline, setUnitDeadline, today, todoIn, visiblePoints, waitingFor, lastTime } from '../lib/flow'
import { childrenOf, decides, membersOf, isBottom, unitById, type Person, type Point, type Round, type State, type Station } from '../lib/model'
import { store } from '../lib/store'
import { DirIcon } from './bits'
import { Md } from './Md'
import { LazyEditor as PointsEditor } from './LazyEditor'
import type { EditorApi } from './PointsEditor'
import { Questions } from './Questions'
import { Report } from './Report'
import { DateField } from './DateField'
import { StatusView } from './StatusView'
import { StatusLine } from './RoundStatus'
import { fmtDate, fmtDue, nameList } from './format'

/** Umschalter (D-030): Bericht (Standard) oder Stand (kompakte Liste der Einheiten ab der eigenen, nur Veränderungen) */
export type View = 'team' | 'stand'

type DetailProps = { state: State; me: Person; roundId: string; view: View; onView: (v: View) => void; onBack: () => void }

export function Detail({ state, me, roundId, view, onView, onBack }: DetailProps) {
  const r = state.rounds.find((x) => x.id === roundId)
  // Antworten auf eigene Rückfragen gelten als gesehen, sobald die Runde offen ist (D-018)
  const unseen = r ? newAnswers(r, me) : 0
  useEffect(() => {
    if (unseen) store.set((s) => markAnswersSeen(s, roundId, me.id))
  }, [unseen, roundId, me.id])
  // Geöffnet (D-054): „Neu“ weg, vollständiger Bericht gelesen; auch wenn er erst während des Lesens vollständig wird
  const complete = !!r && unitDone(state, r, me.unitId)
  useEffect(() => {
    store.set((s) => markSeen(s, roundId, me.id))
  }, [roundId, me.id, complete])
  if (!r) return null
  const st = stationOf(r, me.unitId)
  const sub = childrenOf(state.org, me.unitId).length > 0
  // Umschalter „Bericht | Stand“ (D-030), nur wer Einheiten unter sich hat; steht in der Zeile mit „Eingang“ (D-071)
  const tabs = sub ? (
    <div className="scope no-print" role="group" aria-label={t('scope')}>
      {(['team', 'stand'] as View[]).map((v) => (
        <button key={v} className={view === v ? 'on' : ''} aria-pressed={view === v} onClick={() => onView(v)}>
          {t(v === 'team' ? 'scope_team' : 'scope_status')}
        </button>
      ))}
    </div>
  ) : null
  // Im Stand eine ruhige Zeile, wer noch etwas tun muss, nach Einheiten gruppiert, ohne die eigene Person (D-057, D-062)
  const waiting = sub && view === 'stand' ? waitingFor(state, r, me.unitId, me.id) : []
  const myTodo = todoIn(state, me, r.id)
  const meToo = myTodo === 'contribute' || myTodo === 'decide'
  const stand =
    view === 'stand' && sub ? (
      <>
        {(waiting.length > 0 || !meToo) && (
          <p className={'status waiting' + (waiting.length ? '' : ' ok')}>
            {waiting.length
              ? t('waitingFor', { names: waiting.map((g) => `${unitById(state.org, g.unitId)?.name ?? ''} (${g.people.map((p) => p.name).join(', ')})`).join(', ') })
              : t('nobodyWaiting')}
          </p>
        )}
        <StatusView state={state} me={me} r={r} />
      </>
    ) : null
  return (
    <section className="detail">
      {/* Eine Zeile (D-071): links schlicht „‹ Eingang“, rechts der Umschalter „Bericht | Stand“ als Segmente */}
      <div className="round-nav no-print">
        <button className="back" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden="true" />
          {t('toInbox')}
        </button>
        {tabs}
      </div>
      {/* Kopf (D-071): Titel, darunter grau Art und Termin; kein farbiges Badge */}
      <header className="round-head">
        <div className="row spread">
          <h2 className="title">{r.title}</h2>
          <Export title={r.title} source={() => document.querySelector<HTMLElement>('.detail')} />
        </div>
        <p className="meta round-meta">
          <DirIcon dir={r.direction} />
          {t(`dir_${r.direction}`)} · {t('meetingOn', { date: fmtDate(r.date) })}
        </p>
      </header>
      <MyStation state={state} me={me} r={r} st={st} tabs={null} stand={stand} />
    </section>
  )
}

/**
 * Aufgabenleiste (D-071): Zustand (D-055) und Frist (D-056) links, der eine passende Knopf rechts. Am Computer bleibt
 * sie beim Scrollen oben (D-051), am Handy stehen die Knöpfe in einer festen Leiste unten.
 */
function TaskBar({ status, facts, actions }: { status: ReactNode; facts?: ReactNode; actions?: ReactNode }) {
  return (
    <div className={'taskbar' + (actions ? ' has-actions' : '')}>
      <div className="taskbar-info">
        {status}
        {facts}
      </div>
      {actions && <div className="taskbar-actions no-print">{actions}</div>}
    </div>
  )
}

type Slots = { tabs: ReactNode; stand: ReactNode }

function MyStation({ state, me, r, st, tabs, stand }: { state: State; me: Person; r: Round; st: Station | undefined } & Slots) {
  if (!st)
    return (
      <>
        <TaskBar status={<StatusLine state={state} me={me} r={r} />} />
        {tabs}
        {stand ?? <p className="empty">{t('notAtYourUnit')}</p>}
      </>
    )
  return r.direction === 'up' ? (
    <Collect key={`${st.unitId}-${st.state}`} state={state} me={me} r={r} st={st} tabs={tabs} stand={stand} />
  ) : (
    <Distribute key={`${st.unitId}-${st.state}`} state={state} me={me} r={r} st={st} tabs={tabs} stand={stand} />
  )
}

type PointsProps = { state: State; me: Person; r: Round; st: Station; deciding: boolean; keep: string[]; toggle: (id: string) => void }

/** Verteilrunde: Punkte der Station, mit Rückfragen an die vorgesetzte Person (D-018) */
function Points({ state, me, r, st, deciding, keep, toggle }: PointsProps) {
  // Sekretariat: Informationen direkt im Bericht schreiben, solange noch niemand weitergegeben hat (D-025)
  const writing = !deciding && canEditDistribute(state, r, me)
  // Vertrauliches (D-058) sehen Mitglieder unterhalb der obersten Einheit nicht
  const visible = visiblePoints(state, r, st, me)
  if (!visible.length && !writing) return <p className="empty">{t('noPointsYet')}</p>
  const shown = writing ? visible.filter((p) => p.withdrawn) : visible
  const atRoot = st.unitId === rootOf(state, r)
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
            confidential
          />
        </li>
      )}
      {shown.map((p) => {
        const secret = p.confidential && !p.withdrawn
        const body = (
          <span className={p.withdrawn ? 'struck' : undefined}>
            {/* Vertraulich (D-058): „Vertraulich:“ vor dem Text, ohne andere Farbe */}
            {secret && (
              <strong className="confidential-label" title={t('confidentialHelp')}>
                {t('confidentialPrefix')}{' '}
              </strong>
            )}
            <Md
              text={p.text}
              tail={
                <>
                  {p.withdrawn && <span className="by">{'\u00a0· '}{t('withdrawn')}</span>}
                  {secret && !atRoot && <span className="by">{'\u00a0· '}{t('confidentialStays')}</span>}
                  {p.revised ? <span className="edited"> {t('revised')}</span> : p.edited && <span className="edited"> {t('edited')}</span>}
                </>
              }
            />
          </span>
        )
        return (
          <li key={p.id} tabIndex={-1} className={deciding && !keep.includes(p.id) && (atRoot || !p.confidential) ? 'dropped' : ''}>
            <Questions state={state} me={me} r={r} pointId={p.id} />
            {/* Vertrauliches (D-058) geben nur die oberste Einheit eine Stufe weiter */}
            {deciding && !p.withdrawn && (atRoot || !p.confidential) ? (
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
function PassActions({ choosing, setChoosing, disabled, passLabel, onPass, onHold, warning, hasPoints, holdHint }: {
  warning?: string
  /** Verteilrunde: wer bei „Nichts weitergeben“ leer ausgeht (D-053) */
  holdHint?: string
  /** Ohne Punkte gibt es nur „Nichts weitergeben“, mit Punkten nur „Weitergabe vorbereiten“ (D-047) */
  hasPoints: boolean
  choosing: boolean
  setChoosing: (v: boolean) => void
  disabled: boolean
  passLabel: string
  onPass: () => void
  /** Fehlt bei der obersten Einheit der Verteilrunde: sie muss weitergeben (D-059) */
  onHold?: () => void
}) {
  // Beim Auswählen nur Bestätigen und Abbrechen (D-047); „Nichts weitergeben“ ist eine Alternative und steht davor
  return choosing ? (
    <div className="actions">
      {/* Warnung (D-037): Frist läuft noch und nicht alle sind fertig */}
      {warning && (
        <p className="status warn" role="alert">
          {warning}
        </p>
      )}
      <button className="primary" disabled={disabled} onClick={onPass}>
        {passLabel}
      </button>
      <button onClick={() => setChoosing(false)}>{t('cancel')}</button>
    </div>
  ) : (
    <div className="actions">
      {hasPoints ? (
        <>
          <button className="primary" onClick={() => setChoosing(true)}>
            {t('preparePass')}
          </button>
          {onHold && (
            <button className="link hold" onClick={onHold}>
              {t('hold')}
            </button>
          )}
        </>
      ) : (
        onHold && <button onClick={onHold}>{t('hold')}</button>
      )}
      {onHold && holdHint && <p className="hold-hint">{holdHint}</p>}
    </div>
  )
}

/**
 * Punkte direkt im Bericht schreiben (D-020, D-025): Editor an der Stelle der Punkte, speichert kurz nach dem Schreiben
 * und beim Verlassen. Rückfragen stehen direkt unter dem jeweiligen Punkt.
 */
/** `confidential`: Werkzeug „Vertraulich“ (nur Verteilrunde, D-058) */
function AutoEditor({ state, me, r, points, save, label, confidential }: { state: State; me: Person; r: Round; points: Point[]; save: (s: State, b: Block[]) => State; label: string; confidential?: boolean }) {
  // „Letztes Mal“ erst, wenn der Editor geladen ist (D-060)
  const [api, setApi] = useState<EditorApi | null>(null)
  const last = lastTime(state, r, me)
  const pending = useRef<Block[] | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const saveRef = useRef(save)
  useEffect(() => {
    saveRef.current = save
  })
  const [saved, setSaved] = useState(true)
  // Inhalt nur beim Öffnen übernehmen; danach ist der Editor massgebend
  const [initial] = useState(() => points.map((p) => ({ id: p.id, text: p.text, confidential: p.confidential })))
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
        renderQuestions={(pid) => <Questions state={state} me={me} r={r} pointId={pid} />}
        onBlur={flush}
        confidential={confidential}
        onApi={setApi}
        status={t(saved ? 'saved' : 'saving')}
        onChange={(b) => {
          pending.current = b.map((x) => ({ id: x.id!, text: x.text, ...(x.confidential ? { confidential: true } : {}) }))
          setSaved(false)
          window.clearTimeout(timer.current)
          timer.current = window.setTimeout(flush, 600)
        }}
      />
      {/* Vom letzten Mal übernehmen (D-060): einzeln oder alle; danach sofort speichern */}
      {last && api && (
        <LastTime
          last={last}
          take={(ps) => {
            api.append(ps.map((p) => ({ text: p.text, confidential: confidential && p.confidential })))
            flush()
          }}
        />
      )}
    </div>
  )
}

function LastTime({ last, take }: { last: { round: Round; points: Point[] }; take: (ps: Point[]) => void }) {
  return (
    <details className="last-time no-print">
      <summary>{t('lastTime', { title: last.round.title, date: fmtDate(last.round.date), n: last.points.length })}</summary>
      <div className="actions">
        <button type="button" onClick={() => take(last.points)}>
          {t('takeAll')}
        </button>
      </div>
      <ul>
        {last.points.map((p) => (
          <li key={p.id}>
            <span className="last-text">
              {p.confidential && <strong>{t('confidentialPrefix')} </strong>}
              <Md text={p.text} />
            </span>
            <button type="button" className="link" onClick={() => take([p])}>
              {t('take')}
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}

/** Sammelrunde: Punkte beitragen; Leitung wählt aus und gibt an die übergeordnete Einheit weiter */
function Collect({ state, me, r, st, tabs, stand }: { state: State; me: Person; r: Round; st: Station } & Slots) {
  const [keep, toggle] = useKeep(st)
  const unit = unitById(state.org, st.unitId)
  // Übergeordnete Einheit nur, wenn sie an der Runde beteiligt ist (D-043)
  const parentSt = unit?.parentId ? stationOf(r, unit.parentId) : undefined
  const parent = parentSt ? unitById(state.org, parentSt.unitId) : undefined
  const open = st.state === 'open'
  // Stabsstelle (D-067): niemand gibt weiter, auch die Leitung schreibt und meldet fertig
  const lead = decides(state.org, me)
  // Nach dem Termin ist die Sammelrunde vorbei (D-054): nichts mehr schreiben oder weitergeben
  const over = !!parent && r.date < today()
  const deciding = open && lead && !!parent && parentSt?.state === 'open' && !over
  const [choosing, setChoosing] = useState(false)
  // Mitglieder sehen ihre eigene Frist, die Leitung die der Einheit (D-046)
  const deadline = lead ? deadlineOf(state, r, st.unitId) : memberDeadlineOf(state, r, st.unitId)
  const members = membersOf(state.org, st.unitId).filter((p) => !decides(state.org, p))
  const pending = notDone(state, r, st.unitId)
  const warn = passWarning(state, r, st.unitId)
  const passUp = deciding && (
    <PassActions
      hasPoints={st.points.some((p) => !p.withdrawn)}
      warning={
        warn
          ? t('passWarning', {
              names: nameList([...warn.people.map((p) => p.name), ...warn.units.map((u) => unitById(state.org, u)?.name ?? u)]),
            })
          : undefined
      }
      choosing={choosing}
      setChoosing={setChoosing}
      disabled={!keep.length}
      passLabel={t('passTo', { names: parent.name })}
      onPass={() => store.set((s) => passOn(s, r.id, me.id, keep))}
      onHold={() => store.set((s) => hold(s, r.id, me.id))}
    />
  )

  // Ein Knopf an einem Ort (D-071): weitergeben, „Ich bin fertig“ (D-024) oder wieder öffnen
  const reopenable = lead && canReopen(state, r, st.unitId) && !over
  const actions = passUp || (canMarkDone(state, r, me) && !over ? (
    <div className="actions">
      {isDone(r, me) ? (
        // „Fertig gemeldet“ steht in der Statuszeile (D-055); zurücknehmen geht, solange der Knopf da ist
        <button onClick={() => store.set((s) => setDone(s, r.id, me.id, false))}>{t('undoDone')}</button>
      ) : (
        <button className="primary" onClick={() => store.set((s) => setDone(s, r.id, me.id, true))}>
          {t('imDone')}
        </button>
      )}
    </div>
  ) : reopenable ? (
    <div className="actions">
      <button onClick={() => store.set((s) => reopen(s, r.id, me.id))}>{t('reopen')}</button>
    </div>
  ) : undefined)
  return (
    <>
      <TaskBar
        status={<StatusLine state={state} me={me} r={r} />}
        facts={
          // Beim Auswählen nur der Hinweis; Frist, „Fertig“ und „Fristen anpassen“ erst wieder danach (D-047)
          open && choosing ? (
            <p className="hint">{t('hintChoose')}</p>
          ) : (
          <>
            <CollectLine state={state} me={me} r={r} st={st} deadline={deadline} finished={!open || isDone(r, me)} done={lead && open && parent && members.length > 0 ? { all: members.length, pending: pending.map((p) => p.name) } : undefined} />
            {/* „Weitergegeben an …“ steht in der Statuszeile (D-055); hier nur, ob die Leitung noch wieder öffnen kann */}
            {st.state !== 'open' && lead && parent && !over && (
              <p className="meta">{canReopen(state, r, st.unitId) ? t('canReopen', { unit: parent.name }) : t('parentPassed', { unit: parent.name })}</p>
            )}
          </>
          )
        }
        actions={actions}
      />
      {tabs}
      {stand ?? (
        <>
          <Report
            state={state}
            me={me}
            r={r}
            unitId={st.unitId}
            select={deciding && choosing ? { keep, toggle } : undefined}
            slot={
              canWrite(state, r, me) && !choosing && !over
                ? { ids: new Set(myPoints(r, me).map((p) => p.id)), node: <AutoEditor key={me.id} label={t('myPoints')} state={state} me={me} r={r} points={myPoints(r, me)} save={(s, b) => savePoints(s, r.id, me.id, b)} /> }
                : undefined
            }
          />
        </>
      )}
    </>
  )
}

/** Verteilrunde: Leitung lässt Vertrauliches weg und gibt nach unten weiter; Mitglieder lesen die weitergegebene Fassung */
function Distribute({ state, me, r, st, tabs, stand }: { state: State; me: Person; r: Round; st: Station } & Slots) {
  const [keep, toggle] = useKeep(st)
  const unit = unitById(state.org, st.unitId)
  const root = unitById(state.org, rootOf(state, r) ?? null)
  const atRoot = st.unitId === root?.id
  // Oberste Einheit (D-059): Leitung und Sekretariat geben aktiv weiter
  const passer = atRoot ? canPassTop(state, r, me) : decides(state.org, me)
  const open = st.state === 'open' && passer
  const [choosing, setChoosing] = useState(false)
  const deciding = open && choosing
  const status = <StatusLine state={state} me={me} r={r} />
  if (!me.lead && !atRoot && st.state !== 'passed')
    return (
      <>
        <TaskBar status={status} />
        {tabs}
        {stand ?? <p className="empty">{t('notAtYourUnit')}</p>}
      </>
    )
  const targets = unit && !isBottom(state.org, unit) ? childrenOf(state.org, unit.id).map((u) => u.name) : []
  // Gleicher Aufbau wie die Sammelrunde (D-038): Hinweis, „Weitergabe vorbereiten“ über dem Bericht, Bestätigen an derselben Stelle (D-051), Stand am Ende
  const pass = open && (
    <PassActions
      hasPoints={st.points.some((p) => !p.withdrawn && (atRoot || !p.confidential))}
      choosing={choosing}
      setChoosing={setChoosing}
      disabled={!keep.length}
      passLabel={targets.length ? t('passTo', { names: targets.join(', ') }) : t('passMembers')}
      holdHint={atRoot ? undefined : t('holdDownHint', { names: nameList([...targets, ...(membersOf(state.org, st.unitId).some((p) => !p.lead) ? [t('yourMembers')] : [])]) })}
      onPass={() => store.set((s) => passOn(s, r.id, me.id, keep))}
      onHold={atRoot ? undefined : () => store.set((s) => hold(s, r.id, me.id))}
    />
  )
  const reopenable = atRoot && passer && canReopen(state, r, st.unitId)
  return (
    <>
      <TaskBar
        status={status}
        facts={deciding ? <p className="hint">{t('hintDown')}</p> : reopenable ? <p className="meta">{t('canReopenDown')}</p> : undefined}
        actions={
          pass ||
          (reopenable ? (
            // Wieder öffnen (D-059), solange keine Einheit darunter weitergegeben hat
            <div className="actions">
              <button onClick={() => store.set((s) => reopen(s, r.id, me.id))}>{t('reopen')}</button>
            </div>
          ) : undefined)
        }
      />
      {tabs}
      {stand ?? (
        <>
          <article className="report">
            <h3 className="report-title export-only">{!atRoot && unit ? t('reportMeetingFor', { top: root?.name ?? '', unit: unit.name }) : t('reportMeeting', { top: unit?.name ?? '' })}</h3>
            <Points state={state} me={me} r={r} st={st} deciding={deciding} keep={keep} toggle={toggle} />
          </article>
        </>
      )}
    </>
  )
}

/**
 * Eine Zeile über dem Bericht (D-047): eigene Frist, Fristen darunter und „0 von 2 fertig“ (wer noch offen ist, beim
 * Darüberfahren). Darf die Person Fristen anpassen (D-046), klappt die Zeile auf.
 */
function CollectLine({ state, me, r, st, deadline, finished, done }: { state: State; me: Person; r: Round; st: Station; deadline?: string; finished?: boolean; done?: { all: number; pending: string[] } }) {
  const editable = r.date >= today()
  const units = editable ? childrenOf(state.org, me.unitId).filter((c) => canSetDeadline(state, r, me, c.id)) : []
  const members = editable && me.unitId === st.unitId && canSetMemberDeadline(state, r, me, me.unitId) && membersOf(state.org, me.unitId).some((p) => !p.lead)
  const rows = [
    ...(members
      ? [{ id: 'members', name: t('deadlineMembers'), value: memberDeadlineOf(state, r, me.unitId)!, max: deadlineOf(state, r, me.unitId)!, own: !!st.memberDeadline, set: (v: string | null) => store.set((s) => setMemberDeadline(s, r.id, me.id, me.unitId, v)) }]
      : []),
    ...units.map((u) => ({
      id: u.id,
      name: u.name,
      value: deadlineOf(state, r, u.id)!,
      max: deadlineMax(state, r, u.id)!,
      own: !!stationOf(r, u.id)?.deadline,
      set: (v: string | null) => store.set((s) => setUnitDeadline(s, r.id, me.id, u.id, v)),
    })),
  ].filter((x) => x.value)
  // Die eigene Frist bleibt sichtbar, auch nach „Fertig gemeldet“ und dem Weitergeben, immer mit Tagen (D-054, D-050)
  const late = !finished && !!deadline && deadline < today()
  // Kleine Blöcke nebeneinander (D-056): graues Label, darunter fett der Wert
  const block = (key: string, label: string, value: string, cls = '', title?: string) => (
    <span key={key} className={'fact ' + cls} title={title}>
      <span className="fact-label">{label}</span>
      <span className="fact-value">{value}</span>
    </span>
  )
  // Nur die eigene Frist und „Fertig“ (D-062): die Fristen darunter stehen im Bericht bei jeder Einheit, anpassen hinter „Fristen anpassen“
  const parts = [
    deadline && block('own', t('yourDeadline'), fmtDue(deadline), late ? 'late' : ''),
    done &&
      block(
        'done',
        t('doneLabel'),
        t('doneShort', { done: done.all - done.pending.length, all: done.all }) + (done.pending.length ? '' : ' ✓'),
        'done-count',
        done.pending.length ? t('doneOpen', { names: done.pending.join(', ') }) : undefined,
      ),
  ].filter(Boolean)
  if (!parts.length && !rows.length) return null
  const line = <>{parts}</>
  if (!rows.length) return <p className="meta collect-line">{line}</p>
  return (
    <details className="deadlines meta">
      <summary className="collect-line">
        {line}
        <span className="adjust">
          {t('deadlinesAdjust')}
          <ChevronRight size={14} className="chev" aria-hidden="true" />
        </span>
      </summary>
      {/* Am Handy gibt es kein Darüberfahren: aufgeklappt steht, wer noch offen ist */}
      {!!done?.pending.length && <p>{t('doneOpen', { names: done.pending.join(', ') })}</p>}
      {rows.map((x) => (
        <span key={x.id} className="field inline">
          <span>{x.name}</span>
          <DateField label={t('deadlineFor', { unit: x.name })} value={x.value} max={x.max} onChange={x.set} />
          {x.own && (
            <button type="button" className="link" onClick={() => x.set(null)}>
              {t('deadlineReset')}
            </button>
          )}
        </span>
      ))}
    </details>
  )
}
