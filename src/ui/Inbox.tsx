import { t } from '../i18n'
import { inbox, type InboxEntry } from '../lib/flow'
import { unitLabel, type Person, type State } from '../lib/model'
import { KindBadge } from './bits'

const ORDER: InboxEntry['action'][] = ['decide', 'answer', 'collect', 'read']

export function Inbox({ state, me, onOpen }: { state: State; me: Person; onOpen: (id: string) => void }) {
  const entries = inbox(state, me).sort((a, b) => ORDER.indexOf(a.action) - ORDER.indexOf(b.action))
  const todo = entries.filter((e) => e.action !== 'read')
  const done = entries.filter((e) => e.action === 'read')
  return (
    <section>
      <p className="who">
        {t(me.lead ? 'whoLead' : 'whoMember', { name: me.name, unit: unitLabel(state.org, me.unitId) })}
      </p>
      <h2>{t('todo')}</h2>
      {todo.length === 0 ? <p className="empty">{t('nothingTodo')}</p> : <List entries={todo} state={state} onOpen={onOpen} />}
      {done.length > 0 && (
        <>
          <h2>{t('seen')}</h2>
          <List entries={done} state={state} onOpen={onOpen} />
        </>
      )}
    </section>
  )
}

function List({ entries, state, onOpen }: { entries: InboxEntry[]; state: State; onOpen: (id: string) => void }) {
  return (
    <ul className="cards">
      {entries.map(({ message, hop, action }) => (
        <li key={message.id}>
          <button className="card" onClick={() => onOpen(message.id)}>
            <span className="row">
              <KindBadge kind={message.kind} />
              {action !== 'read' && <span className={`action a-${action}`}>{t(`action_${action}`)}</span>}
            </span>
            <strong>{message.title}</strong>
            <span className="meta">
              {hop.fromUnitId ? t('fromUnit', { unit: unitLabel(state.org, hop.fromUnitId) }) : t('ownMessage')} ·{' '}
              {t('points', { n: hop.points.length })}
              {message.kind === 'request' && hop.answers.length > 0 && <> · {t('answers', { n: hop.answers.length })}</>}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
