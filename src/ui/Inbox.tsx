// Eingang: Runden, bei denen die Person etwas tun muss, und Runden, die sie sehen darf (D-012).
import { t } from '../i18n'
import { inboxGroups, rootOf, today, type InboxEntry } from '../lib/flow'
import { type Person, type Round, type State } from '../lib/model'
import { StatusLine } from './RoundStatus'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useState } from 'react'
import { fmtDue, fmtShort } from './format'

export function Inbox({ state, me, onOpen, openId }: { state: State; me: Person; onOpen: (id: string) => void; openId?: string | null }) {
  // Drei Gruppen (D-054): Zu erledigen, Aktuell, Abgeschlossen (zugeklappt, die neuesten 20)
  const { todo, current, closed } = inboxGroups(state, me)
  const [all, setAll] = useState(false)
  // Verteilrunde, noch nicht geöffnet: „Neu“ (D-054)
  const fresh = (r: Round) => r.direction === 'down' && me.unitId !== rootOf(state, r) && !r.seen?.includes(me.id)
  const props = { state, me, onOpen, openId, fresh }
  return (
    <section>
      <h2>{t('todo')}</h2>
      {todo.length === 0 ? <p className="empty">{t('nothingTodo')}</p> : <List entries={todo} {...props} />}
      {current.length > 0 && (
        <>
          <h2>{t('groupCurrent')}</h2>
          <List entries={current} {...props} />
        </>
      )}
      {closed.length > 0 && (
        <details className="closed-group" open={closed.some((e) => e.round.id === openId) || undefined}>
          <summary>
            <h2>{t('groupClosed', { n: closed.length })}</h2>
          </summary>
          <List entries={all ? closed : closed.slice(0, OLDER)} {...props} />
          {!all && closed.length > OLDER && (
            <button className="link" onClick={() => setAll(true)}>
              {t('showOlder')}
            </button>
          )}
        </details>
      )}
    </section>
  )
}

const OLDER = 20

type ListProps = { state: State; me: Person; entries: InboxEntry[]; onOpen: (id: string) => void; openId?: string | null; fresh?: (r: Round) => boolean }

function List({ state, me, entries, onOpen, openId, fresh }: ListProps) {
  const now = today()
  return (
    <ul className="cards">
      {entries.map(({ round, action, deadline, questions, answers }) => {
        // Karte (D-026): Titel zuerst, eine kurze Zeile mit Daten, darunter in einer Zeile, was zu tun ist
        const Dir = round.direction === 'up' ? ArrowUp : ArrowDown
        // Karte (D-026, D-068): Titel, derselbe Zustand wie im Kopf der Runde, Rückfragen, grau Termin und Frist
        const extra = [
          questions && action !== 'answer' ? t('openQuestions', { n: questions }) : '',
          action === 'answered' ? t('action_answered') : answers ? t('newAnswers', { n: answers }) : '',
        ].filter(Boolean)
        return (
          <li key={round.id}>
            <button className={'card' + (openId === round.id ? ' on' : '')} onClick={() => onOpen(round.id)}>
              <span className="card-head">
                <Dir size={14} className="dir-icon" aria-label={t(`dir_${round.direction}`)} />
                <strong>{round.title}</strong>
                {fresh?.(round) && <span className="fresh">{t('fresh')}</span>}
              </span>
              <StatusLine state={state} me={me} r={round} inline />
              {extra.length > 0 && <span className="action">{extra.join(' · ')}</span>}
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
            </button>
          </li>
        )
      })}
    </ul>
  )
}
