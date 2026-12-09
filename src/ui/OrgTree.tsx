// Hierarchie der Firma als Baum (D-011): zeigt Einheiten, Leitungen und Mitglieder auf einen Blick.
// Jede Person sieht nur ihre eigene Einheit und alles darunter, nichts darüber (D-011).
// Ein Klick auf eine Person wechselt „Ansehen als“ (D-006); die Zahl zeigt, wie viel bei ihr zu tun ist.
import { openCount } from '../lib/flow'
import { childrenOf, membersOf, personById, unitById, type Org, type State, type Unit } from '../lib/model'
import { store } from '../lib/store'
import { t } from '../i18n'
import { personName } from './format'

export function OrgTree({ state, current, onPick }: { state: State; current: string; onPick: () => void }) {
  const me = personById(state.org, current)
  const top = me ? unitById(state.org, me.unitId) : undefined
  return (
    <section className="orgtree" aria-label={t('orgTreeTitle')}>
      <h2>{t('orgTreeTitle')}</h2>
      <p className="hint">{t('orgTreeHint')}</p>
      {top ? (
        <ul className="tree" role="tree">
          <Node state={state} unit={top} current={current} onPick={onPick} />
        </ul>
      ) : (
        <p className="empty">{t('noPeople')}</p>
      )}
    </section>
  )
}

function Node({ state, unit, current, onPick }: { state: State; unit: Unit; current: string; onPick: () => void }) {
  const org: Org = state.org
  const level = org.levels.find((l) => l.id === unit.levelId)?.name ?? ''
  const people = membersOf(org, unit.id).sort((a, b) => Number(b.lead) - Number(a.lead))
  const kids = childrenOf(org, unit.id)
  return (
    <li role="treeitem" aria-expanded="true">
      <div className="tree-unit">
        <strong>{unit.name}</strong>
        {level !== unit.name && <span className="tree-level">{level}</span>}
      </div>
      <ul role="group">
        {people.map((p) => {
          const open = openCount(state, p)
          return (
            <li key={p.id} role="none">
              <button
                className={'tree-person' + (p.id === current ? ' on' : '')}
                aria-current={p.id === current ? 'true' : undefined}
                title={t('orgTreeViewAs', { name: p.name })}
                onClick={() => {
                  store.setViewAs(p.id)
                  onPick()
                }}
              >
                <span>{personName(p)}</span>
                {open > 0 && (
                  <span className="tree-count" aria-label={t('orgTreeOpen', { n: open })}>
                    {open}
                  </span>
                )}
              </button>
            </li>
          )
        })}
        {kids.map((k) => (
          <Node key={k.id} state={state} unit={k} current={current} onPick={onPick} />
        ))}
      </ul>
    </li>
  )
}
