// Rückfragen zu einem Punkt (D-017): höhere Stufen fragen nach, wer den Punkt beigetragen hat, antwortet.
import { MessageCircleQuestion } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import { answerQuestion, askQuestion, canAnswer, canAsk } from '../lib/flow'
import { personById, type Person, type Point, type Round, type State } from '../lib/model'
import { store } from '../lib/store'

export function Questions({ state, me, r, point }: { state: State; me: Person; r: Round; point: Point }) {
  const [asking, setAsking] = useState(false)
  const [text, setText] = useState('')
  const qs = point.questions ?? []
  const mayAsk = canAsk(state, r, me, point.id)
  const mayAnswer = canAnswer(r, me, point.id)
  const name = (id: string) => personById(state.org, id)?.name ?? '–'
  if (!qs.length && !mayAsk) return null
  return (
    <div className="questions">
      {qs.map((q) => (
        <div key={q.id} className={q.answer ? 'question answered' : 'question'}>
          <p>
            <b>{t('questionBy', { name: name(q.by) })}</b> {q.text}
          </p>
          {q.answer ? (
            <p className="answer">
              <b>{t('answerBy', { name: name(q.answer.by) })}</b> {q.answer.text}
            </p>
          ) : mayAnswer ? (
            <AnswerForm onSend={(a) => store.set((s) => answerQuestion(s, r.id, point.id, q.id, me.id, a))} />
          ) : (
            <p className="answer pending">{t('answerPending')}</p>
          )}
        </div>
      ))}
      {mayAsk &&
        (asking ? (
          <form
            className="add-inline"
            onSubmit={(e) => {
              e.preventDefault()
              store.set((s) => askQuestion(s, r.id, point.id, me.id, text))
              setText('')
              setAsking(false)
            }}
          >
            <input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={t('yourQuestion')} aria-label={t('yourQuestion')} />
            <button type="submit" disabled={!text.trim()}>
              {t('ask')}
            </button>
          </form>
        ) : (
          <button className="link ask no-print" onClick={() => setAsking(true)}>
            <MessageCircleQuestion size={14} aria-hidden="true" />
            {t('askQuestion')}
          </button>
        ))}
    </div>
  )
}

function AnswerForm({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <form
      className="add-inline"
      onSubmit={(e) => {
        e.preventDefault()
        onSend(text)
        setText('')
      }}
    >
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('yourAnswer')} aria-label={t('yourAnswer')} />
      <button type="submit" disabled={!text.trim()}>
        {t('sendAnswer')}
      </button>
    </form>
  )
}
