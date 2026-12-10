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
  // Punkt-Menü (D-032): Überfahren hinterlegt den Punkt nur, Klick oder Antippen öffnet die Optionen am Punkt
  const [menu, setMenu] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const li = ref.current?.parentElement
    if (!mayAsk || li?.tagName !== 'LI') return
    const onClick = (e: MouseEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('a, button, input, textarea, label, .q-margin')) return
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
    <div ref={ref} className={'q-margin' + (open ? ' open' : '') + (qs.length || asking ? ' has' : '') + (menu ? ' menu' : '')}>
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
            <Item key={q.id} state={state} me={me} r={r} pointId={pointId} q={q} />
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

function Item({ state, me, r, pointId, q }: { state: State; me: Person; r: Round; pointId: string; q: Question }) {
  const name = (id: string) => personById(state.org, id)?.name ?? '–'
  const qs = questionState(r, q)
  const answerer = isAnswerer(state, r, me, pointId, q)
  const joined = askersOf(q).has(me.id)
  const target = q.to ? unitById(state.org, q.to) : undefined
  const targetName = target ? unitAddressee(state, target.id) : undefined
  const parent = target?.parentId ? unitById(state.org, target.parentId) : undefined
  const ctx = { me, r, pointId, q }
  // Erledigte Rückfragen nur als eine Zeile, aufklappbar: sonst entsteht neben dem Bericht eine grosse Lücke
  const [shown, setShown] = useState(false)
  if (qs === 'done' && !shown)
    return (
      <div className="question done">
        <button className="link q-done-line" aria-expanded={false} onClick={() => setShown(true)}>
          <Check size={13} aria-hidden="true" />
          {t('questionDone')}
        </button>
      </div>
    )
  return (
    <div className={`question ${qs}`}>
      <p>
        <b>{t('questionBy', { name: name(q.by) })}</b> <Edit {...ctx} text={q.text} edited={q.edited} />{' '}
        <span className="qstate">{t(`qstate_${qs}`)}</span>
      </p>
      {/* Verlauf (D-029, D-033): alle Fragenden und wer antworten darf, beliebig oft, bis „erledigt“ */}
      {(q.replies ?? []).map((m, i, all) => {
        const ask = m.ask ?? m.by === q.by
        const again = m.by === q.by || all.slice(0, i).some((x) => x.by === m.by)
        return (
          <p key={m.id} className={ask ? 'followup' : 'answer'}>
            <b>{t(m.revised ? 'revisedBy' : !ask ? 'answerBy' : again ? 'followUpBy' : 'questionBy', { name: name(m.by) })}</b>{' '}
            <Edit {...ctx} msgId={m.id} text={m.text} edited={m.edited} />
          </p>
        )
      })}
      {qs === 'open' && !canAnswer(state, r, me, pointId, q) && (
        <p className="answer pending">{targetName ? t('answerPendingFrom', { name: targetName }) : t('answerPending')}</p>
      )}
      {canReply(state, r, me, pointId, q) && (
        <Answer
          label={answerer ? 'sendAnswer' : joined ? 'followUp' : 'askQuestion'}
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
function Answer({ label, canDone, forward, point, onSend, onRevise, onForward, onDone }: {
  label: 'sendAnswer' | 'followUp' | 'askQuestion'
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
        label={t(label === 'sendAnswer' ? 'yourAnswer' : label === 'followUp' ? 'yourFollowUp' : 'yourQuestion')}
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
        {label !== 'sendAnswer' && <MessageCircleQuestion size={14} aria-hidden="true" />}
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

function TextForm({ label, button, onSend, onCancel, focus, initial = '' }: { label: string; button: string; onSend: (text: string) => void; onCancel?: () => void; focus?: boolean; initial?: string }) {
  const [text, setText] = useState(initial)
  return (
    <form
      className="add-inline q-form no-print"
      onSubmit={(e) => {
        e.preventDefault()
        onSend(text)
        setText('')
      }}
    >
      <textarea
        autoFocus={focus}
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          // Enter sendet, Umschalt+Enter = neue Zeile
          if (e.key === 'Enter' && !e.shiftKey && text.trim()) {
            e.preventDefault()
            e.currentTarget.form?.requestSubmit()
          }
          if (e.key === 'Escape') onCancel?.()
        }}
        placeholder={label}
        aria-label={label}
      />
      <span className="row">
        <button type="submit" className="primary" disabled={!text.trim()}>
          {button}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}>
            {t('cancel')}
          </button>
        )}
      </span>
    </form>
  )
}
