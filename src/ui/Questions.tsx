// Rückfragen zu einem Punkt (D-017, D-018, D-029, D-033): ein Verlauf pro Punkt, bis „erledigt“.
import { ArrowUp, Check, MessageCircle, MessageCircleQuestion, Pencil, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { t } from '../i18n'
import {
  answerQuestion,
  askersOf,
  askQuestion,
  canAnswer,
  canAsk,
  canCloseQuestion,
  canDeleteQuestion,
  canEditQuestion,
  canForward,
  canReopenQuestion,
  canReply,
  canRevise,
  closeQuestion,
  deleteQuestion,
  editQuestion,
  forwardQuestion,
  isAnswerer,
  originOf,
  questionState,
  reopenQuestion,
  revisePoint,
} from '../lib/flow'
import { Editable } from './Editable'
import { TextForm } from './TextForm'
import { Md } from './Md'
import { plain } from '../lib/markdown'
import { leadsOf, personById, unitById, type Person, type Question, type Round, type State } from '../lib/model'
import { store } from '../lib/store'

/**
 * Rückfragen am Punkt (D-018, D-027), wie Kommentare in Word: Am Computer stehen sie in einer Randspalte rechts auf Höhe
 * des Punkts. Überfahren hinterlegt den Punkt, ein Klick zeigt dort „Rückfrage“ (D-032). Ist der Bericht schmal (Handy), zeigt der Punkt nur eine
 * Sprechblase mit Zahl; Antippen öffnet die Rückfragen in einem Fenster von unten. Das Element steht im Punkt vor dem
 * Text und fliesst rechts (CSS), damit es oben am Punkt beginnt. Beim Drucken stehen die Rückfragen unter dem Punkt.
 */
export function Questions({ state, me, r, pointId }: { state: State; me: Person; r: Round; pointId: string }) {
  const point = originOf(r, pointId)?.point
  // Ein Verlauf pro Punkt, sichtbar für alle, die den Punkt sehen (D-033)
  const qs = point?.questions ?? []
  // Keine zweite Rückfrage, wo man schon mitschreibt: weiter geht es im Verlauf der Karte (D-029)
  const mayAsk = canAsk(state, r, me, pointId) && !qs.some((q) => canReply(state, r, me, pointId, q))
  const todo = qs.some((q) => canAnswer(state, r, me, pointId, q))
  // Nur für schmale Berichte: Fenster von unten offen
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  // Nur erledigte Rückfragen, alle zugeklappt (D-049): Punkt nicht hinterlegt, keine Linie, nur ein kleines ✓
  const [doneOpen, setDoneOpen] = useState<string[]>([])
  const allDone = qs.length > 0 && !asking && !doneOpen.length && qs.every((q) => questionState(r, q) === 'done')
  // Punkt-Menü (D-032): Überfahren hinterlegt den Punkt nur, Klick oder Antippen öffnet die Optionen am Punkt
  const [menu, setMenu] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const li = ref.current?.parentElement
    if (!mayAsk || li?.tagName !== 'LI') return
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('a, button, input, textarea, label, summary, .original, .inline-edit, .q-margin')) return
      setMenu((m) => !m)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.target === li && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        setMenu(true)
      }
      if (e.key === 'Escape') setMenu(false)
    }
    const onOutside = (e: MouseEvent) => {
      if (!li.contains(e.target as Node)) setMenu(false)
    }
    li.classList.add('can-ask')
    li.tabIndex = 0
    li.addEventListener('click', onClick)
    li.addEventListener('keydown', onKey)
    document.addEventListener('click', onOutside)
    return () => {
      li.classList.remove('can-ask')
      li.tabIndex = -1
      li.removeEventListener('click', onClick)
      li.removeEventListener('keydown', onKey)
      document.removeEventListener('click', onOutside)
    }
  }, [mayAsk])
  if (!qs.length && !mayAsk) return null
  // Verteilrunde: Rückfrage geht an die direkte vorgesetzte Person
  const boss = r.direction === 'down' ? superiorName(state, me) : undefined
  const close = () => {
    setOpen(false)
    setAsking(false)
  }
  return (
    <div ref={ref} className={'q-margin no-print' + (open ? ' open' : '') + (qs.length || asking ? ' has' : '') + (menu ? ' menu' : '') + (allDone ? ' all-done' : '')}>
      {qs.length > 0 && (
        <button
          className={'q-toggle' + (todo ? ' todo' : '')}
          aria-expanded={open}
          aria-label={t('openQuestions', { n: qs.length })}
          title={t('openQuestions', { n: qs.length })}
          onClick={() => setOpen(true)}
        >
          <MessageCircle size={13} aria-hidden="true" />
          {qs.length}
        </button>
      )}
      {mayAsk && !asking && menu && (
        <div className="point-menu no-print" role="group" aria-label={t('pointMenu')}>
          <button
            className="link ask"
            autoFocus
            onClick={() => {
              setMenu(false)
              setAsking(true)
              setOpen(true)
            }}
          >
            <MessageCircleQuestion size={14} aria-hidden="true" />
            {boss ? t('askTo', { name: boss }) : t('askQuestion')}
          </button>
        </div>
      )}
      {open && <div className="q-backdrop no-print" onClick={close} />}
      {(qs.length > 0 || asking) && (
        <div className="q-thread" role="group" aria-label={t('openQuestions', { n: qs.length })}>
          <div className="q-sheet-head no-print">
            <span>{plain(point?.text ?? '').slice(0, 120)}</span>
            <button className="icon" aria-label={t('close')} onClick={close}>
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {qs.map((q) => (
            <Item key={q.id} state={state} me={me} r={r} pointId={pointId} q={q} onDoneShown={(v) => setDoneOpen((o) => (v ? [...o, q.id] : o.filter((x) => x !== q.id)))} />
          ))}
          {asking && (
            <TextForm
              focus
              label={t('yourQuestion')}
              button={t('ask')}
              onCancel={() => setAsking(false)}
              onSend={(text) => {
                store.set((s) => askQuestion(s, r.id, pointId, me.id, text))
                setAsking(false)
              }}
            />
          )}
        </div>
      )}
    </div>
  )
}

function superiorName(state: State, me: Person): string {
  const unitId = me.lead ? unitById(state.org, me.unitId)?.parentId : me.unitId
  const unit = unitById(state.org, unitId ?? null)
  return unit ? unitAddressee(state, unit.id) : '–'
}

/** Wer antworten soll: bei der obersten Einheit die Einheit (Leitung oder Sekretariat), sonst die Leitung */
function unitAddressee(state: State, unitId: string): string {
  const unit = unitById(state.org, unitId)
  const leads = leadsOf(state.org, unitId)
  return !unit?.parentId || !leads.length ? (unit?.name ?? '–') : leads.map((p) => p.name).join(', ')
}

function Item({ state, me, r, pointId, q, onDoneShown }: { state: State; me: Person; r: Round; pointId: string; q: Question; onDoneShown: (shown: boolean) => void }) {
  const name = (id: string) => personById(state.org, id)?.name ?? '–'
  const qs = questionState(r, q)
  const answerer = isAnswerer(state, r, me, pointId, q)
  const joined = askersOf(q).has(me.id)
  const target = q.to ? unitById(state.org, q.to) : undefined
  const parent = target?.parentId ? unitById(state.org, target.parentId) : undefined
  const ctx = { me, r, pointId, q }
  // Erledigte Rückfragen nur als eine Zeile, aufklappbar: sonst entsteht neben dem Bericht eine grosse Lücke
  const [shown, setShownRaw] = useState(false)
  const setShown = (v: boolean) => {
    setShownRaw(v)
    onDoneShown(v && qs === 'done')
  }
  // Wird die Rückfrage erledigt, klappt die Karte zur einen Zeile zu
  const [lastState, setLastState] = useState(qs)
  if (lastState !== qs) {
    setLastState(qs)
    if (qs === 'done') setShownRaw(false)
  }
  if (qs === 'done' && !shown)
    return (
      // Am Computer nur ein kleines ✓ neben dem Punkt, ohne Karte (D-049); ein Klick zeigt den Verlauf
      <div className="question done q-done-only">
        <button className="link q-done-line" aria-expanded={false} aria-label={t('questionDone')} title={t('questionDone')} onClick={() => setShown(true)}>
          <Check size={14} aria-hidden="true" />
          <span className="q-done-text">{t('questionDone')}</span>
        </button>
      </div>
    )
  const n = q.replies?.length ?? 0
  // Am Computer kompakt (D-035): erste Frage in einer Zeile und Zahl der Antworten; ein Klick zeigt den Verlauf.
  // Am Handy (Fenster von unten) steht immer der ganze Verlauf (CSS).
  return (
    <div className={`question ${qs}` + (shown ? '' : ' collapsed')}>
      <button className="q-compact no-print" aria-expanded={false} onClick={() => setShown(true)}>
        <span className="q-compact-text">
          <b>{t('msgBy', { name: name(q.by) })}</b> {plain(q.text)}
        </span>
        <span className="q-compact-meta">
          {t('replyCount', { n })} · {t(`qstate_${qs}`)}
        </span>
      </button>
      <div className="q-full">
        {shown && (
          <button className="link q-collapse no-print" aria-expanded={true} onClick={() => setShown(false)}>
            {t('collapse')}
          </button>
        )}
        <div className="msg">
          <b>{t('msgBy', { name: name(q.by) })}</b> <Edit {...ctx} text={q.text} edited={q.edited} /> <span className="qstate">{t(`qstate_${qs}`)}</span>
        </div>
        {/* Verlauf (D-029, D-033): alle Fragenden und wer antworten darf, beliebig oft, bis „erledigt“ */}
        {(q.replies ?? []).map((m) => {
          // Nur der Name; Antworten sind am Rand anders gefärbt als Fragen, eine neue Fassung des Punkts ist benannt (D-028)
          const ask = m.ask ?? m.by === q.by
          return (
            <div key={m.id} className={'msg ' + (ask ? 'followup' : 'answer')}>
              <b>{t(m.revised ? 'revisedBy' : 'msgBy', { name: name(m.by) })}</b> <Edit {...ctx} msgId={m.id} text={m.text} edited={m.edited} />
            </div>
          )
        })}
        {canReply(state, r, me, pointId, q) && (
          <Answer
            label={answerer || joined ? 'sendAnswer' : 'askQuestion'}
            canDone={canCloseQuestion(state, r, me, pointId, q)}
            forward={parent && canForward(state, r, me, pointId, q) ? parent.name : undefined}
            point={canRevise(state, r, me, pointId, q) ? originOf(r, pointId)?.point.text : undefined}
            onRevise={(text) => store.set((s) => revisePoint(s, r.id, pointId, q.id, me.id, text))}
            onSend={(a) => store.set((s) => answerQuestion(s, r.id, pointId, q.id, me.id, a))}
            onForward={() => store.set((s) => forwardQuestion(s, r.id, pointId, q.id, me.id))}
            onDone={() => store.set((s) => closeQuestion(s, r.id, pointId, q.id, me.id))}
          />
        )}
        {canReopenQuestion(state, r, me, pointId, q) && (
          <div className="row no-print">
            <button className="link ask" onClick={() => store.set((s) => reopenQuestion(s, r.id, pointId, q.id, me.id))}>
              <RotateCcw size={13} aria-hidden="true" />
              {t('reopen')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

/** Eigene Rückfrage oder eigener Beitrag: bearbeiten bis „erledigt“, löschen solange niemand reagiert hat (D-019, D-029) */
function Edit({ me, r, pointId, q, msgId, text, edited }: { me: Person; r: Round; pointId: string; q: Question; msgId?: string; text: string; edited?: string }) {
  return (
    <Editable
      text={text}
      edited={edited}
      canEdit={canEditQuestion(r, me, q, msgId)}
      onSave={(v) => store.set((s) => editQuestion(s, r.id, pointId, q.id, me.id, msgId, v))}
      onDelete={canDeleteQuestion(r, me, q, msgId) ? () => store.set((s) => deleteQuestion(s, r.id, pointId, q.id, me.id, msgId)) : undefined}
    >
      <Md text={text} />
    </Editable>
  )
}

/**
 * Antworten erst nach Klick (D-027): vorher nur die Links „Antworten“, „Punkt anpassen“ (D-028) und „Weiter an …“.
 * „Punkt anpassen“ öffnet nur diesen Punkt; die neue Fassung gilt als Antwort.
 */
function Answer({
  label,
  canDone,
  forward,
  point,
  onSend,
  onRevise,
  onForward,
  onDone,
}: {
  label: 'sendAnswer' | 'askQuestion'
  canDone: boolean
  forward?: string
  point?: string
  onSend: (text: string) => void
  onRevise: (text: string) => void
  onForward: () => void
  onDone: () => void
}) {
  const [mode, setMode] = useState<'answer' | 'revise' | null>(null)
  const done = () => setMode(null)
  if (mode === 'answer')
    return (
      <TextForm
        focus
        label={t(label === 'sendAnswer' ? 'yourAnswer' : 'yourQuestion')}
        button={t(label === 'askQuestion' ? 'ask' : label)}
        onSend={(text) => {
          onSend(text)
          done()
        }}
        onCancel={done}
      />
    )
  if (mode === 'revise' && point !== undefined)
    return (
      <TextForm
        focus
        initial={point}
        label={t('revisedPoint')}
        button={t('saveRevised')}
        onSend={(text) => {
          onRevise(text)
          done()
        }}
        onCancel={done}
      />
    )
  return (
    <div className="row no-print">
      <button className="link ask" onClick={() => setMode('answer')}>
        {t(label)}
      </button>
      {point !== undefined && (
        <button className="link ask" title={t('reviseHelp')} onClick={() => setMode('revise')}>
          <Pencil size={13} aria-hidden="true" />
          {t('revise')}
        </button>
      )}
      {forward && (
        <button className="link ask" onClick={onForward}>
          <ArrowUp size={14} aria-hidden="true" />
          {t('forward', { unit: forward })}
        </button>
      )}
      {canDone && (
        <button className="link ask" onClick={onDone}>
          <Check size={14} aria-hidden="true" />
          {t('markDone')}
        </button>
      )}
    </div>
  )
}
