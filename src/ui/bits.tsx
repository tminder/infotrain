import { ArrowDown, ArrowUp } from 'lucide-react'
import { t } from '../i18n'
import { unitDone } from '../lib/flow'
import { type Direction, type Round, type State } from '../lib/model'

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

/** Stand einer Einheit in einer Runde (D-045): nur „offen“ (gelb) oder „erledigt“ (grün) */
export function StateChip({ state, round, unitId }: { state: State; round: Round; unitId: string }) {
  const done = unitDone(state, round, unitId)
  return <span className={`state ${done ? 's-done' : 's-open'}`}>{t(done ? 'state_done' : 'state_open')}</span>
}
