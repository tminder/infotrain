// Eingang: Runden, bei denen die Person etwas tun muss, und Runden, die sie sehen darf (D-012).
import { t } from '../i18n'
import { canManage, inbox, isTodo, today, waitingAt, type InboxEntry } from '../lib/flow'
import { unitLabel, type Person, type Round, type State } from '../lib/model'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { fmtDue, fmtShort } from './format'

export function Inbox({ state, me, onOpen, openId }: { state: State; me: Person; onOpen: (id: string) => void; openId?: string | null }) {
  const entries = inbox(state, me)
  const todo = entries.filter((e) => isTodo(e.action))
  const done = entries.filter((e) => !isTodo(e.action))
  // Wer die Runde verwaltet, sieht ihren Stand (D-023, D-043)
  const status = (r: Round) => (canManage(state, r, me) ? statusOf(state, r) : '')
  return (
    <section>
      <h2>{t('todo')}</h2>
      {todo.length === 0 ? <p className="empty">{t('nothingTodo')}</p> : <List entries={todo} onOpen={onOpen} openId={openId} status={status} />}
      {done.length > 0 && (
        <>
          <h2>{t('seen')}</h2>
          <List entries={done} onOpen={onOpen} openId={openId} status={status} />
        </>
      )}
    </section>
  )
}

function statusOf(state: State, r: Round): string {
  const at = waitingAt(state, r)
  return at.length ? t('waitingAt', { units: at.map((u) => unitLabel(state.org, u)).join(', ') }) : t('nothingWaiting')
}

type ListProps = { entries: InboxEntry[]; onOpen: (id: string) => void; openId?: string | null; status?: (r: Round) => string }

function List({ entries, onOpen, openId, status }: ListProps) {
  const now = today()
  return (
    <ul className="cards">
      {entries.map(({ round, action, deadline, questions, answers, complete }) => {
        // Karte (D-026): Titel zuerst, eine kurze Zeile mit Daten, darunter in einer Zeile, was zu tun ist
        const Dir = round.direction === 'up' ? ArrowUp : ArrowDown
        const todo = [
          action !== 'read' ? t(`action_${action}`) : '',
          questions && action !== 'answer' ? t('openQuestions', { n: questions }) : '',
          answers && action !== 'answered' ? t('newAnswers', { n: answers }) : '',
        ].filter(Boolean)
        return (
          <li key={round.id}>
            <button className={'card' + (openId === round.id ? ' on' : '')} onClick={() => onOpen(round.id)}>
              <span className="card-head">
                <span className={`dir k-${round.direction}`} title={t(`dir_${round.direction}`)}>
                  <Dir size={14} aria-label={t(`dir_${round.direction}`)} />
                </span>
                <strong>{round.title}</strong>
              </span>
              <span className="meta">
                {t('cardMeeting', { date: fmtShort(round.date) })}
                {deadline && (
                  <>
                    {' · '}
                    <span className={deadline < now ? 'late' : ''}>
                      {t('deadline', { date: fmtDue(deadline) })}
                    </span>
                  </>
                )}
              </span>
              {todo.length > 0 && <span className="action">{todo.join(' · ')}</span>}
              {/* Für die oberste Einheit sichtbar, sobald alle weitergegeben haben (D-052) */}
              {complete && <span className="action complete">{t(round.direction === 'up' ? 'state_rootComplete' : 'state_rootDownDone')}</span>}
              {!complete && status?.(round) && <span className="meta">{status(round)}</span>}
            </button>
          </li>
        )
      })}
    </ul>
  )
}
