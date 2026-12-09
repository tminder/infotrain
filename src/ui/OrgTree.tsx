// Hierarchie der Firma als Baum (D-011): zeigt Einheiten, Leitungen und Mitglieder auf einen Blick.
// Jede Person sieht nur ihre eigene Einheit und alles darunter, nichts darüber (D-011).
// Ein Klick auf eine Einheit oder Person öffnet den Einblick (D-013); die Zahl zeigt, wie viel bei ihr zu tun ist.
import { openCount } from '../lib/flow'
import { childrenOf, membersOf, unitById, type Person, type State, type Unit } from '../lib/model'
import { t } from '../i18n'
import { personName } from './format'
import type { Focus } from './Insight'

type Props = { state: State; me: Person; focus: Focus | null; onFocus: (f: Focus) => void }

export function OrgTree(props: Props) {
  const top = unitById(props.state.org, props.me.unitId)
  return (
    <section className="orgtree" aria-label={t('orgTreeTitle')}>
      <h2>{t('orgTreeTitle')}</h2>
      <p className="hint">{t('orgTreeHint')}</p>
      {top ? (
        <ul className="tree" role="tree">
          <Node {...props} unit={top} />
        </ul>
      ) : (
        <p className="empty">{t('noPeople')}</p>
      )}
    </section>
  )
}

function Node({ state, me, focus, onFocus, unit }: Props & { unit: Unit }) {
  const level = state.org.levels.find((l) => l.id === unit.levelId)?.name ?? ''
  const people = membersOf(state.org, unit.id).sort((a, b) => Number(b.lead) - Number(a.lead))
  const kids = childrenOf(state.org, unit.id)
  const on = (f: Focus) => focus?.kind === f.kind && focus.id === f.id
  return (
    <li role="treeitem" aria-expanded="true">
      <button
        className={'tree-unit' + (on({ kind: 'unit', id: unit.id }) ? ' on' : '')}
        aria-current={on({ kind: 'unit', id: unit.id }) ? 'true' : undefined}
        title={t('orgTreeShow', { name: unit.name })}
        onClick={() => onFocus({ kind: 'unit', id: unit.id })}
      >
        <strong>{unit.name}</strong>
        {level !== unit.name && <span className="tree-level">{level}</span>}
      </button>
      <ul role="group">
        {people.map((p) => {
          const open = openCount(state, p)
          const sel = on({ kind: 'person', id: p.id })
          return (
            <li key={p.id} role="none">
              <button
                className={'tree-person' + (sel ? ' on' : '') + (p.id === me.id ? ' me' : '')}
                aria-current={sel ? 'true' : undefined}
                title={t('orgTreeShow', { name: p.name })}
                onClick={() => onFocus({ kind: 'person', id: p.id })}
              >
                <span>
                  {personName(p)}
                  {p.id === me.id && <span className="tree-level"> · {t('you')}</span>}
                </span>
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
          <Node key={k.id} state={state} me={me} focus={focus} onFocus={onFocus} unit={k} />
        ))}
      </ul>
    </li>
  )
}
