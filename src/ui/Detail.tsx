import { ArrowLeft } from 'lucide-react'
import { useState } from 'react'
import { t } from '../i18n'
import { answer, hold, passOn, sendAnswers, targetsOf } from '../lib/flow'
import { personById, unitById, unitLabel, type Hop, type Message, type Person, type State } from '../lib/model'
import { store } from '../lib/store'
import { KindBadge } from './bits'

export function Detail({ state, me, messageId, onBack }: { state: State; me: Person; messageId: string; onBack: () => void }) {
  const m = state.messages.find((x) => x.id === messageId)
  if (!m) return null
  const hop = m.hops.find((h) => h.unitId === me.unitId)
  const author = personById(state.org, m.authorId)
  return (
    <section className="detail">
      <button className="back" onClick={onBack}>
        <ArrowLeft size={18} aria-hidden="true" />
        {t('back')}
      </button>
      <KindBadge kind={m.kind} />
      <h2 className="title">{m.title}</h2>
      <p className="meta">{t('startedBy', { name: author?.name ?? '–', unit: unitLabel(state.org, m.originUnitId) })}</p>
      {hop ? <HopView key={`${hop.unitId}-${hop.state}`} state={state} me={me} m={m} hop={hop} /> : <p className="empty">{t('notAtYourUnit')}</p>}
      <Path state={state} m={m} />
    </section>
  )
}

function HopView({ state, me, m, hop }: { state: State; me: Person; m: Message; hop: Hop }) {
  const [keep, setKeep] = useState<string[]>(hop.points.map((p) => p.id))
  const deciding = me.lead && hop.state === 'new'
  const targets = targetsOf(state, m, hop.unitId)
  const targetNames = targets.map((id) => unitById(state.org, id)?.name ?? '').join(', ')
  const toggle = (id: string) => setKeep((k) => (k.includes(id) ? k.filter((x) => x !== id) : [...k, id]))

  return (
    <>
      {hop.fromUnitId && <p className="meta">{t('fromUnit', { unit: unitLabel(state.org, hop.fromUnitId) })}</p>}
      {deciding && <p className="hint">{t(m.kind === 'up' ? 'hintUp' : 'hintDown')}</p>}
      <ul className="points">
        {hop.points.map((p) => (
          <li key={p.id} className={deciding && !keep.includes(p.id) ? 'dropped' : ''}>
            {deciding ? (
              <label>
                <input type="checkbox" checked={keep.includes(p.id)} onChange={() => toggle(p.id)} />
                <span>{p.text}</span>
              </label>
            ) : (
              p.text
            )}
          </li>
        ))}
      </ul>
      {deciding && (
        <div className="actions">
          <button className="primary" disabled={keep.length === 0} onClick={() => store.set((s) => passOn(s, m.id, hop.unitId, keep))}>
            {targets.length ? t('passTo', { names: targetNames }) : m.kind === 'up' ? t('passTop') : t('passMembers')}
          </button>
          <button onClick={() => store.set((s) => hold(s, m.id, hop.unitId))}>{t('hold')}</button>
        </div>
      )}
      {hop.state === 'held' && <p className="status">{t('stateHeld')}</p>}
      {m.kind === 'request' && hop.state === 'passed' && <Answers state={state} me={me} m={m} hop={hop} />}
    </>
  )
}

function Answers({ state, me, m, hop }: { state: State; me: Person; m: Message; hop: Hop }) {
  const [text, setText] = useState('')
  const [keep, setKeep] = useState<string[] | null>(null)
  const chosen = keep ?? hop.answers.map((a) => a.id)
  const collecting = me.lead && !hop.answered && hop.fromUnitId !== null
  const parent = hop.fromUnitId && unitById(state.org, hop.fromUnitId)
  const toggle = (id: string) => setKeep(chosen.includes(id) ? chosen.filter((x) => x !== id) : [...chosen, id])

  return (
    <div className="answers">
      <h3>{t('answersTitle')}</h3>
      {hop.answers.length === 0 && <p className="empty">{t('noAnswers')}</p>}
      <ul className="points">
        {hop.answers.map((a) => (
          <li key={a.id} className={collecting && !chosen.includes(a.id) ? 'dropped' : ''}>
            {collecting ? (
              <label>
                <input type="checkbox" checked={chosen.includes(a.id)} onChange={() => toggle(a.id)} />
                <span>
                  <b>{a.from}:</b> {a.text}
                </span>
              </label>
            ) : (
              <>
                <b>{a.from}:</b> {a.text}
              </>
            )}
          </li>
        ))}
      </ul>
      {!hop.answered && (
        <form
          className="answer-form"
          onSubmit={(e) => {
            e.preventDefault()
            store.set((s) => answer(s, m.id, me.id, text))
            setText('')
          }}
        >
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t('yourAnswer')} aria-label={t('yourAnswer')} />
          <button type="submit" disabled={!text.trim()}>
            {t('addAnswer')}
          </button>
        </form>
      )}
      {collecting && parent && (
        <div className="actions">
          <button className="primary" disabled={chosen.length === 0} onClick={() => store.set((s) => sendAnswers(s, m.id, hop.unitId, chosen))}>
            {t('sendAnswers', { unit: parent.name, n: chosen.length })}
          </button>
        </div>
      )}
      {hop.answered && <p className="status">{t('answersSent')}</p>}
    </div>
  )
}

/** Weg der Meldung durch alle Stufen (D-006): zum Testen und Nachvollziehen sichtbar */
function Path({ state, m }: { state: State; m: Message }) {
  const children = (from: string | null) => m.hops.filter((h) => h.fromUnitId === from)
  const render = (h: Hop) => (
    <li key={h.unitId}>
      <span className={`state s-${h.state}`}>{t(`state_${h.state}`)}</span> {unitLabel(state.org, h.unitId)} ·{' '}
      {t('points', { n: h.points.length })}
      {m.kind === 'request' && (
        <>
          {' '}
          · {t('answers', { n: h.answers.length })}
          {h.answered && ` · ${t('answersSentShort')}`}
        </>
      )}
      {children(h.unitId).length > 0 && <ul>{children(h.unitId).map(render)}</ul>}
    </li>
  )
  return (
    <div className="path">
      <h3>{t('pathTitle')}</h3>
      <ul>{children(null).map(render)}</ul>
    </div>
  )
}
