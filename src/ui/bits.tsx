import { ArrowDown, ArrowUp } from 'lucide-react'
import { t } from '../i18n'
import { stationOf } from '../lib/flow'
import { unitById, type Direction, type Round, type State } from '../lib/model'

/** Sammelrunde (nach oben) oder Verteilrunde (nach unten), D-012 */
export function DirBadge({ dir }: { dir: Direction }) {
  const Icon = dir === 'up' ? ArrowUp : ArrowDown
  return (
    <span className={`kind k-${dir}`}>
      <Icon size={14} aria-hidden="true" />
      {t(`dir_${dir}`)}
    </span>
  )
}

/** Stand einer Einheit in einer Runde; die oberste Einheit der Sammelrunde zeigt „Input“, weil dort gesammelt wird */
export function StateChip({ state, round, unitId }: { state: State; round: Round; unitId: string }) {
  const st = stationOf(round, unitId)
  if (!st) return null
  if (round.direction === 'up' && !unitById(state.org, unitId)?.parentId) return <span className="state s-passed">{t('state_input')}</span>
  return <span className={`state s-${st.state}`}>{t(st.state === 'open' ? `state_open_${round.direction}` : `state_${st.state}`)}</span>
}
