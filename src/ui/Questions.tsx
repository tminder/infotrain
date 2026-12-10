// Rückfragen zu einem Punkt (D-017, D-018). Kein Chat: Frage, Antwort, einmal nachfassen, erledigt.
import { ArrowUp, Check, MessageCircle, MessageCircleQuestion } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import {
  answerQuestion,
  askQuestion,
  canAnswer,
  canAsk,
  canEditQuestion,
  canFollowUp,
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
import { leadsOf, personById, unitById, type Person, type Question, type Round, type State } from '../lib/model'
import { store } from '../lib/store'

/**
 * Rückfragen dezent am Punkt (D-018): ein kleines Sprechblasen-Symbol mit Zahl klappt sie auf,
 * „Rückfrage“ erscheint erst beim Überfahren mit der Maus. Aufgeklappt sind nur Rückfragen, die die Person selbst
 * gestellt hat oder beantworten muss. Beim Drucken stehen alle sichtbaren Rückfragen unter dem Punkt.
 */
export function Questions({ state, me, r, pointId }: { state: State; me: Person; r: Round; pointId: string }) {
  const point = originOf(r, pointId)?.point
  const qs = (point?.questions ?? []).filter((q) => canSeeQuestion(state, r, me, pointId, q))
  const mayAsk = canAsk(state, r, me, pointId)
  const mine = qs.some((q) => (q.by === me.id && !q.done) || canAnswer(state, r, me, pointId, q))
  const todo = qs.some((q) => canAnswer(state, r, me, pointId, q))
  const [open, setOpen] = useState(mine)
  const [asking, setAsking] = useState(false)
  if (!qs.length && !mayAsk) return null
  // Verteilrunde: Rückfrage geht an die direkte vorgesetzte Person
  const boss = r.direction === 'down' ? superiorName(state, me) : undefined
  return (
    <>
      <span className="q-bar">
        {qs.length > 0 && (
          <button
            className={'q-toggle' + (todo ? ' todo' : '')}
            aria-expanded={open}
            aria-label={t('openQuestions', { n: qs.length })}
            title={t('openQuestions', { n: qs.length })}
            onClick={() => setOpen((o) => !o)}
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
      </span>
      {(qs.length > 0 || asking) && (
        <div className={'questions' + (open ? '' : ' collapsed')}>
          {qs.map((q) => (
            <Item key={q.id} state={state} me={me} r={r} pointId={pointId} q={q} />
          ))}
          {asking && (
            <TextForm
              focus
              label={t('yourQuestion')}
              button={t('ask')}
              onSend={(text) => {
                store.set((s) => askQuestion(s, r.id, pointId, me.id, text))
                setAsking(false)
              }}
            />
          )}
        </div>
      )}
    </>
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
          <b>{t('answerBy', { name: name(q.answer.by) })}</b> <Edit {...ctx} part="answer" text={q.answer.text} edited={q.answer.edited} />
        </p>
      )}
      {q.followUp && (
        <p className="followup">
          <b>{t('followUpBy', { name: name(q.followUp.by) })}</b> <Edit {...ctx} part="followUp" text={q.followUp.text} edited={q.followUp.edited} />
        </p>
      )}
      {q.followAnswer && (
        <p className="answer">
          <b>{t('answerBy', { name: name(q.followAnswer.by) })}</b> <Edit {...ctx} part="followAnswer" text={q.followAnswer.text} edited={q.followAnswer.edited} />
        </p>
      )}
      {answering ? (
        <div className="no-print">
          <TextForm label={t('yourAnswer')} button={t('sendAnswer')} onSend={(a) => store.set((s) => answerQuestion(s, r.id, pointId, q.id, me.id, a))} />
          {parent && canForward(state, r, me, pointId, q) && (
            <button className="link ask" onClick={() => store.set((s) => forwardQuestion(s, r.id, pointId, q.id, me.id))}>
              <ArrowUp size={14} aria-hidden="true" />
              {t('forward', { unit: parent.name })}
            </button>
          )}
        </div>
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

function TextForm({ label, button, onSend, focus }: { label: string; button: string; onSend: (text: string) => void; focus?: boolean }) {
  const [text, setText] = useState('')
  return (
    <form
      className="add-inline no-print"
      onSubmit={(e) => {
        e.preventDefault()
        onSend(text)
        setText('')
      }}
    >
      <input autoFocus={focus} value={text} onChange={(e) => setText(e.target.value)} placeholder={label} aria-label={label} />
      <button type="submit" disabled={!text.trim()}>
        {button}
      </button>
    </form>
  )
}
