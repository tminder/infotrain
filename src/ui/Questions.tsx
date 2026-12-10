// Rückfragen zu einem Punkt (D-017, D-018). Kein Chat: Frage, Antwort, einmal nachfassen, erledigt.
import { ArrowUp, Check, MessageCircle, MessageCircleQuestion, Pencil, X } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import {
  answerQuestion,
  askQuestion,
  canAnswer,
  canAsk,
  canEditQuestion,
  canFollowUp,
  canRevise,
  revisePoint,
  canForward,
  canSeeQuestion,
  closeQuestion,
  editQuestion,
  followUp,
  forwardQuestion,
  originOf,
  questionState,
  type QuestionPart,
} from '../lib/flow'
import { Editable } from './Editable'
import { Md } from './Md'
import { plain } from '../lib/markdown'
import { leadsOf, personById, unitById, type Person, type Question, type Round, type State } from '../lib/model'
import { store } from '../lib/store'

/**
 * Rückfragen am Punkt (D-018, D-027), wie Kommentare in Word: Am Computer stehen sie in einer Randspalte rechts auf Höhe
 * des Punkts, „Rückfrage“ erscheint dort beim Überfahren. Ist der Bericht schmal (Handy), zeigt der Punkt nur eine
 * Sprechblase mit Zahl; Antippen öffnet die Rückfragen in einem Fenster von unten. Das Element steht im Punkt vor dem
 * Text und fliesst rechts (CSS), damit es oben am Punkt beginnt. Beim Drucken stehen die Rückfragen unter dem Punkt.
 */
export function Questions({ state, me, r, pointId }: { state: State; me: Person; r: Round; pointId: string }) {
  const point = originOf(r, pointId)?.point
  const qs = (point?.questions ?? []).filter((q) => canSeeQuestion(state, r, me, pointId, q))
  const mayAsk = canAsk(state, r, me, pointId)
  const todo = qs.some((q) => canAnswer(state, r, me, pointId, q))
  // Nur für schmale Berichte: Fenster von unten offen
  const [open, setOpen] = useState(false)
  const [asking, setAsking] = useState(false)
  if (!qs.length && !mayAsk) return null
  // Verteilrunde: Rückfrage geht an die direkte vorgesetzte Person
  const boss = r.direction === 'down' ? superiorName(state, me) : undefined
  const close = () => {
    setOpen(false)
    setAsking(false)
  }
  return (
    <div className={'q-margin' + (open ? ' open' : '') + (qs.length || asking ? ' has' : '')}>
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
      {mayAsk && !asking && (
        <button
          className="link ask no-print"
          onClick={() => {
            setAsking(true)
            setOpen(true)
          }}
        >
          <MessageCircleQuestion size={14} aria-hidden="true" />
          {boss ? t('askTo', { name: boss }) : t('askQuestion')}
        </button>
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
  const [following, setFollowing] = useState(false)
  const name = (id: string) => personById(state.org, id)?.name ?? '–'
  const qs = questionState(r, q)
  const answering = canAnswer(state, r, me, pointId, q)
  const asker = q.by === me.id
  const target = q.to ? unitById(state.org, q.to) : undefined
  const targetName = target ? unitAddressee(state, target.id) : undefined
  const parent = target?.parentId ? unitById(state.org, target.parentId) : undefined
  const ctx = { me, r, pointId, q }
  return (
    <div className={`question ${qs}`}>
      <p>
        <b>{t('questionBy', { name: name(q.by) })}</b> <Edit {...ctx} part="question" text={q.text} edited={q.edited} />{' '}
        <span className="qstate">{t(`qstate_${qs}`)}</span>
      </p>
      {q.answer && (
        <p className="answer">
          <b>{t(q.answer.revised ? 'revisedBy' : 'answerBy', { name: name(q.answer.by) })}</b> <Edit {...ctx} part="answer" text={q.answer.text} edited={q.answer.edited} />
        </p>
      )}
      {q.followUp && (
        <p className="followup">
          <b>{t('followUpBy', { name: name(q.followUp.by) })}</b> <Edit {...ctx} part="followUp" text={q.followUp.text} edited={q.followUp.edited} />
        </p>
      )}
      {q.followAnswer && (
        <p className="answer">
          <b>{t(q.followAnswer.revised ? 'revisedBy' : 'answerBy', { name: name(q.followAnswer.by) })}</b> <Edit {...ctx} part="followAnswer" text={q.followAnswer.text} edited={q.followAnswer.edited} />
        </p>
      )}
      {answering ? (
        <Answer
          forward={parent && canForward(state, r, me, pointId, q) ? parent.name : undefined}
          point={canRevise(state, r, me, pointId, q) ? originOf(r, pointId)?.point.text : undefined}
          onRevise={(text) => store.set((s) => revisePoint(s, r.id, pointId, q.id, me.id, text))}
          onSend={(a) => store.set((s) => answerQuestion(s, r.id, pointId, q.id, me.id, a))}
          onForward={() => store.set((s) => forwardQuestion(s, r.id, pointId, q.id, me.id))}
        />
      ) : (
        qs === 'open' && <p className="answer pending">{targetName ? t('answerPendingFrom', { name: targetName }) : t('answerPending')}</p>
      )}
      {asker && qs === 'answered' && (
        <div className="row no-print">
          {following ? (
            <TextForm
              focus
              label={t('yourFollowUp')}
              button={t('followUp')}
              onCancel={() => setFollowing(false)}
              onSend={(text) => {
                store.set((s) => followUp(s, r.id, pointId, q.id, me.id, text))
                setFollowing(false)
              }}
            />
          ) : (
            <>
              {canFollowUp(r, me, q) && (
                <button className="link ask" onClick={() => setFollowing(true)}>
                  <MessageCircleQuestion size={14} aria-hidden="true" />
                  {t('followUp')}
                </button>
              )}
              <button className="link ask" onClick={() => store.set((s) => closeQuestion(s, r.id, pointId, q.id, me.id))}>
                <Check size={14} aria-hidden="true" />
                {t('markDone')}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}

/** Eigener Text einer Rückfrage, Antwort oder Nachfrage, bearbeitbar bis jemand darauf reagiert (D-019) */
function Edit({ me, r, pointId, q, part, text, edited }: { me: Person; r: Round; pointId: string; q: Question; part: QuestionPart; text: string; edited?: string }) {
  return (
    <Editable
      text={text}
      edited={edited}
      canEdit={canEditQuestion(r, me, q, part)}
      onSave={(v) => store.set((s) => editQuestion(s, r.id, pointId, q.id, me.id, part, v))}
    >
      <Md text={text} />
    </Editable>
  )
}

/**
 * Antworten erst nach Klick (D-027): vorher nur die Links „Antworten“, „Punkt anpassen“ (D-028) und „Weiter an …“.
 * „Punkt anpassen“ öffnet nur diesen Punkt; die neue Fassung gilt als Antwort.
 */
function Answer({ forward, point, onSend, onRevise, onForward }: {
  forward?: string
  point?: string
  onSend: (text: string) => void
  onRevise: (text: string) => void
  onForward: () => void
}) {
  const [mode, setMode] = useState<'answer' | 'revise' | null>(null)
  if (mode === 'answer') return <TextForm focus label={t('yourAnswer')} button={t('sendAnswer')} onSend={onSend} onCancel={() => setMode(null)} />
  if (mode === 'revise' && point !== undefined)
    return <TextForm focus initial={point} label={t('revisedPoint')} button={t('saveRevised')} onSend={onRevise} onCancel={() => setMode(null)} />
  return (
    <div className="row no-print">
      <button className="link ask" onClick={() => setMode('answer')}>
        {t('sendAnswer')}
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
