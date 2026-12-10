// Hierarchie einer Runde als Baum (D-016): Jede Runde ist eine eigene, abgeschlossene Instanz.
// Der Baum zeigt pro Einheit den Stand in dieser Runde und bei jeder Person, ob sie in dieser Runde etwas tun muss.
// Jede Person sieht nur ihre eigene Einheit und alles darunter (D-011). Ein Klick öffnet den Einblick (D-013).
import { isDone, openCount, stationOf } from '../lib/flow'
import { childrenOf, membersOf, unitById, type Person, type Round, type State, type Unit } from '../lib/model'
import { t } from '../i18n'
import { personName } from './format'
import { StateChip } from './bits'
import type { Focus } from './Insight'

type Props = { state: State; me: Person; round: Round; focus: Focus | null; onFocus: (f: Focus) => void }

export function OrgTree(props: Props) {
  const top = unitById(props.state.org, props.me.unitId)
  return (
    <section className="orgtree" aria-label={t('tab_tree')}>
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

function Node({ state, me, round, focus, onFocus, unit }: Props & { unit: Unit }) {
  const level = state.org.levels.find((l) => l.id === unit.levelId)?.name ?? ''
  const people = membersOf(state.org, unit.id).sort((a, b) => Number(b.lead) - Number(a.lead))
  const kids = childrenOf(state.org, unit.id)
  const st = stationOf(round, unit.id)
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
        {st && <StateChip state={state} round={round} unitId={unit.id} />}
      </button>
      <ul role="group">
        {people.map((p) => {
          const open = openCount(state, p, round.id)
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
                {open > 0 && <span className="tree-count">{t('todoShort')}</span>}
                {isDone(round, p) && <span className="tree-done">{t(round.direction === 'up' ? 'personDone' : 'personRead')}</span>}
              </button>
            </li>
          )
        })}
        {kids.map((k) => (
          <Node key={k.id} state={state} me={me} round={round} focus={focus} onFocus={onFocus} unit={k} />
        ))}
      </ul>
    </li>
  )
}
