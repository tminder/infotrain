// Eingang: Runden, bei denen die Person etwas tun muss, und Runden, die sie sehen darf (D-012).
import { t } from '../i18n'
import { inbox, today, type InboxEntry } from '../lib/flow'
import { unitLabel, type Person, type State } from '../lib/model'
import { DirBadge } from './bits'
import { fmtDate } from './format'

export function Inbox({ state, me, onOpen, openId }: { state: State; me: Person; onOpen: (id: string) => void; openId?: string | null }) {
  const entries = inbox(state, me)
  const todo = entries.filter((e) => e.action !== 'read')
  const done = entries.filter((e) => e.action === 'read')
  const role = me.lead ? 'whoLead' : me.secretary ? 'whoSecretary' : 'whoMember'
  return (
    <section>
      <p className="who">{t(role, { name: me.name, unit: unitLabel(state.org, me.unitId) })}</p>
      <h2>{t('todo')}</h2>
      {todo.length === 0 ? <p className="empty">{t('nothingTodo')}</p> : <List entries={todo} onOpen={onOpen} openId={openId} />}
      {done.length > 0 && (
        <>
          <h2>{t('seen')}</h2>
          <List entries={done} onOpen={onOpen} openId={openId} />
        </>
      )}
    </section>
  )
}

function List({ entries, onOpen, openId }: { entries: InboxEntry[]; onOpen: (id: string) => void; openId?: string | null }) {
  const now = today()
  return (
    <ul className="cards">
      {entries.map(({ round, action, deadline, questions, answers }) => (
        <li key={round.id}>
          <button className={'card' + (openId === round.id ? ' on' : '')} onClick={() => onOpen(round.id)}>
            <span className="row">
              <DirBadge dir={round.direction} />
              {action !== 'read' && <span className="action">{t(`action_${action}`)}</span>}
              {!!questions && action !== 'answer' && <span className="action">{t('openQuestions', { n: questions })}</span>}
              {!!answers && action !== 'answered' && <span className="action">{t('newAnswers', { n: answers })}</span>}
            </span>
            <strong>{round.title}</strong>
            <span className="meta">
              {t('meetingOn', { date: fmtDate(round.date) })}
              {deadline && (
                <>
                  {' · '}
                  <span className={deadline < now ? 'late' : ''}>
                    {t('deadline', { date: fmtDate(deadline) })}
                    {deadline < now && ` (${t('overdue')})`}
                  </span>
                </>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
